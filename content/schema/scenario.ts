// One card with its key. The case a fork's or a messy case's key makes for an answer is also the
// guide for a Defend card on it: the constraint named, the cost admitted, what would flip it.
import { z } from 'zod';
import { Choices, CodeNumber, OptionId, Slug, Text, repeated } from './common.ts';
import { addMissingQuotes, addPickProblems, keyBase, pickFields, runsOf } from './key.ts';

const card = { id: Slug, decision: CodeNumber, domain: Slug, text: Text };

/** Words the give-away check would refuse, quoted from the text, and why the card needs them. */
const namesAnswer = z.array(z.strictObject({ words: Text, why: Text })).default([]);

/** The case for one of the decision's options. */
const optionCase = { answer: OptionId, why: Text, cost: Text, whatFlips: Text };

const choiceKey = z.strictObject({ ...keyBase, ...pickFields({ answer: Slug, why: Text }) });

const Fork = z
  .strictObject({
    ...card,
    card: z.literal('fork'),
    namesAnswer,
    reasons: Choices,
    key: z.strictObject({
      ...keyBase,
      ...pickFields({
        ...optionCase,
        reason: Slug,
        /** The scenario's own words that decide it. */
        decidedBy: z.array(Text).min(1),
      }),
    }),
  })
  .superRefine(({ text, reasons, key }, ctx) => {
    addPickProblems(key, { reasons, text }, ctx);
  });

const Messy = z
  .strictObject({
    ...card,
    card: z.literal('messy'),
    namesAnswer,
    /** The constraints in conflict, in the scenario's own words. */
    constraints: z.array(Text).min(3, 'a messy case has at least 3 constraints'),
    key: z.strictObject({ ...keyBase, ...pickFields(optionCase) }),
  })
  .superRefine(({ text, constraints, key }, ctx) => {
    addPickProblems(key, {}, ctx);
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

/** Whether the option fits worse (-1), as before (0) or better (1). */
export const sideOf = (direction: Direction) =>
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
    if (!key.contested && key.runs.some((run) => sideOf(run) !== sideOf(key.answer))) {
      ctx.addIssue({
        code: 'custom',
        path: ['key', 'contested'],
        message: 'the three runs disagree on the direction, so the item must be contested',
      });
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
    key.runs.forEach(([a, b], i) => {
      const problem = (path: (string | number)[], message: string) => {
        ctx.addIssue({ code: 'custom', path: ['key', ...path], message });
      };
      const total = (worth.get(a) ?? 0) + (worth.get(b) ?? 0);
      if (!worth.has(a) || !worth.has(b) || a === b) {
        problem(['runs', i], `"${a}" and "${b}" are not two of the questions`);
      } else if (!key.contested && total < first + second) {
        problem(['contested'], `a run picked "${a}" and "${b}", so the item must be contested`);
      }
    });
  });

const Price = z
  .strictObject({
    ...card,
    card: z.literal('price'),
    namesAnswer,
    /** The option that was chosen; the choices are what it may have given up. */
    option: OptionId,
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ choices, key }, ctx) => {
    addPickProblems(key, { answers: choices }, ctx);
  });

const Compare = z
  .strictObject({
    id: Slug,
    decision: CodeNumber,
    card: z.literal('compare'),
    namesAnswer,
    cases: z.tuple([
      z.strictObject({ domain: Slug, text: Text }),
      z.strictObject({ domain: Slug, text: Text }),
    ]),
    /** The deep reasons to choose from; the two cases share one. */
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ cases, choices, key }, ctx) => {
    addPickProblems(key, { answers: choices }, ctx);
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
    namesAnswer,
    choices: Choices,
    key: choiceKey,
  })
  .superRefine(({ choices, key }, ctx) => {
    addPickProblems(key, { answers: choices }, ctx);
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
