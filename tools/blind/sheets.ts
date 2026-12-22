// The sheets for the blind runs: which items go on which, in what order, and the text of one.
import { createHash } from 'node:crypto';
import { shuffled } from '../../app/src/cards/shuffle.ts';
import type { BlindItem, Shown } from './items.ts';

export const RUNS = [1, 2, 3] as const;
export type Run = (typeof RUNS)[number];

/** About as many as one fresh agent answers with care. */
export const PER_SHEET = 20;

/** An item as one run sees it. */
export interface Placed {
  item: BlindItem;
  choices: readonly Shown[];
  reasons: readonly Shown[];
}

/** Changes with anything a run sees, whatever its order; not with the key. */
export const fingerprint = ({ text, question, choices, reasons, unit }: BlindItem): string =>
  createHash('sha256')
    .update(JSON.stringify([text, question, choices, reasons, unit]))
    .digest('hex')
    .slice(0, 12);

/**
 * The items dealt out like cards, one subject after the other. A sheet gets a second item of a subject
 * only when each has one, and never a second card of a note: there are sheets enough for that.
 */
export function deal(items: readonly BlindItem[]): BlindItem[][] {
  const subjects = Map.groupBy(items, ({ subject }) => subject);
  const notes = [...subjects].filter(([subject]) => subject.startsWith('note '));
  const count = Math.max(
    Math.ceil(items.length / PER_SHEET),
    ...notes.map(([, cards]) => cards.length),
  );
  const sheets: BlindItem[][] = Array.from({ length: count }, () => []);
  [...subjects.values()].flat().forEach((item, i) => {
    sheets[i % count]?.push(item);
  });
  return sheets;
}

/** A sheet for one run. Each run has an order of its own, so that no place wins by itself. */
export const placedFor = (items: readonly BlindItem[], seed: string): Placed[] =>
  shuffled(items, seed).map((item) => ({
    item,
    choices: item.isScale ? item.choices : shuffled(item.choices, `${seed}/${item.id}`),
    reasons: shuffled(item.reasons ?? [], `${seed}/${item.id}/reasons`),
  }));

const listed = (items: readonly Shown[]) => items.map(({ text }, i) => `${i + 1}. ${text}`);

const RULES = `You answer questions about the design of software systems. Work alone: read this file and no
other, look nothing up, and don't ask anybody. Weigh the facts of each case as an experienced
engineer would. Some items share a list of choices; judge each one for itself.`;

const FORMAT = `Write one JSON array with an object for each item, in the order of the items, and nothing else:

{
  "item": 1,
  "answer": 2,
  "reason": 3,
  "second": 1,
  "why": "what speaks for the second-best answer, in a sentence",
  "weighing": 2,
  "between": [2, 1],
  "giveAway": []
}

- answer: the number of your choice. Where two are asked for, both: [2, 4]. Where a number is asked
  for, that number itself in the unit the item names: 1200, not "1.2k"; for 3 million in "million
  rows", 3.
- reason: the number of the main reason. Only where reasons are listed; otherwise leave it out.
- second: the number of the second-best answer, and why it is not absurd. Where two are asked for, the
  question that would come third. Where a number is asked for, null, and your sum as the why.
- weighing: 1 if it was clear at once, 2 if it needed a look, 3 if you hesitated.
- between: the two choices you weighed against each other, or null if there was nothing to weigh.
- giveAway: any phrase that gave the answer away with nothing left to weigh, copied word for word
  from the text; a fact you had to weigh is not one. Mostly [].`;

/** The sheet's text. It names no item by its id, since an id can hold the answer. */
export function sheetText(placed: readonly Placed[], answersFile: string): string {
  const parts = placed.map(({ item, choices, reasons }, i) =>
    [
      `## Item ${i + 1}`,
      item.text,
      `**${item.question}**`,
      ...(item.unit === undefined ? [] : [`(a number, in ${item.unit})`]),
      ...(choices.length > 0 ? [listed(choices).join('\n')] : []),
      ...(reasons.length > 0 ? [`**The main reason:**\n${listed(reasons).join('\n')}`] : []),
    ].join('\n\n'),
  );
  return `${[
    `# ${placed.length} items`,
    RULES,
    `${FORMAT}\n\nSave it as ${answersFile}`,
    ...parts,
  ].join('\n\n')}\n`;
}
