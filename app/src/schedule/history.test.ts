// @vitest-environment node
import { KINDS } from '@tradeoff/content/schema';
import { expect, it } from 'vitest';
import type { Content } from './deck.ts';
import { deckOf } from './deck.ts';
import { Learner, manyDecisions } from './fixture.ts';
import {
  Answer,
  History,
  type Scoring,
  emptyHistory,
  inOrder,
  recordSession,
  sessionsOnce,
} from './history.ts';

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
    sessions: KINDS.sessions.array().parse([]),
    course: { units: [], tests: { weekZero: [], final: [] } },
  } satisfies Content;
  expect(deckOf(none).topics).toEqual([]);
});

const scoring: Scoring = { scores: [4, 3, 2, 4], chat: 'claude', prompt: '2.1', source: 'code' };

it('a session keeps its scores, the chat app, the prompt’s version and where they came from', () => {
  const history = recordSession(emptyHistory(), 7, [12], new Date(), scoring);
  expect(History.parse(JSON.parse(JSON.stringify(history)))).toEqual(history);
  expect(history.sessions[0]).toMatchObject({ session: 7, weak: [12], ...scoring });
});

it('a session has all that goes with its scores, or none of it', () => {
  const [whole] = recordSession(emptyHistory(), 7, [], new Date(), scoring).sessions;
  const isRead = (change: object) =>
    History.safeParse({ ...emptyHistory(), sessions: [{ ...whole, ...change }] }).success;
  expect(isRead({})).toBe(true);
  for (const wrong of [
    { chat: undefined },
    { source: undefined },
    { prompt: '2' },
    { chat: 'other' },
    { source: 'guess' },
    { scores: [] },
    { scores: [5] },
    { scores: [-1] },
    { scores: [1, 1, 1, 1, 1, 1] },
  ]) {
    expect(isRead(wrong), JSON.stringify(wrong)).toBe(false);
  }
});

it('of the answers only a Defend has scores, and then with all that goes with them', () => {
  const [answer] = learner().history.answers;
  const isRead = (change: object) => Answer.safeParse({ ...answer, ...change }).success;
  expect(isRead({ card: 'defend' })).toBe(true);
  expect(isRead({ card: 'defend', ...scoring, scores: [4, 3, 2] })).toBe(true);
  expect(isRead(scoring)).toBe(false);
  expect(isRead({ card: 'defend', scores: [4, 3, 2] })).toBe(false);
});

it('a code pasted twice, on two devices too, counts once: the first time', () => {
  const at = (hour: number, weak: number[], more: Partial<Scoring> = {}) =>
    recordSession(emptyHistory(), 7, weak, new Date(2026, 11, 22, hour), { ...scoring, ...more })
      .sessions;
  const first = at(9, [12, 19]);
  const other = at(11, [12, 19], { scores: [4, 3, 2, 3] });
  expect(sessionsOnce([...at(10, [19, 12]), ...other, ...first])).toEqual([...first, ...other]);
  // Two reports of the learner's own can be of two sessions.
  const own = [...at(9, [12], { source: 'self' }), ...at(10, [12], { source: 'self' })];
  expect(sessionsOnce(own)).toHaveLength(2);
});
