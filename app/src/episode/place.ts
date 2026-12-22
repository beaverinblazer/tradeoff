// Where the learner is in an episode, with the answers given so far. It is in local storage, apart
// from the log, which gets the episode only at its end: losing this costs a few minutes again.
import { Slug } from '@tradeoff/content/schema';
import { z } from 'zod';

const Given = z.object({
  picks: z.array(z.string()).readonly(),
  reason: z.string().optional(),
  number: z.string().optional(),
});

const Place = z.object({
  episode: Slug,
  /** The part they are at, from 0. */
  at: z.int().min(0),
  /** The answers, by part. The last may be to the part they are at: answered, not yet left. */
  given: z.array(Given),
});
export type Place = z.output<typeof Place>;

const KEY = 'tradeoff-episode';

/** Undefined when they are in none, in another one, or when it can't be read. */
export function readPlace(episode: string): Place | undefined {
  try {
    const place = Place.parse(JSON.parse(localStorage.getItem(KEY) ?? ''));
    return place.episode === episode ? place : undefined;
  } catch {
    return undefined;
  }
}

export function writePlace(place: Place): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // Storage is full or blocked: the place then lasts as long as the screen.
  }
}

export function forgetPlace(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Blocked: then nothing was kept either.
  }
}
