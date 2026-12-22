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
    .answers(card('a', { topic: 1 }))
    .answers(card('b', { topic: 2 }), 'partial')
    .answers(card('c', { topic: 3 }), 'wrong')
    .answers(card('d', { topic: 4, card: 'messy' }))
    .answers(card('e', { topic: 5, part: 'new' }), 'wrong')
    .answers(card('f', { topic: 6, part: 'messy', card: 'messy' }), 'wrong')
    .answers(card('g', { topic: 7, card: 'defend' }), 'wrong')
    .answers(card('h', { topic: 8, part: 'final-test' }), 'wrong');
  expect(reviewAccuracy(one.history)).toEqual({ answers: 4, accuracy: 0.625 });
});

it('only the first answer of a topic on a day is a review: a retry is not', () => {
  const one = learner()
    .answers(card('test', { part: 'final-test' }))
    .answers(card('a'), 'wrong')
    .answers(card('b'))
    .answers(card('m', { topic: 2, part: 'messy', card: 'messy' }), 'wrong')
    .answers(card('n', { topic: 2 }));
  expect(reviewAccuracy(one.history)).toEqual({ answers: 1, accuracy: 0 });
  expect(reviewAccuracy(one.on(NEXT).answers(card('c')).history).answers).toBe(2);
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

it('the memorisation check compares the seen reviews of a period with the unseen ones up to it', () => {
  const one = learner();
  one.answers(card('a', { part: 'new' })).answers(card('x', { topic: 2, part: 'new' }));
  one
    .on('2027-01-01')
    .answers(card('b'), 'wrong')
    .answers(card('b', { card: 'defend' }));
  one
    .on('2027-01-02')
    .answers(card('c'))
    .answers(card('y', { topic: 3 }), 'wrong');
  one.on('2027-01-10').answers(card('a'), 'wrong');
  // The week: 1 repeats, 2 repeats but never had an unseen review, 3 had no repeat.
  one
    .on('2027-02-01')
    .answers(card('a'))
    .answers(card('x', { topic: 2 }), 'wrong');
  one.on('2027-02-03').answers(card('b'));
  // After the week.
  one.on('2027-02-20').answers(card('d'), 'wrong').on('2027-02-21').answers(card('c'), 'wrong');
  expect(seenAgainstUnseen(one.history, { from: '2027-02-01', to: '2027-02-07' })).toEqual({
    seen: { answers: 2, accuracy: 1 },
    unseen: { answers: 2, accuracy: 0.5 },
  });
});

it('a retry is on neither side of the memorisation check, but its scenario has been seen', () => {
  const one = learner().answers(card('a')).answers(card('b'), 'wrong');
  one.on(NEXT).answers(card('b'));
  expect(seenAgainstUnseen(one.history)).toEqual({
    seen: { answers: 1, accuracy: 1 },
    unseen: { answers: 1, accuracy: 1 },
  });
});

it('what counts as seen does not depend on which log came first', () => {
  const { history } = learner().answers(card('a')).on(NEXT).answers(card('a'), 'wrong');
  const reversed = { ...history, answers: [...history.answers].reverse() };
  expect(seenAgainstUnseen(reversed)).toEqual(seenAgainstUnseen(history));
  expect(seenAgainstUnseen(reversed).seen.accuracy).toBe(0);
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

it('calibration leaves a Defend out: its confidence was tapped for the card before it', () => {
  const one = learner()
    .answers(card('a'), 'right', 'high')
    .answers(card('a', { card: 'defend' }), 'wrong', 'high');
  expect(calibration(one.history).high).toEqual({ answers: 1, accuracy: 1 });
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
