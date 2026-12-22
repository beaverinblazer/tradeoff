// Which AI session is due, from the log and the content.
import { episodesDone } from './boxes.ts';
import { type LocalDay, addDays } from './days.ts';
import type { Deck, PlannedSession } from './deck.ts';
import type { History } from './history.ts';
import { PUT_OFF_DAYS } from './rules.ts';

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

/** The session that comes before the next episode: the first that waits and is not put off. */
export const nextSession = (
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): PlannedSession | undefined =>
  waitingSessions(deck, history).find(({ number }) => !isPutOff(putOff[number], today));
