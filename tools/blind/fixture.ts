// FIXTURE: the made-up course of the content check's tests, as items for the blind runs.
import assert from 'node:assert/strict';
import { readContent } from '../content/content.ts';
import { type Changes, type FixturePath, filesWith, itemWith } from '../content/fixture.ts';
import type { Batch, Said, Sheet } from './batch.ts';
import { type BlindItem, blindItems, withRuns } from './items.ts';

export function itemsWith(others: Record<string, unknown> = {}): BlindItem[] {
  const content = readContent(filesWith(others).map(withRuns));
  assert.ok(!('problems' in content), JSON.stringify(content));
  return blindItems(content);
}

/** One item of the fixture, with changes to its file. */
export function itemAt(path: FixturePath, changes: Changes = {}): BlindItem {
  const id = path.replace(/^.*\/|\.json$/g, '');
  const item = itemsWith({ [path]: itemWith(path, changes) }).find((one) => one.id === id);
  assert.ok(item);
  return item;
}

/** Cards about one note or one decision, as many as asked for. */
export const cardsOf = (path: FixturePath, name: string, count: number, changes: Changes = {}) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, i) => {
      const id = `${name}-${i + 1}`;
      return [`scenarios/${id}.json`, itemWith(path, { ...changes, id })];
    }),
  );

/** A sheet with one item on it that has three choices and two reasons. */
export const oneItem = (changes: Partial<Sheet['items'][number]> = {}): Sheet => ({
  sheet: 1,
  run: 2,
  items: [
    { id: 'shop', choices: ['C', 'A', 'B'], reasons: ['second', 'first'], picks: 1, ...changes },
  ],
});

export const said = (run: 1 | 2 | 3, changes: Partial<Said> = {}): Said => ({
  run,
  id: 'fixture-fork',
  picks: ['A'],
  number: undefined,
  reason: 'first',
  second: 'B',
  why: '',
  weighing: 1,
  between: [],
  giveAway: [],
  ...changes,
});

/** All three runs saying the same. */
export const allSaid = (changes: Partial<Said>): Said[] => [
  said(1, changes),
  said(2, changes),
  said(3, changes),
];

export const batchOf = (shown: Batch['shown']): Batch => ({ shown, sheets: [] });
