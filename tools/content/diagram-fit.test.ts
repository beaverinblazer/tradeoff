// Diagrams must fit a phone: the check lays out every step as the app does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentProblems } from './check.ts';
import { TODAY, filesWith } from './fixture.ts';

const FILE = 'diagrams/fixture-shop.json';

type Cell = readonly [column: number, row: number];
const box = (label: string, [column, row]: Cell, from = 1, until?: number) => ({
  id: label.toLowerCase().replaceAll(' ', '-'),
  label,
  kind: 'service',
  column,
  row,
  from,
  ...(until === undefined ? {} : { until }),
});
const arrow = (start: string, end: string) => ({
  id: `${start}-${end}`,
  start,
  end,
  kind: 'waits',
  from: 1,
});

/** The fixture course with its diagram replaced, and the episodes that draw on it left out. */
function problems(boxes: object[], arrows: object[] = []) {
  const diagram = { id: 'fixture-shop', title: 'FIXTURE: a diagram', boxes, arrows };
  const files = filesWith({ [FILE]: diagram }).filter(({ path }) => !path.startsWith('episodes/'));
  return contentProblems(files, TODAY).filter(({ file }) => file === FILE);
}

/** Three by three boxes whose labels are one long word each, so turning it does not help. */
const grid = (words: readonly string[], from = 1, until?: number) =>
  words.flatMap((word, x) => [0, 1, 2].map((y) => box(`${word} ${x}${y}`, [x, y], from, until)));
const LONG = ['Recommendations', 'Personalisation', 'Internationalisation'];

test('a diagram that would scroll sideways on a phone is refused: file, step and what to do', () => {
  assert.deepEqual(problems(grid(LONG)), [
    {
      file: FILE,
      at: 'step 1',
      reason:
        'is 94px too wide for a 360px phone, so it would scroll sideways. ' +
        'Side by side: "Recommendations 00" 127px, "Personalisation 10" 107px, ' +
        '"Internationalisation 20" 132px; arrows and gaps take 56px more. ' +
        'Shorten a long word named here, use fewer different "column" values, ' +
        'or draw fewer arrows',
    },
  ]);
});

test('the phone has 328px for a diagram: its 360 less the screen’s sides', () => {
  // The three columns and what lies between them take 328px, then 329.
  assert.deepEqual(problems(grid(['Notificationst', 'Notificationsi', 'Notification'])), []);
  const [one] = problems(grid(['Notifications', 'Notifications', 'Notificationtt']));
  assert.match(one?.reason ?? '', /^is 1px too wide/);
});

test('the box named for a column is the one with its longest word', () => {
  const mixed = grid(LONG).map((one) =>
    one.column === 0 ? { ...one, label: ['Tills', 'Recommendations', 'Menu'][one.row] ?? '' } : one,
  );
  const [one] = problems(mixed);
  assert.match(one?.reason ?? '', /Side by side: "Recommendations" \d+px, /);
});

test('a diagram that fits once turned on its side passes', () => {
  const row = Array.from({ length: 6 }, (_, i) => box(`Box ${i}`, [i, 0]));
  assert.deepEqual(problems(row), []);
});

test('three columns and three rows of short words pass', () => {
  assert.deepEqual(problems(grid(['One', 'Two', 'Six'])), []);
});

test('every step is checked, and steps with the same trouble are told once', () => {
  const late = problems(grid(LONG, 3, 4));
  assert.deepEqual(
    late.map(({ at }) => at),
    ['steps 3 to 4'],
  );
  const twice = problems([
    ...grid(LONG, 2, 2),
    ...grid(LONG, 4).map((one) => ({ ...one, id: `${one.id}-again` })),
  ]);
  assert.deepEqual(
    twice.map(({ at }) => at),
    ['step 2', 'step 4'],
  );
});

test('steps in a row with different trouble are told apart', () => {
  const [first, ...rest] = grid(LONG);
  assert.ok(first);
  const longer = { ...first, id: 'longer', label: `${first.label}s`.repeat(2), from: 2 };
  const found = problems([{ ...first, until: 1 }, ...rest, longer]);
  assert.deepEqual(
    found.map(({ at }) => at),
    ['step 1', 'step 2'],
  );
});

test('a diagram drawn on its side is told to change its rows', () => {
  const tall = grid(LONG).map((one) => ({ ...one, column: one.row, row: one.column }));
  const wide = [...tall, box('Extra', [3, 0])];
  const [one] = problems(wide);
  assert.match(one?.reason ?? '', /Side by side, drawn on its side: /);
  assert.match(one?.reason ?? '', /fewer different "row" values/);
});

test('an arrow that goes round the outside is named', () => {
  // One column: the only way past the middle box is left or right of it.
  const word = 'Internationalisation'.repeat(3);
  const column = [box(word, [0, 0]), box('Middle', [0, 1]), box('End', [0, 2])];
  const [one] = problems(column, [arrow(word.toLowerCase(), 'end')]);
  assert.match(one?.reason ?? '', /Going round the outside: "internationalisation\w+-end"/);
});

test('140 episodes’ worth of diagrams are checked in seconds', () => {
  // About 20 diagrams that grow by a box at each of 7 steps, each box joined to two before it.
  const diagrams = Object.fromEntries(
    Array.from({ length: 20 }, (_, n) => {
      const id = `grown-${n}`;
      const boxes = Array.from({ length: 8 }, (_, i) =>
        box(`Box ${i}`, [i % 3, Math.floor(i / 3)], Math.max(1, i)),
      );
      const arrows = boxes.slice(1).flatMap((to, i) =>
        [...new Set([i, Math.floor(i / 2)])].map((start) => ({
          ...arrow(`box-${start}`, to.id),
          from: to.from,
        })),
      );
      return [`diagrams/${id}.json`, { id, title: 'FIXTURE: it grows', boxes, arrows }];
    }),
  );
  const started = performance.now();
  contentProblems(filesWith(diagrams), TODAY);
  const took = performance.now() - started;
  console.log(`140 steps laid out in ${Math.round(took)}ms`);
  assert.ok(took < 10_000, `${took}ms`);
});
