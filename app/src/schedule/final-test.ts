// Whether the final test is behind the learner: only then may the closing unit's decisions be named,
// and only after that unit may the tests' answers be read.
import { episodesDone } from './boxes.ts';
import type { LocalDay } from './days.ts';
import type { Deck } from './deck.ts';
import { type History, believable } from './history.ts';

/** Scenarios of the final test still to answer. */
export function finalTestLeft({ finalTest }: Deck, { answers }: History): string[] {
  const tested = new Set(
    answers.flatMap(({ part, scenario }) => (part === 'final-test' ? [scenario] : [])),
  );
  return finalTest.filter((id) => !tested.has(id));
}

/**
 * All of it is answered, or the closing unit has begun: a scenario added to the test later would
 * come too late. A course without a final test has none to be done.
 */
export function isFinalTestOver(deck: Deck, saved: History, today: LocalDay): boolean {
  const done = episodesDone(believable(saved, today));
  return (
    deck.episodes.some(({ id, closing }) => closing && done.has(id)) ||
    (deck.finalTest.length > 0 && finalTestLeft(deck, saved).length === 0)
  );
}

/**
 * Whether the tests' questions may be read with their answers. The closing unit teaches half of what
 * they ask, so every episode of it must be done, and every other one that teaches what they ask: a
 * log from elsewhere may hold the last unit without the course before it.
 */
export function mayReadAnswers(deck: Deck, saved: History, today: LocalDay): boolean {
  const done = episodesDone(believable(saved, today));
  const closing = deck.episodes.filter((one) => one.closing).map(({ id }) => id);
  const taught = deck.firstTest.flatMap(({ topic }) => deck.taughtBy.get(topic) ?? []);
  return closing.length > 0 && [...closing, ...taught].every((id) => done.has(id));
}
