// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { finalTestLeft, isFinalTestOver, mayReadAnswers } from './final-test.ts';
import { Learner, deckWith, decision, episode, scenario } from './fixture.ts';

const START = '2026-12-22';
const content = {
  scenarios: [scenario('test-1', 1), scenario('test-2', 1)],
  episodes: [episode('first', 1), episode('closing', 1, undefined, 3)],
};
const deck = deckWith({
  ...content,
  course: { units: deckUnits(), tests: { weekZero: [], final: ['test-1', 'test-2'] } },
});

function deckUnits() {
  return [
    { number: 1, title: 'FIXTURE: first', kind: 'normal' as const },
    { number: 3, title: 'FIXTURE: closing', kind: 'closing' as const },
  ];
}

const answersTest = (one: Learner, id: string, part: 'final-test' | 'week-zero-test') =>
  one.answers({ topic: 1, scenario: id, card: 'fork', part });
const isOver = ({ deck: own, history }: Learner) => isFinalTestOver(own, history, START);

it('the final test is over only once every scenario of it is answered', () => {
  const one = answersTest(new Learner(deck, START).does('first'), 'test-1', 'final-test');
  expect(finalTestLeft(deck, one.history)).toEqual(['test-2']);
  expect(isOver(one)).toBe(false);
  expect(isOver(answersTest(one, 'test-2', 'final-test'))).toBe(true);
});

it('the same scenarios answered in the week-0 test do not count for the final one', () => {
  const one = new Learner(deck, START);
  for (const id of ['test-1', 'test-2']) answersTest(one, id, 'week-zero-test');
  expect(isOver(one)).toBe(false);
});

it('the final test is over once the closing unit has begun', () => {
  expect(isOver(new Learner(deck, START).does('closing'))).toBe(true);
});

it('a closing episode on a clock that was far ahead does not end the final test before its day', () => {
  const { history } = new Learner(deck, '2027-06-01').does('closing');
  expect(isFinalTestOver(deck, history, START)).toBe(false);
  expect(isFinalTestOver(deck, history, '2027-06-01')).toBe(true);
});

it('a course with no final test does not count as tested from its first day', () => {
  const none = deckWith(content);
  expect(isOver(new Learner(none, START).does('first'))).toBe(false);
});

describe('the answers may be read', () => {
  const asked = [scenario('on-1', 1), scenario('on-2', 2)];
  const course = deckWith({
    decisions: [decision(1), decision(2, 3)],
    scenarios: asked,
    episodes: [
      episode('teaches', 1, 1),
      episode('story', 2),
      episode('last-1', 1, 2, 3),
      episode('last-2', 2, undefined, 3),
    ],
    course: { units: deckUnits(), tests: { weekZero: ['on-1', 'on-2'], final: ['on-1', 'on-2'] } },
  });
  const mayRead = (...done: string[]) =>
    mayReadAnswers(course, new Learner(course, START).does(...done).history, START);

  it('only after every episode of the closing unit', () => {
    expect(mayRead('teaches', 'story')).toBe(false);
    expect(mayRead('teaches', 'story', 'last-1')).toBe(false);
    expect(mayRead('teaches', 'story', 'last-2')).toBe(false);
    expect(mayRead('teaches', 'story', 'last-1', 'last-2')).toBe(true);
  });

  it('not with a closing unit from elsewhere, without the episodes that teach what is asked', () => {
    expect(mayRead('last-1', 'last-2')).toBe(false);
  });

  it('not before the day that a clock far ahead gave them', () => {
    const { history } = new Learner(course, '2027-06-01').does('teaches', 'last-1', 'last-2');
    expect(mayReadAnswers(course, history, START)).toBe(false);
    expect(mayReadAnswers(course, history, '2027-06-01')).toBe(true);
  });
});
