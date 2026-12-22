// Where the learner is in an episode, with the answers given so far. The log gets the episode only
// at its end.
import { Slug } from '@tradeoff/content/schema';
import { z } from 'zod';
import { KeptGiven, kept } from '../cards/kept.ts';

const Place = z.object({
  episode: Slug,
  /** The part they are at, from 0. */
  at: z.int().min(0),
  /** The answers, by part. The last may be to the part they are at: answered, not yet left. */
  given: z.array(KeptGiven),
});
export type Place = z.output<typeof Place>;

const place = kept('tradeoff-episode', Place);

/** Undefined when they are in none, or in another one. */
export function readPlace(episode: string): Place | undefined {
  const one = place.read();
  return one?.episode === episode ? one : undefined;
}

export const writePlace = place.write;
export const forgetPlace = place.forget;
