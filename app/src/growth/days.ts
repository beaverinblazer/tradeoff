// The days learned, and the streak: a habit is most days, so a short break belongs to it.
import { type LocalDay, addDays } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';

/** Days in a row that may be missed: with four learning days a week, three are free. */
export const FORGIVEN = 3;

/** Every day with something in the log, each once, in order. */
export const daysLearned = ({ answers, episodes, sessions }: History): LocalDay[] =>
  [...new Set([...answers, ...episodes, ...sessions].map(({ day }) => day))].sort();

/** Whether the next day of learning still belongs with the one before. */
const goesOn = (before: LocalDay, next: LocalDay) => next <= addDays(before, FORGIVEN + 1);

/** The days learned with no longer break between them, up to now; 0 once the break is longer. */
export function streakOf(days: readonly LocalDay[], today: LocalDay): number {
  let next = today;
  let streak = 0;
  for (const day of [...days].reverse()) {
    if (!goesOn(day, next)) break;
    streak += 1;
    next = day;
  }
  return streak;
}
