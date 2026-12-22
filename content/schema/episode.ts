import { z } from 'zod';
import { Choices, CodeNumber, Contested, Slug, Text, UnitNumber, choicesOf } from './common.ts';
import { pickFields, pickProblems } from './key.ts';

const judged = { why: Text, contested: Contested.optional() };

/** The episode's crisis: what would you add or change, and why? */
const StoryFork = z.strictObject({
  kind: z.literal('fork'),
  question: Text,
  /** What can be tapped: parts of the diagram, or things to add to it. */
  choices: choicesOf(z.strictObject({ id: Slug, text: Text, part: Slug.optional() })),
  reasons: Choices,
  key: z.strictObject({ ...judged, ...pickFields(Slug), reason: Slug }),
});

/** Tap the weak point: every answer is a part of the diagram. */
const Flaw = z.strictObject({
  kind: z.literal('flaw'),
  question: Text,
  key: z.strictObject({ ...judged, ...pickFields(Slug) }),
});

/** A number within a range: load, storage or bandwidth. */
const Estimate = z.strictObject({
  kind: z.literal('estimate'),
  question: Text,
  unit: Text,
  key: z
    .strictObject({ low: z.number().min(0), high: z.number().min(0), why: Text })
    .refine((key) => key.low <= key.high, 'the range ends below its start'),
});

/** The symptoms of a real outage: which cause? The postmortem has the answer. */
const Outage = z.strictObject({
  kind: z.literal('outage'),
  symptoms: Text,
  choices: Choices,
  key: z.strictObject({ answer: Slug, why: Text }),
  postmortem: Slug,
});

export const Exercise = z
  .discriminatedUnion('kind', [StoryFork, Flaw, Estimate, Outage])
  .superRefine((exercise, ctx) => {
    const problem = (place: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: ['key', place], message });
    };
    if (exercise.kind === 'fork' || exercise.kind === 'flaw') {
      for (const [place, message] of pickProblems(exercise.key)) problem(place, message);
    }
    if (exercise.kind === 'fork') {
      const { choices, reasons, key } = exercise;
      for (const id of new Set([key.answer, ...key.accepted, ...key.runs])) {
        if (!choices.some((choice) => choice.id === id))
          problem('answer', `"${id}" is not a choice`);
      }
      if (!reasons.some((reason) => reason.id === key.reason)) {
        problem('reason', `"${key.reason}" is not one of the reasons`);
      }
    }
    if (exercise.kind === 'outage') {
      const { choices, key } = exercise;
      if (!choices.some((choice) => choice.id === key.answer)) {
        problem('answer', `"${key.answer}" is not a choice`);
      }
    }
  });
export type Exercise = z.output<typeof Exercise>;

export const Episode = z.strictObject({
  id: Slug,
  unit: UnitNumber,
  /** Its place in the unit's order. */
  place: z.int().min(1),
  title: Text,
  story: Text,
  /** The diagram, as it looks at a step. */
  diagram: z.strictObject({ id: Slug, step: z.int().min(1) }).optional(),
  exercise: Exercise,
  /** The steps of a decision's ladder this episode teaches, counted from 1. */
  ladder: z
    .strictObject({ decision: CodeNumber, steps: z.array(z.int().min(1)).min(1) })
    .optional(),
  notes: z.array(Slug).default([]),
});
export type Episode = z.output<typeof Episode>;
