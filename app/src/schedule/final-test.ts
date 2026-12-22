// Whether the final test is behind the learner: only then may the closing unit's decisions be named.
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
