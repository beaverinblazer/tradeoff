// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { firstTestOf } from './first-test.ts';
import { Learner, decision, deckWith, episode, scenario } from './fixture.ts';

const START = '2026-12-22';
const TEST = ['on-1', 'on-90', 'on-2'];
const deck = deckWith({
  decisions: [decision(1), decision(2), decision(90, 3)],
  scenarios: [scenario('on-1', 1), scenario('on-2', 2), scenario('on-90', 90)],
  episodes: [
    episode('story', 1),
    episode('teach-1', 2, 1),
    episode('teach-2', 3, 2),
    episode('closing', 1, 90, 3),
  ],
  course: {
    units: [
      { number: 1, title: 'FIXTURE: first', kind: 'normal' },
      { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
    ],
    tests: { weekZero: TEST, final: TEST },
  },
});
const learner = () => new Learner(deck, START);
const answers = (one: Learner, ...ids: string[]) => {
  for (const id of ids) {
    const topic = Number(id.slice(3));
    one.answers({ topic, scenario: id, card: 'fork', part: 'week-zero-test' });
  }
  return one;
};
const stateOf = ({ history, day }: Learner) => firstTestOf(deck, history, day);

describe('the first test', () => {
  it('is open before the course, and keeps the answers of a learner who left halfway', () => {
    expect(stateOf(learner())).toEqual({ answered: [], left: TEST });
    expect(stateOf(answers(learner(), 'on-90'))).toEqual({
      answered: ['on-90'],
      left: ['on-1', 'on-2'],
    });
  });

  it('is done once everything is answered, and an answer of the final test is not one of its own', () => {
    expect(stateOf(answers(learner(), ...TEST)).left).toEqual([]);
    const one = learner().answers({
      topic: 1,
      scenario: 'on-1',
      card: 'fork',
      part: 'final-test',
    });
    expect(stateOf(one).left).toEqual(TEST);
  });

  it('put off, it stays open for the first week of the course, and not a day more', () => {
    expect(stateOf(learner().on('2027-03-01')).left).toEqual(TEST);
    const one = learner().does('story');
    expect(stateOf(one.on('2026-12-28')).left).toEqual(TEST);
    expect(stateOf(one.on('2026-12-29')).left).toEqual([]);
  });

  it('asks no more about a decision that an episode has taught', () => {
    expect(stateOf(learner().does('teach-1')).left).toEqual(['on-90', 'on-2']);
  });

  it('closes when it could ask only about controls, which would tell them', () => {
    expect(stateOf(learner().does('teach-1', 'teach-2')).left).toEqual([]);
    const one = answers(learner(), 'on-1').does('teach-1', 'teach-2');
    expect(stateOf(one).left).toEqual(['on-90']);
  });

  it('an episode on a clock that was far ahead does not close it', () => {
    const one = learner().on('2027-06-01').does('teach-1');
    expect(stateOf(one.on(START)).left).toEqual(TEST);
  });
});
