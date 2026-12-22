// What goes on a sheet, and what must not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filesWith, itemWith } from '../content/fixture.ts';
import { readContent } from '../content/content.ts';
import { cardsOf, itemAt, itemsWith } from './fixture.ts';
import { withRuns } from './items.ts';
import { PER_SHEET, RUNS, deal, fingerprint, placedFor, sheetText } from './sheets.ts';

const NOTE = 'scenarios/fixture-note.json';
const FORK = 'scenarios/fixture-fork.json';
const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id);

test('every card and every exercise can be put on a sheet', () => {
  const files = filesWith().filter(({ path }) => /^(scenarios|episodes)\//.test(path));
  assert.equal(itemsWith().length, files.length);
});

test('a card can be put on a sheet before its key has runs', () => {
  const [ask, fork, story] = [
    'scenarios/fixture-ask.json',
    FORK,
    'episodes/fixture-story.json',
  ] as const;
  const files = filesWith({
    [ask]: itemWith(ask, { 'key.runs': [] }),
    [fork]: itemWith(fork, { 'key.runs': undefined }),
    [story]: itemWith(story, { 'exercise.key.runs': [] }),
  });
  assert.ok('problems' in readContent(files));
  assert.ok(!('problems' in readContent(files.map(withRuns))));
});

test('runs that are there are left as they are', () => {
  const file = { path: FORK, text: JSON.stringify(itemWith(FORK, { 'key.runs': ['A'] })) };
  assert.equal(withRuns(file), file);
});

test('no two cards of one note are on a sheet, even if there are few items', () => {
  const sheets = deal(itemsWith(cardsOf(NOTE, 'other', 6)));
  assert.equal(sheets.length, 7);
  for (const sheet of sheets) {
    assert.ok(sheet.filter(({ subject }) => subject === 'note fixture-topic').length <= 1);
  }
});

test('a sheet has at most twenty items, and the cards of a decision are spread evenly', () => {
  const items = itemsWith({
    ...cardsOf(FORK, 'one', 30),
    ...cardsOf(FORK, 'two', 25, { decision: 14 }),
  });
  const sheets = deal(items);
  assert.equal(sheets.length, Math.ceil(items.length / PER_SHEET));
  assert.deepEqual(new Set(ids(sheets.flat())), new Set(ids(items)));
  for (const sheet of sheets) assert.ok(sheet.length <= PER_SHEET);
  const counts = sheets.map((sheet) => sheet.filter(({ id }) => id.startsWith('one-')).length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, counts.join());
});

test('each run gets the items, choices and reasons in another order, the same each time', () => {
  const items = itemsWith(cardsOf(FORK, 'more', 12));
  /** What the runs see, each part by itself, the items always in the same order. */
  const seen = (part: 'choices' | 'reasons') =>
    RUNS.map((run) =>
      placedFor(items, `run ${run}`)
        .sort((a, b) => a.item.id.localeCompare(b.item.id))
        .map((placed) => ids(placed[part]).join())
        .join('/'),
    );
  const orders = RUNS.map((run) =>
    placedFor(items, `run ${run}`)
      .map(({ item }) => item.id)
      .join(),
  );
  for (const each of [orders, seen('choices'), seen('reasons')]) {
    assert.equal(new Set(each).size, RUNS.length);
  }
  assert.deepEqual(placedFor(items, 'run 1'), placedFor(items, 'run 1'));
});

test('the scale of a shift keeps its order', () => {
  for (const run of RUNS) {
    const [placed] = placedFor([itemAt('scenarios/fixture-shift.json')], `run ${run}`);
    assert.deepEqual(ids(placed?.choices ?? []), [
      'much-less',
      'less',
      'same',
      'more',
      'much-more',
    ]);
  }
});

test('a sheet holds what the learner sees, and no id and nothing of the key', () => {
  const fork = itemAt(FORK, {
    'reasons[0].id': 'the-id-of-a-reason',
    'key.reason': 'the-id-of-a-reason',
    'key.why': 'THE KEY',
    'key.cost': 'THE KEY',
    'key.whatFlips': 'THE KEY',
  });
  const text = sheetText(placedFor([fork], 'run 1'), '/a/place.json');
  for (const shown of [
    'a shop has ten orders a day',
    'which way for 13?',
    'Way A',
    'Way B',
    'Way C',
    'The first',
    'The second',
    '/a/place.json',
  ]) {
    assert.ok(text.includes(shown), shown);
  }
  for (const hidden of ['fixture-fork', 'the-id-of-a-reason', 'THE KEY', 'Madeup']) {
    assert.ok(!text.includes(hidden), hidden);
  }
});

test('a shift shows its new fact, and an estimate the unit it is asked in', () => {
  const sheet = (path: Parameters<typeof itemAt>[0]) =>
    sheetText(placedFor([itemAt(path)], 'run 1'), 'x');
  assert.match(sheet('scenarios/fixture-shift.json'), /New fact: FIXTURE: orders grow tenfold/);
  assert.match(sheet('episodes/fixture-closing.json'), /\(a number, in requests per second\)/);
});

test('an exercise on a drawing has the drawing in words, and a weak point is one of its parts', () => {
  const flaw = itemAt('episodes/fixture-flaw.json');
  assert.match(flaw.text, /box: App \(client\)\n- box: Server \(service\)\n- arrow: App to Server/);
  assert.ok(!flaw.text.includes('Cache'), 'the cache comes at a later step');
  assert.deepEqual(ids(flaw.choices), ['app', 'server', 'order']);
});

test('an item counts as changed when a run would see something else, not when its key changes', () => {
  const before = fingerprint(itemAt(FORK));
  assert.equal(fingerprint(itemAt(FORK, { 'key.why': 'Another' })), before);
  assert.notEqual(fingerprint(itemAt(FORK, { 'reasons[1].text': 'Another' })), before);
});
