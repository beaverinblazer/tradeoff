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

const SEED = 'the two tests';

/**
 * One order for both tests, which ask the same: pairs of a taught decision and a control, each pair
 * in either order. So a test left halfway has about as many answers on both sides to compare, and
 * nothing in the order tells the sides apart. What one side has more comes last.
 */
function orderOf({ firstTest, controls }: Deck): string[] {
  const side = (isControl: boolean) =>
    shuffled(
      firstTest
        .filter(({ topic }) => controls.has(topic) === isControl)
        .map(({ scenario }) => ({ id: scenario })),
      SEED,
    );
  const [taught, untaught] = [side(false), side(true)];
  return Array.from({ length: Math.max(taught.length, untaught.length) }, (_, i) => {
    const pair = [taught[i], untaught[i]].filter((one) => one !== undefined);
    return shuffled(pair, `${SEED} ${i}`).map(({ id }) => id);
  }).flat();
}

export function testNow(
  which: Which,
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): TestNow {
  const inOrder = (ids: readonly string[]) => orderOf(deck).filter((id) => ids.includes(id));
  if (which === 'first') {
    const { answered, left } = firstTestOf(deck, history, today);
    return { answered: answered.length, left: inOrder(left) };
  }
  return {
    answered: deck.finalTest.length - finalTestLeft(deck, history).length,
    left: inOrder(planDay(deck, history, today, putOff).finalTest),
  };
}

export const secondsFor = (questions: number) => questions * TEST_QUESTION_SECONDS;
