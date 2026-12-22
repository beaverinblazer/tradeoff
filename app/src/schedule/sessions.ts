// Which AI session is due, and which one is on offer beside the day, from the log and the content.
import { episodesDone, placesOf } from './boxes.ts';
import { type LocalDay, addDays } from './days.ts';
import type { Deck, PlannedSession } from './deck.ts';
import { courseStart } from './first-test.ts';
import { type History, type SessionDone, sessionsOnce } from './history.ts';
import { BASELINE_DAYS, LAST_BOX, MONTH_DAYS, PUT_OFF_DAYS } from './rules.ts';

/** When the learner put a session off, by its number. */
export type PutOff = Readonly<Record<string, LocalDay>>;

type Done = ReturnType<typeof episodesDone>;

const hasCome = ({ after }: PlannedSession, done: Done) => after === undefined || done.has(after);

/** The sessions the learner has come to and not done, in course order; those put off too. */
export function waitingSessions(deck: Deck, history: History): PlannedSession[] {
  const done = episodesDone(history);
  const had = new Set(history.sessions.map(({ session }) => session));
  return deck.sessions.filter((one) => !had.has(one.number) && hasCome(one, done));
}

const latest = (days: readonly LocalDay[]) => days.reduce((a, b) => (b > a ? b : a), '');

/**
 * The day of the last episode, once every episode of the course is done: from then on it is “after the
 * course”. When new episodes come online it is the course again, until they are done too.
 */
export function courseEnd({ episodes }: Deck, done: Done): LocalDay | undefined {
  const days = episodes.flatMap(({ id }) => done.get(id)?.day ?? []);
  return days.length > 0 && days.length === episodes.length ? latest(days) : undefined;
}

/** A date ahead comes from a clock that was wrong, and counts as none. */
const isBelievable = (day: LocalDay, today: LocalDay) => day <= addDays(today, 1);

/** Put off in the last days. */
const isPutOff = (day: LocalDay | undefined, today: LocalDay) =>
  day !== undefined && isBelievable(day, today) && today < addDays(day, PUT_OFF_DAYS);

/** The instant from which it could be done; '' for the mock review of week 0, which needs no episode. */
const cameAt = ({ needs }: PlannedSession, done: Done): string =>
  needs.reduce((last, id) => {
    const at = done.get(id)?.at ?? '';
    return at > last ? at : last;
  }, '');

/** Of the sessions that wait, those that come in their time, and those that come late; put off or not. */
function comingSessions(deck: Deck, history: History, today: LocalDay, putOff: PutOff) {
  const done = episodesDone(history);
  const last = [...done.values()].reduce((latest, { at }) => (at > latest ? at : latest), '');
  const end = courseEnd(deck, done);
  // After the course as it was on its last day, for a learner who then stays away for a while.
  const isAnnounced = (day: LocalDay | undefined) =>
    day !== undefined && (end ?? today) < addDays(day, 2 * PUT_OFF_DAYS);
  const isLate = (one: PlannedSession) =>
    !isAnnounced(putOff[one.number]) && cameAt(one, done) < last;
  const isForTheMonth = ({ number }: PlannedSession) =>
    end !== undefined && (putOff[number] ?? '') > end;
  const waiting = waitingSessions(deck, history).filter(
    ({ isExtra, needs }) => !isExtra && needs.every((id) => done.has(id)),
  );
  return {
    waiting,
    inTime: waiting.filter((one) => !isLate(one) && !isForTheMonth(one)),
    isOver: end !== undefined,
  };
}

/** After the last episode: the sessions of the course that still take a day of their own, put off or not. */
export function sessionsLeft(
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): readonly PlannedSession[] {
  const { inTime, isOver } = comingSessions(deck, history, today, putOff);
  return isOver ? inTime : [];
}

/**
 * The session that takes the next episode's place: the first that waits and is not put off. A mock
 * review takes no place.
 *
 * The course may have grown since the learner was at a session's place. Then a decision it is about
 * can still be ahead: it waits for that. Or it is late: episodes were done after its own, which can't
 * be while a session waits and is not put off. Late ones could be many, so each comes only after a
 * week without any session. One put off is in time when it comes up again, as was announced; a week
 * after that it is late as well, or a course that grows would bring back all of them at once.
 *
 * After the course only the last episode's own session still comes this way, and once more what was put
 * off just before the end: any other, and what is put off from then on, is left to the session of the month.
 */
