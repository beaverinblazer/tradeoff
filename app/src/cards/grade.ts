// What an answer is worth, by the card's key.
import { Direction, type Scenario } from '@tradeoff/content/schema';
import type { Result } from '../schedule/history.ts';

/** What the learner gave: options, directions, questions or choices by id, and what goes with them. */
export interface Given {
  picks: readonly string[];
  /** Only on a fork. */
  reason?: string | undefined;
  /** Only on a messy case: the cost they accept, in their own words. */
  cost?: string | undefined;
  /** Only on an estimate: the number as they typed it. */
  number?: string | undefined;
}

type CardOf<K extends Scenario['card']> = Extract<Scenario, { card: K }>;
/** A card whose key is one of a list. */
export type PickCard = CardOf<'fork' | 'messy' | 'price' | 'compare' | 'note'>;

/** The case an answer makes for itself; which parts it has depends on what was asked. */
export interface Case {
  answer: string;
  why: string;
  reason?: string;
  cost?: string;
  whatFlips?: string;
}

/** A key whose answer is one of a list, and the other answers that earn credit. */
export interface PickKey extends Case {
  accepted: readonly Case[];
}

/** A pick by itself: the key's answer, another that earns credit, or neither. */
export function creditOf(key: PickKey, pick: string | undefined): Result {
  if (pick === key.answer) return 'right';
  return key.accepted.some(({ answer }) => answer === pick) ? 'partial' : 'wrong';
}

/** A pick with its reason, where one is asked: the right pick for another reason is not learned yet. */
export function gradePick(key: PickKey, { picks, reason }: Given): Result {
  const credit = creditOf(key, picks[0]);
  return credit === 'right' && reason !== key.reason ? 'partial' : credit;
}

const sameTwo = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((id) => other.includes(id));

function gradeShift({ key }: CardOf<'shift'>, pick: string | undefined): Result {
  if (pick === key.answer) return 'right';
  const place = (direction: string | undefined) =>
    Direction.options.findIndex((one) => one === direction);
  const isNext = Math.abs(place(pick) - place(key.answer)) === 1;
  // Where experts split, an answer that one of the three runs gave is not wrong.
  const isOneSide = key.contested !== undefined && key.runs.some((run) => run === pick);
  return pick !== undefined && (isNext || isOneSide) ? 'partial' : 'wrong';
}

function gradeAsk({ questions, key }: CardOf<'ask'>, picks: readonly string[]): Result {
  const worth = questions
    .filter(({ id }) => picks.includes(id))
    .reduce((sum, question) => sum + question.worth, 0);
  const [first = 0, second = 0] = questions.map((one) => one.worth).sort((a, b) => b - a);
  const most = first + second;
  if (worth === most) return 'right';
  const isOneSide = key.contested !== undefined && key.runs.some((run) => sameTwo(run, picks));
  return worth * 2 >= most || isOneSide ? 'partial' : 'wrong';
}

export function grade(scenario: Scenario, given: Given): Result {
  switch (scenario.card) {
    case 'shift':
      return gradeShift(scenario, given.picks[0]);
    case 'ask':
      return gradeAsk(scenario, given.picks);
    case 'fork':
    case 'messy':
    case 'price':
    case 'compare':
    case 'note':
      return gradePick(scenario.key, given);
  }
}
