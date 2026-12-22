import { z } from 'zod';
import {
  Area,
  Citations,
  CodeNumber,
  Contested,
  Day,
  DdiaChapters,
  OptionId,
  Text,
  UnitNumber,
  repeated,
} from './common.ts';

const Option = z.strictObject({
  id: OptionId,
  name: Text,
  /** The condition under which it is the best choice. */
  winsWhen: Text,
  /** What choosing it costs. */
  costs: Text,
  /**
   * The words that belong to it and would give it away in a scenario: product names, abbreviations,
   * words that say it outright. Empty when it has none, never left out.
   */
  givenAwayBy: z.array(Text),
});

/** A row of the decision page: what each option means for one dimension, such as replay. */
const Dimension = z.strictObject({ name: Text, values: z.partialRecord(OptionId, Text) });

export const Decision = z
  .strictObject({
    number: CodeNumber,
    unit: UnitNumber,
    area: Area,
    question: Text,
    options: z.array(Option).min(2).max(5),
    dimensions: z.array(Dimension).min(1),
    whatDecides: z.array(Text).min(1),
    whatFlips: z.array(Text).min(1),
    confusedWith: z.array(z.strictObject({ decision: CodeNumber, why: Text })).default([]),
    /** What holds whichever option wins. */
    keepInMind: z.array(Text).default([]),
    /** For reviewing someone else's design. */
    lens: z.strictObject({
      questions: z.array(Text).min(1),
      warningSigns: z.array(Text).min(1),
      strongAnswer: Text,
    }),
    contested: Contested.optional(),
    /** Only on fast-moving content: when it, its ladder and its scenarios were last checked. */
    checked: Day.optional(),
    sources: Citations,
    ddia: DdiaChapters.optional(),
  })
  .superRefine((decision, ctx) => {
    const ids = decision.options.map((option) => option.id);
    if (ids.join('') !== 'ABCDE'.slice(0, ids.length)) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: `options must be lettered A, B, C… in order, not ${ids.join(', ')}`,
      });
    }
    decision.confusedWith.forEach((other, i) => {
      if (other.decision === decision.number) {
        ctx.addIssue({
          code: 'custom',
          path: ['confusedWith', i],
          message: 'a decision is not confused with itself',
        });
      }
    });
    for (const name of repeated(decision.dimensions.map((dimension) => dimension.name))) {
      ctx.addIssue({ code: 'custom', path: ['dimensions'], message: `"${name}" is listed twice` });
    }
    decision.dimensions.forEach(({ name, values }, i) => {
      const rated = Object.keys(values).sort();
      if (rated.join() !== [...ids].sort().join()) {
        ctx.addIssue({
          code: 'custom',
          path: ['dimensions', i],
          message: `"${name}" must say something for every option and no other`,
        });
      }
    });
  });
export type Decision = z.output<typeof Decision>;
