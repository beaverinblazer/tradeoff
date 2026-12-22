// What the learner said to the offer of the first test. Kept in this browser, apart from the log.
import { z } from 'zod';
import { kept } from '../cards/kept.ts';

/** `later`: not now, so no offer, only a way in. `never`: not a word of it again. */
export const firstTestChoice = kept('tradeoff-first-test', z.enum(['later', 'never']));
