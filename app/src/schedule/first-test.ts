// The first test: open before the course, and for its first week, while it can still be a baseline.
import { episodesDone } from './boxes.ts';
import { type LocalDay, addDays } from './days.ts';
import type { Deck } from './deck.ts';
import { type History, believable } from './history.ts';
import { FIRST_TEST_DAYS } from './rules.ts';

export interface FirstTest {
  answered: readonly string[];
  /** Still to answer; none once the test is closed. */
  left: readonly string[];
}

/**
 * What an episode has already taught is asked no more: the answer would not be from before the
 * course. With no question left on a decision the course teaches, there is nothing to compare, so
 * the test closes; it also closes a week after the first episode.
 */
export function firstTestOf(deck: Deck, saved: History, today: LocalDay): FirstTest {
  const done = episodesDone(believable(saved, today));
  const had = new Set(
    saved.answers.flatMap(({ part, scenario }) => (part === 'week-zero-test' ? [scenario] : [])),
  );
  const isTaught = ({ topic }: Deck['firstTest'][number]) =>
    (deck.taughtBy.get(topic) ?? []).some((id) => done.has(id));

  const answered = deck.firstTest.filter(({ scenario }) => had.has(scenario));
  const left = deck.firstTest.filter((one) => !had.has(one.scenario) && !isTaught(one));
  const [start] = [...done.values()].map(({ day }) => day).sort();
  const isOpen =
    (start === undefined || today < addDays(start, FIRST_TEST_DAYS)) &&
    [...answered, ...left].some(({ topic }) => !deck.controls.has(topic));
  const idsOf = (questions: Deck['firstTest']) => questions.map(({ scenario }) => scenario);
  return { answered: idsOf(answered), left: isOpen ? idsOf(left) : [] };
}
