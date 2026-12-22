// Which AI session is due, and which mock review is on offer, from the log and the content.
import { episodesDone } from './boxes.ts';
import { type LocalDay, addDays } from './days.ts';
import type { Deck, PlannedSession } from './deck.ts';
import { courseStart } from './first-test.ts';
import type { History } from './history.ts';
import { BASELINE_DAYS, PUT_OFF_DAYS } from './rules.ts';

/** When the learner put a session off, by its number. */
export type PutOff = Readonly<Record<string, LocalDay>>;

/** The sessions the learner has come to and not done, in course order; those put off too. */
export function waitingSessions(deck: Deck, history: History): PlannedSession[] {
  const done = episodesDone(history);
  const had = new Set(history.sessions.map(({ session }) => session));
  return deck.sessions.filter(
    ({ number, after }) => !had.has(number) && (after === undefined || done.has(after)),
  );
}

/** Put off in the last days. A date ahead comes from a clock that was wrong, and counts as none. */
const isPutOff = (day: LocalDay | undefined, today: LocalDay) =>
  day !== undefined && day <= addDays(today, 1) && today < addDays(day, PUT_OFF_DAYS);

/**
 * The session that takes the next episode's place: the first that waits and is not put off. A mock
 * review takes no place.
 */
export const nextSession = (
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined =>
  waitingSessions(deck, history).find(
    ({ number, isExtra }) => !isExtra && !isPutOff(putOff[number], today),
  );

/** The last mock review the learner has come to, done or not: the only one that is ever offered. */
export function lastMockReview(deck: Deck, history: History): PlannedSession | undefined {
  const done = episodesDone(history);
  return deck.sessions.findLast(
    ({ isExtra, after }) => isExtra && (after === undefined || done.has(after)),
  );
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
