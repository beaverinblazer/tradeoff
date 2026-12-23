// What the rules for writing want counted.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Changes, FixturePath } from '../content/fixture.ts';
import { countsText } from './counts.ts';
import { cardsOf, itemAt, itemsWith } from './fixture.ts';

const NOTE = 'scenarios/fixture-note.json';
const counts = (...items: ReturnType<typeof itemAt>[]) => countsText(items);
const line = (text: string, start: string) =>
  text.split('\n').find((one) => one.trim().startsWith(start)) ?? '';
const longest = (path: FixturePath, changes: Changes) =>
  line(counts(itemAt(path, changes)), 'The right choice is the longest');

test('the right choice counts as the longest only if no other is as long', () => {
  // The right one of the note is "The second", of the fork the reason "The first".
  assert.match(longest(NOTE, {}), /in 1 of 1 \(100%\)/);
  assert.match(longest(NOTE, { 'choices[0].text': 'As long...' }), /in 0 of 1 \(0%\)/);
  assert.match(longest('scenarios/fixture-fork.json', {}), /in 0 of 1/);
  assert.match(
    longest('scenarios/fixture-fork.json', { 'reasons[0].text': 'The very first' }),
    /in 1 of 1/,
  );
});

test('messy, shift and ask cards have no list whose lengths count', () => {
  for (const kind of ['messy', 'shift', 'ask'] as const) {
    assert.match(longest(`scenarios/fixture-${kind}.json`, {}), /in 0 of 0;/);
  }
});

test('the right choices are counted by their place in the app, options by their letter', () => {
  const items = itemsWith(cardsOf(NOTE, 'more', 40)).filter(({ id }) => id.startsWith('more-'));
  const places = [...line(countsText(items), 'Where it stands').matchAll(/place \d (\d+)/g)];
  assert.equal(places.length, 2);
  assert.equal(
    places.reduce((sum, [, count]) => sum + Number(count), 0),
    40,
  );
  const fork = itemAt('scenarios/fixture-fork.json');
  const messy = itemAt('scenarios/fixture-messy.json');
  assert.match(line(counts(fork, messy), 'The right option'), /: A 2$/);
});

test('the directions of the shifts are counted', () => {
  const shift = (answer: string) =>
    itemAt('scenarios/fixture-shift.json', { 'key.answer': answer, 'key.runs': [] });
  const text = counts(shift('more'), shift('much-less'), shift('more'));
  assert.match(text, /Shifts: more 2, much-less 1; much-less is 1 of 3 \(33%\)/);
});

test('each decision lists its cards and their domains, both of a compare card', () => {
  const text = counts(
    itemAt('scenarios/fixture-compare.json'),
    itemAt('scenarios/fixture-price.json'),
    itemAt(NOTE),
  );
  assert.match(text, /decision 13: compare 1, price 1;.*\n +2 domains: payments 2, logistics$/m);
  assert.match(text, /note fixture-topic: note 1;.*\n +1 domains: logistics$/m);
});
