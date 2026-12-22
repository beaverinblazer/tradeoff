// Answer keys: the answer, what else earns partial credit, and the three blind runs behind it.
import { z } from 'zod';
import { Citations, Contested, Text } from './common.ts';

/** What three independent runs answered, without seeing each other or the key. */
export const runsOf = <T extends z.ZodType>(answer: T) =>
  z.array(answer).length(3, 'needs the answers of exactly three independent runs');

/** What every key holds, whatever its answer looks like. */
export const keyBase = {
  why: Text,
  contested: Contested.optional(),
  sources: Citations,
};

/** A key whose answer is one of a list, with other answers that earn partial credit. */
export const pickFields = <T extends z.ZodType>(answer: T) => ({
  answer,
  accepted: z.array(answer).default([]),
  runs: runsOf(answer),
});

interface PickKey {
  answer: string;
  accepted: string[];
  runs: string[];
  contested?: { why: string } | undefined;
}

/** What is wrong with a key by itself, as [place, reason]. */
export function pickProblems(key: PickKey): [string, string][] {
  const problems: [string, string][] = [];
  if (key.accepted.includes(key.answer)) {
    problems.push(['accepted', `"${key.answer}" is already the answer`]);
  }
  if (key.contested && key.accepted.length === 0) {
    problems.push(['accepted', 'a contested item must give credit to another answer too']);
  }
  const others = [...new Set(key.runs.filter((run) => run !== key.answer))];
  if (others.length > 0 && !key.contested) {
    problems.push(['contested', 'the three runs disagree, so the item must be contested']);
  }
  for (const run of others.filter((other) => !key.accepted.includes(other))) {
    problems.push(['accepted', `a run answered "${run}", so it must earn partial credit`]);
  }
  return problems;
}
