// The card whose answer the learner is still reading: after a reload it is there again, until Next.
import { Slug } from '@tradeoff/content/schema';
import { z } from 'zod';
import { KeptGiven, kept } from '../cards/kept.ts';

const Answered = z.object({
  scenario: Slug,
  /** When it was answered, as the log has it. */
  at: z.string(),
  given: KeptGiven,
});

export const answered = kept('tradeoff-card', Answered);
