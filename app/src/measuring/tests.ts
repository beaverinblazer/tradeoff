// The two tests as the learner meets them: which questions are left, in which order, for how long.
import type { LocalDay } from '../schedule/days.ts';
import type { Deck } from '../schedule/deck.ts';
import { finalTestLeft } from '../schedule/final-test.ts';
import { firstTestOf } from '../schedule/first-test.ts';
import type { History } from '../schedule/history.ts';
import { planDay } from '../schedule/plan.ts';
import { TEST_QUESTION_SECONDS } from '../schedule/rules.ts';
import type { PutOff } from '../schedule/sessions.ts';
import { shuffled } from '../cards/shuffle.ts';

export type Which = 'first' | 'final';

export interface TestNow {
  answered: number;
  /** In the order they come; none when the test is done or not open. */
  left: readonly string[];
}

/** The same order in both tests, whoever listed the questions how: a list may have the controls last. */
const inTestOrder = (ids: readonly string[]) =>
  shuffled(
    ids.map((id) => ({ id })),
    'the two tests',
  ).map(({ id }) => id);

export function testNow(
  which: Which,
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): TestNow {
  if (which === 'first') {
    const { answered, left } = firstTestOf(deck, history, today);
    return { answered: answered.length, left: inTestOrder(left) };
  }
  return {
    answered: deck.finalTest.length - finalTestLeft(deck, history).length,
    left: inTestOrder(planDay(deck, history, today, putOff).finalTest),
  };
}

export const secondsFor = (questions: number) => questions * TEST_QUESTION_SECONDS;
