import { FAST_AREAS } from '../../../content/schema/index.ts';
import { type Rule, problem } from '../content.ts';

const MONTHS = 6;

/** The same day so many months later, or that month's last day when it is shorter. */
export function monthsLater(day: string, months: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const lastDate = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(date, lastDate)))
    .toISOString()
    .slice(0, 10);
}

/** Fast-moving content was checked in the last six months; no date is still to come. */
export const freshness: Rule = ({ items }, today) => [
  ...[...items.decisions, ...items.notes].flatMap(({ file, value: { area, checked } }) => {
    if (checked === undefined) {
      return FAST_AREAS.includes(area)
        ? [problem(file, 'checked', `is missing: the area "${area}" moves fast`)]
        : [];
    }
    if (checked > today) return [problem(file, 'checked', `${checked} is in the future`)];
    return monthsLater(checked, MONTHS) < today
      ? [problem(file, 'checked', `${checked} is more than ${MONTHS} months ago: check it again`)]
      : [];
  }),
  ...items.sources
    .filter(({ value }) => value.opened > today)
    .map(({ file, value }) => problem(file, 'opened', `${value.opened} is in the future`)),
];
