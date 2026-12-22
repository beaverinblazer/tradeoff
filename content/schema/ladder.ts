import { z } from 'zod';
import { Citations, CodeNumber, Contested, OptionId, Text } from './common.ts';

/** A decision's question asked again and again, with one constraint changed at each step. */
export const Ladder = z.strictObject({
  decision: CodeNumber,
  /** The setting that stays the same through the steps. */
  setting: Text,
  steps: z
    .array(
      z.strictObject({
        change: Text,
        best: OptionId,
        why: Text,
        youPay: Text,
        contested: Contested.optional(),
      }),
    )
    .min(2),
  sources: Citations,
});
export type Ladder = z.output<typeof Ladder>;
