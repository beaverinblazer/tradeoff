/** A calendar day where the learner is, as 2026-12-22. Days compare as text. */
export type LocalDay = string;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The local day of an instant: a day ends at the learner's midnight, not at UTC's. */
export const localDay = (now: Date): LocalDay =>
  `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** The day `days` later, by the calendar: it has no clock in it, so clock changes can't move it. */
export function addDays(day: LocalDay, days: number): LocalDay {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
