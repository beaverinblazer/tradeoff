// @vitest-environment node
import { expect, it } from 'vitest';
import { calibration, reviewAccuracy, seenAgainstUnseen, testAccuracy } from './figures.ts';
import { Learner, decision, deckWith, manyDecisions } from './fixture.ts';
import type { PlannedCard } from './plan.ts';

const START = '2026-12-22';
const NEXT = '2026-12-23';

const card = (scenario: string, more: Partial<PlannedCard> = {}): PlannedCard => ({
  topic: 1,
  scenario,
  card: 'fork',
  part: 'review',
  ...more,
});

const learner = () => new Learner(manyDecisions(2), START);

it('review accuracy counts reviews only, and partial credit as half', () => {
  const one = learner()
    .answers(card('a'))
    .answers(card('b'), 'partial')
    .answers(card('c'), 'wrong')
    .answers(card('d'))
    .answers(card('e', { part: 'new' }), 'wrong')
    .answers(card('f', { part: 'messy', card: 'messy' }), 'wrong')
    .answers(card('a', { card: 'defend' }), 'wrong')
    .answers(card('g', { part: 'final-test' }), 'wrong');
  expect(reviewAccuracy(one.history)).toEqual({ answers: 4, accuracy: 0.625 });
});

it('review accuracy can be asked for a period, both its days included, and for some topics', () => {
  const one = learner().answers(card('a'), 'wrong').on(NEXT).answers(card('b'));
  one.on('2026-12-24').answers(card('c', { topic: 2 }), 'wrong');
  const { history } = one;
  expect(reviewAccuracy(history, { from: NEXT })).toEqual({ answers: 2, accuracy: 0.5 });
  expect(reviewAccuracy(history, { to: NEXT })).toEqual({ answers: 2, accuracy: 0.5 });
  expect(reviewAccuracy(history, { from: NEXT, to: NEXT })).toEqual({ answers: 1, accuracy: 1 });
  expect(reviewAccuracy(history, {}, new Set([2]))).toEqual({ answers: 1, accuracy: 0 });
});

it('accuracy with no answers is unknown, not 0', () => {
  expect(reviewAccuracy(learner().history)).toEqual({ answers: 0, accuracy: undefined });
});

it('the memorisation check compares seen and unseen scenarios of the same topics', () => {
  const one = learner()
    .answers(card('a', { part: 'new' }), 'wrong')
    .answers(card('only-unseen', { topic: 2 }), 'wrong')
    .on(NEXT)
    .answers(card('a'))
    .answers(card('b'), 'wrong')
    .answers(card('b', { card: 'defend' }), 'wrong')
    .answers(card('b'));
  expect(seenAgainstUnseen(one.history)).toEqual({
    seen: { answers: 2, accuracy: 1 },
    unseen: { answers: 1, accuracy: 0 },
  });
});

it('the memorisation check leaves out a topic that had only one of the two in the period', () => {
  const one = learner()
    .answers(card('a'))
    .answers(card('x', { topic: 2 }));
  one
    .on(NEXT)
    .answers(card('a'))
    .answers(card('b'))
    .answers(card('x', { topic: 2 }), 'wrong');
  expect(seenAgainstUnseen(one.history, { from: NEXT }).seen).toEqual({ answers: 1, accuracy: 1 });
});

it('a scenario seen before the period counts as seen in it', () => {
  const one = learner().answers(card('a')).on(NEXT).answers(card('a')).answers(card('b'));
  expect(seenAgainstUnseen(one.history, { from: NEXT })).toEqual({
    seen: { answers: 1, accuracy: 1 },
    unseen: { answers: 1, accuracy: 1 },
  });
});

it('calibration gives the accuracy of each confidence, the tests left out', () => {
  const one = learner()
    .answers(card('a'), 'right', 'high')
    .answers(card('b'), 'wrong', 'high')
    .answers(card('c', { part: 'new' }), 'wrong', 'low')
    .answers(card('d', { part: 'week-zero-test' }), 'wrong', 'high');
  one.on(NEXT).answers(card('e'), 'right', 'low');
  expect(calibration(one.history)).toEqual({
    low: { answers: 2, accuracy: 0.5 },
    medium: { answers: 0, accuracy: undefined },
    high: { answers: 2, accuracy: 0.5 },
  });
  expect(calibration(one.history, { from: NEXT }).high.answers).toBe(0);
});

it('the two tests are counted apart, the controls apart from what was taught', () => {
  const deck = deckWith({ decisions: [decision(1), decision(90, 3)] });
  const one = new Learner(deck, START)
    .answers(card('a', { topic: 90, part: 'week-zero-test' }), 'wrong')
    .answers(card('b', { part: 'week-zero-test' }), 'partial')
    .answers(card('c', { topic: 90, part: 'final-test' }), 'partial')
    .answers(card('d', { part: 'final-test' }))
    .answers(card('e', { part: 'review' }), 'wrong');
  expect(testAccuracy(deck, one.history)).toEqual({
    weekZero: {
      controls: { answers: 1, accuracy: 0 },
      taught: { answers: 1, accuracy: 0.5 },
    },
    final: { controls: { answers: 1, accuracy: 0.5 }, taught: { answers: 1, accuracy: 1 } },
  });
});
