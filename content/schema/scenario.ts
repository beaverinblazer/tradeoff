// One card with its key. A fork's and a messy case's key is also the guide for a Defend card:
// the constraint named, the cost admitted, what would flip it.
import { z } from 'zod';
import { Choices, CodeNumber, OptionId, Slug, Text, repeated } from './common.ts';
import { keyBase, pickFields, pickProblems, runsOf } from './key.ts';

type Issues = z.core.$RefinementCtx;

const addKeyProblems = (problems: [string, string][], ctx: Issues) => {
  for (const [place, message] of problems) {
    ctx.addIssue({ code: 'custom', path: ['key', place], message });
  }
};

/** Every answer a key names must be one the card offers. */
const addUnknownAnswers = (
  offered: readonly string[],
  key: { answer: string; accepted: string[]; runs: string[] },
  ctx: Issues,
) => {
  for (const place of ['answer', 'accepted', 'runs'] as const) {
    for (const id of new Set([key[place]].flat())) {
      if (!offered.includes(id)) {
        ctx.addIssue({ code: 'custom', path: ['key', place], message: `"${id}" is not a choice` });
      }
    }
  }
};

/** The words a key points at must be in the scenario, letter for letter. */
const addMissingQuotes = (text: string, quotes: readonly string[], path: string[], ctx: Issues) => {
  for (const quote of quotes.filter((q) => !text.includes(q))) {
    ctx.addIssue({ code: 'custom', path, message: `"${quote}" is not in the scenario's text` });
  }
};

const card = { id: Slug, decision: CodeNumber, domain: Slug, text: Text };

/** The key of a choice between the decision's options. */
const optionKey = {
  ...keyBase,
  ...pickFields(OptionId),
  cost: Text,
  whatFlips: Text,
};

const choiceKey = z.strictObject({ ...keyBase, ...pickFields(Slug) });

const Fork = z
  .strictObject({
    ...card,
    card: z.literal('fork'),
    reasons: Choices,
    key: z.strictObject({
      ...optionKey,
      reason: Slug,
      /** The scenario's own words that decide it. */
      decidedBy: z.array(Text).min(1),
    }),
  })
  .superRefine(({ text, reasons, key }, ctx) => {
    addKeyProblems(pickProblems(key), ctx);
    addMissingQuotes(text, key.decidedBy, ['key', 'decidedBy'], ctx);
    if (!reasons.some((reason) => reason.id === key.reason)) {
      addKeyProblems([['reason', `"${key.reason}" is not one of the reasons`]], ctx);
    }
  });

const Messy = z
  .strictObject({
    ...card,
    card: z.literal('messy'),
    /** The constraints in conflict, in the scenario's own words. */
    constraints: z.array(Text).min(3, 'a messy case has at least 3 constraints'),
    key: z.strictObject(optionKey),
  })
  .superRefine(({ text, constraints, key }, ctx) => {
    addKeyProblems(pickProblems(key), ctx);
    addMissingQuotes(text, constraints, ['constraints'], ctx);
    for (const constraint of repeated(constraints)) {
      ctx.addIssue({
        code: 'custom',
        path: ['constraints'],
        message: `"${constraint}" is listed twice`,
      });
    }
  });

/** How a new fact changes an option's fit, in order: the next answer over earns partial credit. */
export const Direction = z.enum(['much-less', 'less', 'same', 'more', 'much-more']);
export type Direction = z.output<typeof Direction>;

const side = (direction: Direction) =>
  Math.sign(Direction.options.indexOf(direction) - Direction.options.indexOf('same'));

const Shift = z
  .strictObject({
    ...card,
    card: z.literal('shift'),
    option: OptionId,
    newFact: Text,
    key: z.strictObject({ ...keyBase, answer: Direction, runs: runsOf(Direction) }),
  })
  .superRefine(({ key }, ctx) => {
    if (!key.contested && key.runs.some((run) => side(run) !== side(key.answer))) {
      addKeyProblems(
        [['contested', 'the three runs disagree on the direction, so the item must be contested']],
        ctx,
      );
    }
  });

/** The learner picks the 2 questions whose answers would change the decision most. */
const Ask = z
  .strictObject({
    ...card,
    card: z.literal('ask'),
    questions: z
      .array(
        z.strictObject({
          id: Slug,
          text: Text,
          /** How much its answer would change the decision: 0 not at all, 3 completely. */
          worth: z.int().min(0).max(3),
          why: Text,
        }),
      )
      .min(4)
      .max(6),
    key: z.strictObject({ ...keyBase, runs: runsOf(z.tuple([Slug, Slug])) }),
  })
  .superRefine(({ questions, key }, ctx) => {
    const worth = new Map(questions.map((question) => [question.id, question.worth]));
    for (const id of repeated(questions.map((question) => question.id))) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: `two questions have the id "${id}"`,
      });
    }
    const [first = 0, second = 0] = [...worth.values()].sort((a, b) => b - a);
    if (second === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'at least 2 questions must be worth asking',
      });
    }
    for (const [a, b] of key.runs) {
      const unknown = [a, b].filter((id) => !worth.has(id));
      if (unknown.length > 0 || a === b) {
        addKeyProblems([['runs', `"${a}" and "${b}" are not two of the questions`]], ctx);
      } else if (!key.contested && (worth.get(a) ?? 0) + (worth.get(b) ?? 0) < first + second) {
        addKeyProblems(
          [['contested', `a run picked "${a}" and "${b}", so the item must be contested`]],
          ctx,
        );
      }
    }
  });

const Price = z
  .strictObject({
    ...card,
    card: z.literal('price'),
    /** The option that was chosen; the choices are what it may have given up. */
    option: OptionId,
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ choices, key }, ctx) => {
    addKeyProblems(pickProblems(key), ctx);
    addUnknownAnswers(
      choices.map((c) => c.id),
      key,
      ctx,
    );
  });

const Compare = z
  .strictObject({
    id: Slug,
    decision: CodeNumber,
    card: z.literal('compare'),
    cases: z.tuple([
      z.strictObject({ domain: Slug, text: Text }),
      z.strictObject({ domain: Slug, text: Text }),
    ]),
    /** The deep reasons to choose from; the two cases share one. */
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ cases, choices, key }, ctx) => {
    addKeyProblems(pickProblems(key), ctx);
    addUnknownAnswers(
      choices.map((c) => c.id),
      key,
      ctx,
    );
    if (cases[0].domain === cases[1].domain) {
      ctx.addIssue({
        code: 'custom',
        path: ['cases'],
        message: 'the two cases must come from different domains',
      });
    }
  });

/** Practice for a concept note: a fact from it meets a concrete system. */
const NoteCard = z
  .strictObject({
    id: Slug,
    note: Slug,
    domain: Slug,
    text: Text,
    card: z.literal('note'),
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ choices, key }, ctx) => {
    addKeyProblems(pickProblems(key), ctx);
    addUnknownAnswers(
      choices.map((c) => c.id),
      key,
      ctx,
    );
  });

export const Scenario = z.discriminatedUnion('card', [
  Fork,
  Messy,
  Shift,
  Ask,
  Price,
  Compare,
  NoteCard,
]);
export type Scenario = z.output<typeof Scenario>;
export type CardKind = Scenario['card'];
