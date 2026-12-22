// @vitest-environment node
import { expect, it } from 'vitest';
import { Learner, decision, deckWith, episode, scenario } from '../schedule/fixture.ts';
import { secondsFor, testNow } from './tests.ts';

const TAUGHT = [1, 2, 3, 4, 5];
const CONTROLS = [90, 91, 92, 93, 94];
const ids = [...TAUGHT, ...CONTROLS].map((number) => `on-${number}`);
const courseWith = (weekZero: string[], final = weekZero) =>
  deckWith({
    decisions: [...TAUGHT.map((n) => decision(n)), ...CONTROLS.map((n) => decision(n, 3))],
    scenarios: [...TAUGHT, ...CONTROLS].map((n) => scenario(`on-${n}`, n)),
    episodes: [episode('only', 1), episode('closing', 1, 90, 3)],
    course: {
      units: [
        { number: 1, title: 'FIXTURE: first', kind: 'normal' },
        { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
      ],
      tests: { weekZero, final },
    },
  });
const deck = courseWith(ids);
const START = '2026-12-22';
const now = (which: 'first' | 'final', { deck: own, history, day }: Learner) =>
  testNow(which, own, history, day, {});

it('both tests ask in the same order, which is not the list’s, so a list with the controls last tells nothing', () => {
  const first = now('first', new Learner(deck, START)).left;
  const final = now('final', new Learner(deck, START).does('only')).left;
  expect([...first].sort()).toEqual([...ids].sort());
  expect(first).toEqual(final);
  expect(now('first', new Learner(courseWith([...ids].reverse()), START)).left).toEqual(first);
  const isControl = first.map((id) => Number(id.slice(3)) >= 90);
  expect(new Set(isControl.slice(0, 5)).size).toBe(2);
  expect(new Set(isControl.slice(5)).size).toBe(2);
});

it('the final test is not open before every earlier episode is done', () => {
  expect(now('final', new Learner(deck, START)).left).toEqual([]);
});

it('what was answered is counted, and the rest goes on in the same order', () => {
  const one = new Learner(deck, START).does('only');
  const [first = '', ...rest] = now('final', one).left;
  one.answers({ topic: 1, scenario: first, card: 'fork', part: 'final-test' });
  expect(now('final', one)).toEqual({ answered: 1, left: rest });
});

it('ten questions take about ten minutes', () => {
  expect(secondsFor(10)).toBe(600);
});
