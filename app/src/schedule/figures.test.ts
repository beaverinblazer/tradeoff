// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { calibration, reviewAccuracy, seenAgainstUnseen, testResults } from './figures.ts';
import { Learner, decision, deckWith, episode, manyDecisions } from './fixture.ts';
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

describe('the two tests', () => {
  const deck = deckWith({
    decisions: [decision(1), decision(2), decision(90, 3)],
    episodes: [episode('teach-1', 1, 1), episode('teach-2', 2, 2), episode('closing', 1, 90, 3)],
  });
  const inTest = (part: 'week-zero-test' | 'final-test') => (scenario: string, topic: number) =>
    card(scenario, { topic, part });
  const first = inTest('week-zero-test');
  const final = inTest('final-test');
  const none = { answers: 0, accuracy: undefined };

  it('are counted apart, the controls apart from what was taught, and practice not at all', () => {
    const one = new Learner(deck, START)
      .answers(first('a', 90), 'wrong')
      .answers(first('b', 1), 'partial')
      .answers(final('a', 90), 'partial')
      .answers(final('b', 1))
      .answers(card('b'), 'wrong');
    const last = {
      taught: { answers: 1, accuracy: 1 },
      controls: { answers: 1, accuracy: 0.5 },
    };
    expect(testResults(deck, one.history)).toEqual({
      final: last,
      both: {
        first: {
          taught: { answers: 1, accuracy: 0.5 },
          controls: { answers: 1, accuracy: 0 },
        },
        final: last,
      },
    });
  });

  it('are compared only on the questions answered in both', () => {
    const one = new Learner(deck, START)
      .answers(first('a', 1), 'wrong')
      .answers(first('gone', 1))
      .answers(final('a', 1))
      .answers(final('b', 2), 'wrong');
    const { both, final: whole } = testResults(deck, one.history);
    expect(both.first.taught).toEqual({ answers: 1, accuracy: 0 });
    expect(both.final.taught).toEqual({ answers: 1, accuracy: 1 });
    expect(whole.taught).toEqual({ answers: 2, accuracy: 0.5 });
  });

  it('leave out a first answer that came after an episode had taught its decision', () => {
    const one = new Learner(deck, START)
      .answers(first('a', 1))
      .does('teach-1')
      .answers(first('b', 1))
      .answers(first('c', 2))
      .answers(final('a', 1))
      .answers(final('b', 1))
      .answers(final('c', 2));
    expect(testResults(deck, one.history).both.first.taught.answers).toBe(2);
  });

  it('count a question answered on two devices once, with its first answer', () => {
    const one = new Learner(deck, START)
      .answers(first('a', 1), 'wrong')
      .answers(first('a', 1))
      .answers(final('a', 1), 'partial')
      .answers(final('a', 1), 'wrong');
    const { answers } = one.history;
    const { both } = testResults(deck, { ...one.history, answers: [...answers].reverse() });
    expect(both.first).toEqual({ taught: { answers: 1, accuracy: 0 }, controls: none });
    expect(both.final).toEqual({ taught: { answers: 1, accuracy: 0.5 }, controls: none });
  });
});
