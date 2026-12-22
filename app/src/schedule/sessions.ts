// Which AI session is due, and which mock review is on offer, from the log and the content.
import { episodesDone } from './boxes.ts';
import { type LocalDay, addDays } from './days.ts';
import type { Deck, PlannedSession } from './deck.ts';
import { courseStart } from './first-test.ts';
import type { History } from './history.ts';
import { BASELINE_DAYS, PUT_OFF_DAYS } from './rules.ts';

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

/** Put off in the last days. A date ahead comes from a clock that was wrong, and counts as none. */
const isPutOff = (day: LocalDay | undefined, today: LocalDay) =>
  day !== undefined && day <= addDays(today, 1) && today < addDays(day, PUT_OFF_DAYS);

/** The instant from which it could be done; '' for the mock review of week 0, which needs no episode. */
const cameAt = ({ needs }: PlannedSession, done: Done): string =>
  needs.reduce((last, id) => {
    const at = done.get(id)?.at ?? '';
    return at > last ? at : last;
  }, '');

/**
 * The session that takes the next episode's place: the first that waits and is not put off. A mock
 * review takes no place.
 *
 * The course may have grown since the learner was at a session's place. Then a decision it is about
 * can still be ahead: it waits for that. Or it is late: episodes were done after its own, which can't
 * be while a session waits and is not put off. Late ones could be many, so each comes only after a
 * week without any session.
 */
export function nextSession(
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined {
  const done = episodesDone(history);
  const last = [...done.values()].reduce((latest, { at }) => (at > latest ? at : latest), '');
  const isLate = (one: PlannedSession) =>
    putOff[one.number] === undefined && cameAt(one, done) < last;
  const waiting = waitingSessions(deck, history).filter(
    ({ number, isExtra, needs }) =>
      !isExtra && needs.every((id) => done.has(id)) && !isPutOff(putOff[number], today),
  );
  const inTime = waiting.find((one) => !isLate(one));
  if (inTime) return inTime;
  const isFull =
    history.sessions.some(({ day }) => today < addDays(day, PUT_OFF_DAYS)) ||
    Object.values(putOff).some((day) => isPutOff(day, today));
  return isFull ? undefined : waiting[0];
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

/**
 * The mock review to offer beside the day: the last one the learner has come to, from the day after
 * its episode. That of week 0 comes the day after the first episode, and only while it can still be
 * a first measurement: in the first week, and before any AI session has practised what it scores.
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
  const opened = after === undefined ? start : (done.get(after)?.day ?? today);
  const isLate =
    after === undefined && (today >= addDays(start, BASELINE_DAYS) || history.sessions.length > 0);
  const isDone = history.sessions.some(({ session }) => session === number);
  return opened >= today || isLate || isDone || isPutOff(putOff[number], today) ? undefined : mock;
}
