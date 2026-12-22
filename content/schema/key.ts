// Answer keys: the answer, the other answers that earn partial credit, and the three blind runs.
import { z } from 'zod';
import { Citations, Contested, Text, repeated } from './common.ts';

/** What three independent runs answered, without seeing each other or the key. */
export const runsOf = <T extends z.ZodType>(answer: T) =>
  z.array(answer).length(3, 'needs the answers of exactly three independent runs');

/** What every scenario's key holds, whatever its answer looks like. */
export const keyBase = {
  why: Text,
  contested: Contested.optional(),
  sources: Citations,
};

/**
 * The fields of a key whose answer is one of a list. `shape` is the case for an answer: the answer,
 * why, and what else the card teaches about it. Every accepted answer makes its own case in full.
 */
export const pickFields = <S extends { answer: z.ZodType<string>; why: typeof Text }>(
  shape: S,
) => ({
  ...shape,
  accepted: z.array(z.strictObject(shape)).default([]),
  runs: runsOf(shape.answer),
  contested: Contested.optional(),
});

interface Case {
  answer: string;
  reason?: string;
  decidedBy?: string[];
}

interface PickKey extends Case {
  accepted: Case[];
  runs: string[];
  contested?: { why: string } | undefined;
}

/** What the card offers: the answers and the reasons to tap, and the words to quote. */
interface Card {
  answers?: readonly { id: string }[];
  reasons?: readonly { id: string }[];
  text?: string;
}

type Path = (string | number)[];
export type Issues = z.core.$RefinementCtx;

/** The words a key points at must be in the scenario, letter for letter. */
export function addMissingQuotes(text: string, quotes: readonly string[], path: Path, ctx: Issues) {
  for (const quote of quotes.filter((q) => !text.includes(q))) {
    ctx.addIssue({ code: 'custom', path, message: `"${quote}" is not in the scenario's text` });
  }
}

/** What is wrong with a key by itself, and against what its card offers. */
export function addPickProblems(key: PickKey, card: Card, ctx: Issues) {
  const problem = (path: Path, message: string) => {
    ctx.addIssue({ code: 'custom', path: ['key', ...path], message });
  };
  const checkAnswer = (answer: string, path: Path) => {
    if (card.answers && !card.answers.some(({ id }) => id === answer)) {
      problem(path, `"${answer}" is not a choice`);
    }
  };
  const checkCase = ({ answer, reason, decidedBy }: Case, path: Path) => {
    checkAnswer(answer, [...path, 'answer']);
    if (reason !== undefined && !card.reasons?.some(({ id }) => id === reason)) {
      problem([...path, 'reason'], `"${reason}" is not one of the reasons`);
    }
    addMissingQuotes(card.text ?? '', decidedBy ?? [], ['key', ...path, 'decidedBy'], ctx);
  };

  checkCase(key, []);
  key.accepted.forEach((other, i) => {
    checkCase(other, ['accepted', i]);
  });
  key.runs.forEach((run, i) => {
    checkAnswer(run, ['runs', i]);
  });

  const credited = key.accepted.map(({ answer }) => answer);
  for (const answer of repeated([key.answer, ...credited])) {
    problem(['accepted'], `"${answer}" is listed twice as an answer`);
  }
  if (key.contested && credited.length === 0) {
    problem(['accepted'], 'a contested item must give credit to another answer too');
  }
  const others = [...new Set(key.runs.filter((run) => run !== key.answer))];
  if (others.length > 0 && !key.contested) {
    problem(['contested'], 'the three runs disagree, so the item must be contested');
  }
  for (const run of others.filter((other) => !credited.includes(other))) {
    problem(['accepted'], `a run answered "${run}", so it must earn partial credit`);
  }
}
