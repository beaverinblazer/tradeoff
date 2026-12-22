// The pieces every kind of content is built from.
import { z } from 'zod';

/** Text with something in it, and no stray space around it. */
export const Text = z
  .string()
  .min(1, 'is empty')
  .refine((text) => text === text.trim(), 'starts or ends with a space');

/** An id, also the item's file name: lower-case words joined by hyphens. */
export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lower-case words joined by hyphens');

/** A day, as 2026-12-22. */
export const Day = z.iso.date('must be a real day, as 2026-12-22');

/** The result code has two digits for a decision and for a session, and 0 stands for none. */
export const CodeNumber = z
  .int('must be a whole number')
  .min(1, 'must be 1 to 99')
  .max(99, 'must be 1 to 99');

/** A unit's number in course.json, which has them from 1. */
export const UnitNumber = z.int();

export const OptionId = z.enum(['A', 'B', 'C', 'D', 'E']);
export type OptionId = z.output<typeof OptionId>;

/** A source, and what it is cited for here. */
export const Citation = z.strictObject({ source: Slug, for: Text });
export type Citation = z.output<typeof Citation>;

export const Citations = z.array(Citation).min(1, 'needs at least one source');

/** Chapters of DDIA (2nd edition) to read: a pointer, never what a claim rests on. */
export const DdiaChapters = z.array(z.int().min(1).max(14)).min(1);

/** Experts split on this: why they do. */
export const Contested = z.strictObject({ why: Text });

/** The areas of the course, as in the plan. */
export const Area = z.enum([
  'scale-and-choosing',
  'apis',
  'traffic-and-caching',
  'storing-data',
  'services-and-messages',
  'copies-and-splitting',
  'correctness-and-agreement',
  'failure-and-overload',
  'data-that-flows',
  'search-and-location',
  'apps-and-real-time',
  'security-and-privacy',
  'running-it',
  'ai-features',
  'ai-agents',
]);
export type Area = z.output<typeof Area>;

/** Areas that move fast as a whole, so their content must say when it was last checked. */
export const FAST_AREAS: readonly Area[] = ['ai-features', 'ai-agents'];

/** One of the answers a learner can tap. */
export const Choice = z.strictObject({ id: Slug, text: Text });
export type Choice = z.output<typeof Choice>;

/** The values that appear more than once. */
export const repeated = <T>(values: readonly T[]): T[] => [
  ...new Set(values.filter((value, i) => values.indexOf(value) !== i)),
];

/** A list of things to tap, each with its own id. */
export const choicesOf = <T extends z.ZodType<{ id: string }>>(choice: T) =>
  z
    .array(choice)
    .min(2)
    .max(6)
    .superRefine((choices, ctx) => {
      for (const id of repeated(choices.map((c) => c.id))) {
        ctx.addIssue({ code: 'custom', message: `two choices have the id "${id}"` });
      }
    });

export const Choices = choicesOf(Choice);
