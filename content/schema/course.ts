import { z } from 'zod';
import { Slug, Text, UnitNumber, repeated } from './common.ts';

const Unit = z.strictObject({
  number: UnitNumber,
  title: Text,
  /** `closing` is the last unit: it teaches the control decisions, after the final test. */
  kind: z.enum(['normal', 'capstone', 'closing']),
});

/** The course's frame: its units, the domains scenarios are set in, and the two tests. */
export const Course = z
  .strictObject({
    units: z.array(Unit).min(1),
    domains: z.array(z.strictObject({ id: Slug, name: Text })),
    /** Scenarios kept for the tests in week 0 and after the capstone: the same in both. */
    tests: z.strictObject({ weekZero: z.array(Slug), final: z.array(Slug) }),
  })
  .superRefine(({ units, domains, tests }, ctx) => {
    if (units.some((unit, i) => unit.number !== i + 1)) {
      ctx.addIssue({
        code: 'custom',
        path: ['units'],
        message: 'units must be numbered 1, 2, 3… in order',
      });
    }
    if (units.findIndex((unit) => unit.kind === 'closing') !== units.length - 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['units'],
        message: 'the last unit, and only the last, must be the closing unit',
      });
    }
    for (const test of ['weekZero', 'final'] as const) {
      for (const id of repeated(tests[test])) {
        ctx.addIssue({ code: 'custom', path: ['tests', test], message: `"${id}" is listed twice` });
      }
    }
    // Two sets of questions can't be known to be equally hard, so the final test repeats the first.
    const first = new Set(tests.weekZero);
    const final = new Set(tests.final);
    const isSame = final.size === first.size && tests.final.every((id) => first.has(id));
    if (final.size > 0 && !isSame) {
      ctx.addIssue({
        code: 'custom',
        path: ['tests', 'final'],
        message: 'the final test must ask the scenarios of the week-0 test, or none yet',
      });
    }
    for (const id of repeated(domains.map((domain) => domain.id))) {
      ctx.addIssue({ code: 'custom', path: ['domains'], message: `"${id}" is listed twice` });
    }
  });
export type Course = z.output<typeof Course>;
