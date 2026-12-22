// What a batch of sheets leaves on disk: which item and which choices the numbers on each sheet stand
// for, and the answers of the runs.
import { z } from 'zod';
import type { Placed, Run } from './sheets.ts';

/** The runs must not see it: it has the ids. */
export const NUMBERS_FILE = 'not-for-the-runs.json';

const Sheet = z.strictObject({
  sheet: z.int(),
  run: z.literal([1, 2, 3]),
  items: z.array(
    z.strictObject({
      id: z.string(),
      choices: z.array(z.string()),
      reasons: z.array(z.string()),
      /** How many choices are asked for; 0 where the answer is a number. */
      picks: z.literal([0, 1, 2]),
    }),
  ),
});
export const Batch = z.strictObject({
  /** Each item as it was shown, by its fingerprint. */
  shown: z.record(z.string(), z.string()),
  sheets: z.array(Sheet),
});
export type Batch = z.output<typeof Batch>;
export type Sheet = Batch['sheets'][number];

export const sheetName = ({ sheet, run }: Pick<Sheet, 'sheet' | 'run'>) =>
  `sheet-${sheet}-run-${run}`;
export const answersName = (sheet: Pick<Sheet, 'sheet' | 'run'>) =>
  `${sheetName(sheet)}.answers.json`;

export const numbersOf = (sheet: number, run: Run, placed: readonly Placed[]): Sheet => ({
  sheet,
  run,
  items: placed.map(({ item, choices, reasons }) => ({
    id: item.id,
    choices: choices.map(({ id }) => id),
    reasons: reasons.map(({ id }) => id),
    picks: item.unit === undefined ? item.picks : 0,
  })),
});

const Place = z.int().min(1);
const Written = z.object({
  item: Place,
  answer: z.union([z.number(), z.tuple([Place, Place])]),
  reason: Place.nullish(),
  second: Place.nullish(),
  why: z.string().default(''),
  weighing: z.int().min(1).max(3),
  between: z.tuple([Place, Place]).nullish(),
  giveAway: z.array(z.string()).default([]),
});

/** What one run said about one item, in the item's own ids. */
export interface Said {
  run: Run;
  id: string;
  /** Two for an ask card, none for an estimate. */
  picks: readonly string[];
  number: number | undefined;
  reason: string | undefined;
  second: string | undefined;
  why: string;
  weighing: number;
  between: readonly string[];
  giveAway: readonly string[];
}

/** The answers of one run on one sheet, and what can't be read or is missing. */
export function readAnswers(sheet: Sheet, text: string): { said: Said[]; problems: string[] } {
  const name = answersName(sheet);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { said: [], problems: [`${name} is not valid JSON: ${(error as Error).message}`] };
  }
  const list = z.array(z.unknown()).safeParse(json);
  if (!list.success) return { said: [], problems: [`${name} is not a list of answers`] };

  const problems: string[] = [];
  const said = new Map<string, Said>();
  list.data.forEach((one, i) => {
    const read = Written.safeParse(one);
    if (!read.success) {
      const [issue] = read.error.issues;
      problems.push(
        `${name}, answer ${i + 1}: ${issue?.path.join('.') ?? ''} ${issue?.message ?? ''}`,
      );
      return;
    }
    const { item, answer, reason, second, why, weighing, between, giveAway } = read.data;
    const place = sheet.items[item - 1];
    if (!place || said.has(place.id)) {
      problems.push(`${name}: item ${item} is ${place ? 'answered twice' : 'not on the sheet'}`);
      return;
    }
    const wrong: string[] = [];
    const idAt = (ids: readonly string[], number: number, what: string) => {
      const id = ids[number - 1];
      if (id === undefined) wrong.push(`${name}, item ${item}: there is no ${what} ${number}`);
      return id ?? '';
    };
    const choice = (number: number) => idAt(place.choices, number, 'choice');
    const asksNumber = place.picks === 0;
    const given = [answer].flat();
    if (given.length !== (asksNumber ? 1 : place.picks) || new Set(given).size < given.length) {
      wrong.push(
        `${name}, item ${item}: ${place.picks === 2 ? 'two choices are' : 'one answer is'} asked for`,
      );
    }
    const needsReason = place.reasons.length > 0;
    if (needsReason && reason == null) wrong.push(`${name}, item ${item}: the reason is missing`);
    const answered: Said = {
      run: sheet.run,
      id: place.id,
      picks: asksNumber ? [] : given.map(choice),
      number: asksNumber ? given[0] : undefined,
      reason: needsReason && reason != null ? idAt(place.reasons, reason, 'reason') : undefined,
      second: asksNumber || second == null ? undefined : choice(second),
      why,
      weighing,
      between: asksNumber || between == null ? [] : between.map(choice),
      giveAway,
    };
    if (wrong.length > 0) problems.push(...wrong);
    else said.set(place.id, answered);
  });
  const left = sheet.items.flatMap(({ id }, i) => (said.has(id) ? [] : [i + 1]));
  if (left.length > 0)
    problems.push(`${name}: no answer that can be read for item ${left.join(', ')}`);
  return { said: [...said.values()], problems };
}
