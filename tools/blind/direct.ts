// The direct reader: an agent that has the right answer in hand, and is asked only if the text gives it away.
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { shuffled } from '../../app/src/cards/shuffle.ts';
import type { BlindItem } from './items.ts';
import { isQuotedFrom } from './phrases.ts';
import { keyOf } from './report.ts';

/** About as many as one reader judges with care; more than on a blind sheet, for there is no case to solve. */
export const PER_READER = 30;

/** The two questions there are. Each was measured on its own kinds of card, so each has sheets of its own. */
type Asked = 'option' | 'choice';
const ASKED: Partial<Record<string, Asked>> = {
  fork: 'option',
  messy: 'option',
  price: 'choice',
  compare: 'choice',
  note: 'choice',
};

/** Undefined for the kinds the reader was not measured on. */
export function askedOf({ source }: BlindItem): Asked | undefined {
  if ('card' in source) return ASKED[source.card.card];
  return source.episode.exercise.kind === 'fork' ? 'option' : undefined;
}

const INTRO: Record<Asked, string> = {
  option: `Each card below tells a case and asks which of the options fits it best. A learner is to find that out by
weighing the facts. You know the right answer. Read each card with it in hand, and say if the text gives the
answer away, so that the learner has nothing left to weigh.

A text gives its answer away if a sentence, in whatever words,
- describes the right option as the solution, or has somebody in the story ask for it or propose it;
- tells that the people already have, use or know the right option, or something that works the same way;
- states the reason for the right option as a conclusion, instead of a fact from which the learner has to get there.

A fact that speaks for the right option is not a give-away, even if it is strong: numbers, limits, what happened,
who is there. Every card needs such facts.`,
  choice: `Each card below tells a case, asks something about it and lists choices. A learner is to find the right one by
thinking about the case. You know the right one. Read each card with it in hand, and say if the text gives it
away, so that the learner has nothing left to work out and only has to match the words.

A text gives its answer away if a sentence, in whatever words,
- says what the right choice says, as something already known, seen or decided;
- has somebody in the story say it;
- states the reason for it as a conclusion, instead of a fact from which the learner has to get there.

A fact that leads to the right choice is not a give-away, even if it is strong: numbers, limits, how something
works, what happened. Every card needs such facts, and the learner still has to see what follows from them.`,
};

const FORMAT = `Work alone: read this file and no other, look nothing up. Judge each card for itself. Write one JSON array with an
object for each card, in the order of the cards, and nothing else:

{ "card": 1, "verdict": 0, "quote": "" }

- verdict: 0 no sentence gives it away; 1 a sentence comes close, and could be put more plainly as a fact;
  2 a sentence gives it away.
- quote: for 1 and 2, that sentence or the part of it, word for word. Otherwise "".`;

/** One card as the reader sees it. Its choices stand in one order for everybody. */
const cardText = (item: BlindItem): string =>
  [
    item.text,
    `**${item.question}**`,
    [...item.choices]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(({ id, text }) => `- ${text}${id === keyOf(item) ? '  ← right' : ''}`)
      .join('\n'),
  ].join('\n\n');

/** Changes with anything the reader sees, the right answer among it. */
export const readingPrint = (item: BlindItem): string =>
  createHash('sha256').update(cardText(item)).digest('hex').slice(0, 12);

export interface ReaderSheet {
  name: string;
  items: BlindItem[];
}

/** The sheets of a batch: the two questions apart, and each reader with an order of its own. */
export function readerSheets(items: readonly BlindItem[], readers: number, seed: string) {
  const groups = (['option', 'choice'] as const).flatMap((asked) => {
    const mine = shuffled(
      items.filter((item) => askedOf(item) === asked),
      seed,
    );
    const count = Math.ceil(mine.length / PER_READER);
    return Array.from({ length: count }, (_, n) => mine.filter((_, i) => i % count === n));
  });
  return groups.flatMap((group, n) =>
    Array.from({ length: readers }, (_, r): ReaderSheet => {
      const name = `cards-${n + 1}-reader-${r + 1}`;
      return { name, items: shuffled(group, `${seed}/${name}`) };
    }),
  );
}

