// The direct reader: what is on its sheets, how its verdicts are read, and what the writer is told.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PER_READER,
  type Reading,
  askedOf,
  readVerdicts,
  readerSheets,
  readerText,
  readingPrint,
  readingsOf,
  readingsText,
} from './direct.ts';
import { cardsOf, itemAt, itemsWith } from './fixture.ts';

const FORK = 'scenarios/fixture-fork.json';
const NOTE = 'scenarios/fixture-note.json';
const textOf = (...items: Parameters<typeof readerSheets>[0]) =>
  readerSheets(items, 1, 'x').map((sheet) => readerText(sheet, '/a/place.json'));

test('a reader sees the card and its right answer, and no id and nothing else of the key', () => {
  const [text = ''] = textOf(itemAt(FORK, { 'key.why': 'THE KEY', 'key.cost': 'THE KEY' }));
  for (const shown of [
    'a shop has ten orders a day',
    '- Way A  ← right\n- Way B\n- Way C',
    '/a/place.json',
  ]) {
    assert.ok(text.includes(shown), shown);
  }
  for (const hidden of ['fixture-fork', 'THE KEY']) assert.ok(!text.includes(hidden), hidden);
});

test('only the kinds of card it was measured on have a question', () => {
  const kinds = itemsWith()
    .filter(askedOf)
    .map(({ about }) => about.split(',')[0]);
  assert.deepEqual(new Set(kinds), new Set(['fork', 'messy', 'price', 'compare', 'note']));
});

test('the fork of an episode is asked about like the fork of a card', () => {
  const story = itemAt('episodes/fixture-story.json');
  assert.match(textOf(story)[0] ?? '', /which of the options fits it best/);
});

test('forks and notes are asked about on sheets of their own', () => {
  const texts = textOf(itemAt(FORK), itemAt(NOTE));
  assert.equal(texts.length, 2);
  assert.match(texts[0] ?? '', /which of the options fits it best/);
  assert.match(texts[1] ?? '', /only has to match the words/);
});

test('a sheet has at most thirty cards, and each reader gets them in another order', () => {
  const items = itemsWith(cardsOf(FORK, 'more', 40)).filter((item) => askedOf(item) === 'option');
  const sheets = readerSheets(items, 2, 'x');
  assert.ok(sheets.every((sheet) => sheet.items.length <= PER_READER));
  const [one, two] = sheets.map((sheet) => sheet.items.map(({ id }) => id));
  assert.notDeepEqual(one, two);
  assert.deepEqual(one?.sort(), two?.sort());
  assert.equal(new Set(sheets.flatMap((sheet) => sheet.items)).size, items.length);
});

const sheet = { name: 'cards-1-reader-1', items: ['shop', 'bank'] };
const read = (answers: unknown) =>
  readVerdicts({ shown: { shop: 's', bank: 'b' } }, sheet, JSON.stringify(answers));
const sound = { card: 2, verdict: 0, quote: '' };

test('a verdict is read back as the card its number stood for', () => {
  const { readings, problems } = read([{ card: 1, verdict: 2, quote: 'ten orders' }, sound]);
  assert.deepEqual(problems, []);
  assert.deepEqual(readings, [
    { id: 'shop', print: 's', verdict: 2, quote: 'ten orders' },
    { id: 'bank', print: 'b', verdict: 0, quote: '' },
  ]);
});

test('a verdict that is missing, or flags without a quote, is named and not counted', () => {
  assert.match(read([sound]).problems.join(), /no verdict that can be read for 1/);
  assert.match(read([{ card: 1, verdict: 1 }, sound]).problems.join(), /flagged without a quote/);
  assert.match(read([sound, sound]).problems.join(), /card 2 is judged twice/);
  assert.match(read([{ ...sound, card: 3 }]).problems.join(), /card 3 is not there/);
  assert.match(read([{ ...sound, verdict: 5 }]).problems.join(), /0\.verdict/);
  assert.match(readVerdicts({ shown: {} }, sheet, 'done').problems.join(), /not valid JSON/);
});

const fork = itemAt(FORK);
const reading = (verdict: 0 | 1 | 2, quote = 'ten orders a day'): Reading => ({
  id: fork.id,
  print: readingPrint(fork),
  verdict,
  quote: verdict === 0 ? '' : quote,
});

test('what one reader flags is given to two more, and then it counts if most of them flag it', () => {
  const report = (...readings: Reading[]) => readingsText([fork], readings);
  assert.match(report(reading(2)), /--readers 2 fixture-fork\n/);
  assert.match(report(reading(2), reading(0)), /^FLAGGED, AND NOT READ BY THREE YET/);
  assert.match(report(reading(2), reading(1), reading(0)), /^FLAGGED BY MOST/);
  assert.match(report(reading(1), reading(0), reading(0)), /^FLAGGED BY FEW/);
  assert.equal(report(reading(0)), '1 of 1 items were flagged by nobody.');
});

test('a quote that isn’t in the text is marked', () => {
  assert.match(readingsText([fork], [reading(1, 'nine orders')]), /not in the text word for word/);
  assert.doesNotMatch(readingsText([fork], [reading(1)]), /word for word/);
});

test('the choices of a card stand in one order for every reader', () => {
  const turned = { ...fork, choices: [...fork.choices].reverse() };
  assert.equal(readingPrint(turned), readingPrint(fork));
});

test('a reading from before the card changed doesn’t count, and the card is named', () => {
  const after = itemAt(FORK, { text: 'FIXTURE: ten orders a day, two people, no server.' });
  const report = readingsText([after], [reading(2)]);
  assert.match(report, /changed since they were read: fixture-fork/);
  assert.match(report, /0 of 0 items/);
  const other = itemAt(FORK, {
    'key.answer': 'B',
    'key.accepted[0].answer': 'A',
    'key.runs': ['B', 'B', 'B'],
  });
  assert.notEqual(readingPrint(fork), readingPrint(other), 'the right answer is on the sheet');
});

test('the numbers file names the cards of each sheet in its order', () => {
  const sheets = readerSheets([fork, itemAt(NOTE)], 1, 'x');
  assert.deepEqual(readingsOf(sheets).sheets, [
    { name: 'cards-1-reader-1', items: ['fixture-fork'] },
    { name: 'cards-2-reader-1', items: ['fixture-note'] },
  ]);
});