export function nextSession(
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined {
  const { waiting, inTime, isOver } = comingSessions(deck, history, today, putOff);
  const isNow = ({ number }: PlannedSession) => !isPutOff(putOff[number], today);
  const next = inTime.find(isNow);
  if (next || isOver) return next;
  const isFull =
    history.sessions.some(({ day }) => today < addDays(day, PUT_OFF_DAYS)) ||
    Object.values(putOff).some((day) => isPutOff(day, today));
  return isFull ? undefined : waiting.find(isNow);
}

/**
 * The mock review the learner came to last, done or not: the only one that is ever offered. In a
 * course that has grown it need not be the last one in the course.
 */
export function lastMockReview(deck: Deck, history: History): PlannedSession | undefined {
  const done = episodesDone(history);
  return deck.sessions
    .filter((one) => one.isExtra && hasCome(one, done))
    .sort((a, b) => (cameAt(a, done) < cameAt(b, done) ? -1 : 1))
    .at(-1);
}

/** A mock review is offered no more: the course has been over for a month. */
export function isMockReviewOver(deck: Deck, history: History, today: LocalDay): boolean {
  const end = courseEnd(deck, episodesDone(history));
  return end !== undefined && today >= addDays(end, MONTH_DAYS);
}

/**
 * The mock review to offer beside the day: the last one the learner has come to, from the day after
 * its episode. That of week 0 comes the day after the first episode, and only while it can still be
 * a first measurement: in the first week, and before any AI session has practised what it scores. A
 * month after the course the session of the month takes over, so that there is one offer a month.
 */
export function mockReviewOf(
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined {
  const done = episodesDone(history);
  const start = courseStart(done);
  const mock = lastMockReview(deck, history);
  if (!mock || start === undefined) return undefined;
  const { number, after } = mock;
  if (isMockReviewOver(deck, history, today)) return undefined;
  const opened = after === undefined ? start : (done.get(after)?.day ?? today);
  const isLate =
    after === undefined && (today >= addDays(start, BASELINE_DAYS) || history.sessions.length > 0);
  const isDone = history.sessions.some(({ session }) => session === number);
  return opened >= today || isLate || isDone || isPutOff(putOff[number], today) ? undefined : mock;
}

/** The part of the points that were given; undefined for one saved without scores. */
const shareOf = (one: SessionDone | undefined): number | undefined =>
  one && 'scores' in one
    ? one.scores.reduce((sum, score) => sum + score, 0) / one.scores.length
    : undefined;

/**
 * Of the sessions done longest ago, a third of them all, and of those done worst, a third of those
 * with scores: the one whose decisions stand in the lowest boxes. One never done counts as done
 * longest ago. Equal scores go by age too, or the same few would take turns. The one done last does not
 * come twice running, and a mock review never comes again: its problem is new only once.
 */
function sessionToRepeat(deck: Deck, history: History): PlannedSession | undefined {
  const had = sessionsOnce(history.sessions);
  const lastTime = new Map(had.map((one) => [one.session, one]));
  const places = placesOf(deck, history);
  const boxOf = ({ decisions }: PlannedSession) => {
    const boxes = decisions.flatMap((number) => places.get(number)?.box ?? []);
    return boxes.length === 0 ? LAST_BOX : boxes.reduce((a, b) => a + b, 0) / boxes.length;
  };
  const sessions = deck.sessions
    .filter(({ isExtra }) => !isExtra)
    .map((session) => {
      const last = lastTime.get(session.number);
      return { session, box: boxOf(session), at: last?.at ?? '', share: shareOf(last) };
    });
  type One = (typeof sessions)[number];
  const byBox = (a: One, b: One) => a.box - b.box;
  const byAge = (a: One, b: One) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  const byShare = (a: One, b: One) => (a.share ?? 0) - (b.share ?? 0);
  const aThird = (all: readonly One[], by: (a: One, b: One) => number) =>
    [...all]
      .sort((a, b) => by(a, b) || byAge(a, b) || byBox(a, b))
      .slice(0, Math.ceil(all.length / 3));

  const doneLast = had.findLast((one) =>
    sessions.some(({ session }) => session.number === one.session),
  );
  const others = sessions.filter(({ session }) => session.number !== doneLast?.session);
  const from = others.length > 0 ? others : sessions;
  const scored = from.filter(({ share }) => share !== undefined);
  return [...aThird(from, byAge), ...aThird(scored, byShare)].sort(
    (a, b) => byBox(a, b) || byAge(a, b),
  )[0]?.session;
}

/**
 * The session of the month, offered beside the day after the course: a month after the last episode
 * or the last AI session, whichever is later, and a week after any was put off. It is chosen by the log
 * as it was when the offer began, so that it stays the same while the learner is away in the chat.
 */
export function monthlySession(
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined {
  const end = courseEnd(deck, episodesDone(history));
  if (end === undefined || nextSession(deck, history, today, putOff)) return undefined;
  const lastTime = latest([end, ...sessionsOnce(history.sessions).map(({ day }) => day)]);
  const from = latest([
    addDays(lastTime, MONTH_DAYS),
    ...Object.values(putOff)
      .filter((day) => isBelievable(day, today))
      .map((day) => addDays(day, PUT_OFF_DAYS)),
  ]);
  if (today < from) return undefined;
  const answers = history.answers.filter(({ day }) => day < from);
  return sessionToRepeat(deck, { ...history, answers });
}