export function readerText({ items }: ReaderSheet, answersFile: string): string {
  const [first] = items;
  const asked = first && askedOf(first);
  if (!asked) throw new Error('a reader’s sheet needs cards the reader can judge');
  return `${[
    '# Cards to read',
    INTRO[asked],
    `${FORMAT}\n\nSave it as ${answersFile}`,
    ...items.map((item, i) => `## Card ${i + 1}\n\n${cardText(item)}`),
  ].join('\n\n')}\n`;
}

/** The readers must not see it: it has the ids. */
export const READINGS_FILE = 'not-for-the-readers.json';

/** Which card each number on each sheet stands for, and how it looked. */
export const Readings = z.strictObject({
  shown: z.record(z.string(), z.string()),
  sheets: z.array(z.strictObject({ name: z.string(), items: z.array(z.string()) })),
});
export type Readings = z.output<typeof Readings>;

export const readingsOf = (sheets: readonly ReaderSheet[]): Readings => ({
  shown: Object.fromEntries(
    sheets.flatMap(({ items }) => items.map((item) => [item.id, readingPrint(item)])),
  ),
  sheets: sheets.map(({ name, items }) => ({ name, items: items.map(({ id }) => id) })),
});

const Verdict = z.object({
  card: z.int().min(1),
  verdict: z.literal([0, 1, 2]),
  quote: z.string().default(''),
});

export interface Reading {
  id: string;
  /** How the card looked to this reader. */
  print: string;
  verdict: 0 | 1 | 2;
  quote: string;
}

/** What one reader wrote, and what can't be read or is missing. */
export function readVerdicts(
  { shown }: Pick<Readings, 'shown'>,
  { name, items }: Readings['sheets'][number],
  text: string,
): { readings: Reading[]; problems: string[] } {
  const file = `${name}.answers.json`;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { readings: [], problems: [`${file} is not valid JSON: ${(error as Error).message}`] };
  }
  const list = z.array(Verdict).safeParse(json);
  if (!list.success) {
    const [issue] = list.error.issues;
    return {
      readings: [],
      problems: [`${file}: ${issue?.path.join('.') ?? ''} ${issue?.message ?? ''}`],
    };
  }
  const problems: string[] = [];
  const readings = new Map<string, Reading>();
  for (const { card, verdict, quote } of list.data) {
    const id = items[card - 1];
    if (id === undefined || readings.has(id)) {
      problems.push(`${file}: card ${card} is ${id === undefined ? 'not there' : 'judged twice'}`);
    } else if (verdict > 0 && quote.trim() === '') {
      problems.push(`${file}: card ${card} is flagged without a quote`);
    } else {
      readings.set(id, { id, print: shown[id] ?? '', verdict, quote });
    }
  }
  const left = items.flatMap((id, i) => (readings.has(id) ? [] : [i + 1]));
  if (left.length > 0) problems.push(`${file}: no verdict that can be read for ${left.join(', ')}`);
  return { readings: [...readings.values()], problems };
}

/** How many readers an item needs once one of them has flagged it. */
const ENOUGH = 3;

/** All readings so far, card by card; one made before the card changed doesn't count. */
export function readingsText(items: readonly BlindItem[], all: readonly Reading[]): string {
  const read = items.flatMap((item) => {
    const print = readingPrint(item);
    const mine = all.filter((one) => one.id === item.id && one.print === print);
    const flags = mine.filter(({ verdict }) => verdict > 0);
    return mine.length > 0 ? [{ item, mine, flags }] : [];
  });
  type Read = (typeof read)[number];
  const lines = ({ item, mine, flags }: Read) => [
    `${item.id} (${item.about}); right: ${keyOf(item)}; flagged by ${flags.length} of ${mine.length}`,
    ...flags.map(
      ({ verdict, quote }) =>
        `  ${verdict === 2 ? 'gives it away' : 'comes close'}: “${quote}”${isQuotedFrom(item.text, quote) ? '' : ' (not in the text word for word)'}`,
    ),
    '',
  ];
  const part = (title: string, list: readonly Read[]) =>
    list.length === 0 ? [] : [`${title} (${list.length})`, '', ...list.flatMap(lines)];

  const waiting = read.filter(({ mine, flags }) => flags.length > 0 && mine.length < ENOUGH);
  const settled = read.filter(({ mine }) => mine.length >= ENOUGH);
  const changed = new Set(
    all
      .filter(
        ({ id }) => items.some((item) => item.id === id) && !read.some((r) => r.item.id === id),
      )
      .map(({ id }) => id),
  );
  return [
    ...part(
      'FLAGGED BY MOST: read it closely; reword it if the sentence states the answer or its reason',
      settled.filter(({ mine, flags }) => flags.length * 2 > mine.length),
    ),
    ...part(
      'FLAGGED BY FEW: read the quote',
      settled.filter(({ mine, flags }) => flags.length > 0 && flags.length * 2 <= mine.length),
    ),
    ...part('FLAGGED, AND NOT READ BY THREE YET', waiting),
    ...(waiting.length > 0
      ? [
          'Two more readers for these:',
          `  ./tradeoff blind direct --readers 2 ${waiting.map(({ item }) => item.id).join(' ')}`,
          '',
        ]
      : []),
    ...(changed.size > 0 ? [`changed since they were read: ${[...changed].join(', ')}`] : []),
    `${read.filter(({ flags }) => flags.length === 0).length} of ${read.length} items were flagged by nobody.`,
  ].join('\n');
}
