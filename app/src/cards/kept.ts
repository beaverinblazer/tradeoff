// Something small kept in local storage, apart from the log: what the learner has open. Losing it
// costs a few minutes at most.
import { z } from 'zod';

/** What the learner gave, as it is kept. */
export const KeptGiven = z.object({
  picks: z.array(z.string()).readonly(),
  reason: z.string().optional(),
  cost: z.string().optional(),
  number: z.string().optional(),
});

export interface Kept<T> {
  /** Undefined when there is none, or when it can't be read. */
  read: () => T | undefined;
  write: (one: T) => void;
  forget: () => void;
}

export const kept = <T>(key: string, schema: z.ZodType<T>): Kept<T> => ({
  read() {
    try {
      return schema.parse(JSON.parse(localStorage.getItem(key) ?? ''));
    } catch {
      return undefined;
    }
  },
  write(one) {
    try {
      localStorage.setItem(key, JSON.stringify(one));
    } catch {
      // Storage is full or blocked: it then lasts as long as the screen.
    }
  },
  forget() {
    try {
      localStorage.removeItem(key);
    } catch {
      // Blocked: then nothing was kept either.
    }
  },
});
