// @vitest-environment node
import { KINDS } from '@tradeoff/content/schema';
import { expect, it } from 'vitest';
import type { Content } from './deck.ts';
import { deckOf } from './deck.ts';
import { Learner, manyDecisions } from './fixture.ts';
import { Answer, History, emptyHistory, inOrder } from './history.ts';

const START = '2026-12-22';

/** Decision 1 taught, answered and found weak: one entry in each part of the log. */
const learner = () => {
  const one = new Learner(manyDecisions(1), START).does('teach-1');
  return one.answers(one.plan.fresh[0], 'partial', 'low').endsSession(1);
};

it('a history comes back whole after it is saved as JSON', () => {
  const { history } = learner();
  expect(History.parse(JSON.parse(JSON.stringify(history)))).toEqual(history);
  expect(History.parse(emptyHistory())).toEqual(emptyHistory());
});

it('recording leaves the history it was given as it was', () => {
  const one = learner();
  const before = one.history;
  const copy = structuredClone(before);
  one.answers(one.plan.fresh[0]).does('later').endsSession(1);
  expect(before).toEqual(copy);
  expect(one.history).not.toEqual(copy);
});

it('the log is read in the order things happened, the same from whichever end it is joined', () => {
  const early = { name: 'z', at: '2026-12-22T09:00:00.000Z' };
  const late = { name: 'b', at: '2026-12-22T10:00:00.000Z' };
  const alsoLate = { name: 'a', at: late.at };
  expect(inOrder([late, alsoLate, early])).toEqual([early, alsoLate, late]);
  expect(inOrder([alsoLate, early, late])).toEqual([early, alsoLate, late]);
});

it('a history with something wrong in it is refused', () => {
  const [answer] = learner().history.answers;
  expect(Answer.safeParse(answer).success).toBe(true);
  for (const wrong of [
    { at: '2026-12-22T09:00:00Z' },
    { at: '2026-12-22T09:00:00.000+02:00' },
    { day: '2026-02-30' },
    { topic: 0 },
    { topic: 'Not An Id' },
    { scenario: '' },
    { card: 'quiz' },
    { part: 'evening' },
    { result: 'good' },
    { confidence: 'sure' },
    { extra: 1 },
  ]) {
    expect(Answer.safeParse({ ...answer, ...wrong }).success, JSON.stringify(wrong)).toBe(false);
  }
  expect(History.safeParse({ ...emptyHistory(), extra: 1 }).success).toBe(false);
});

it('the scheduler reads the items of the content schemas as they are', () => {
  const none = {
    decisions: KINDS.decisions.array().parse([]),
    notes: KINDS.notes.array().parse([]),
    scenarios: KINDS.scenarios.array().parse([]),
    episodes: KINDS.episodes.array().parse([]),
    course: { units: [], tests: { weekZero: [], final: [] } },
  } satisfies Content;
  expect(deckOf(none).topics).toEqual([]);
});
