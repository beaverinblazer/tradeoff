// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ask,
  compare,
  contestedAsk,
  contestedShift,
  fork,
  messy,
  note,
  price,
  shift,
} from './fixture.ts';
import { type Given, grade } from './grade.ts';

const picks = (...ids: string[]): Given => ({ picks: ids });

const forCost = messy.key.cost;

describe('a card whose key is one answer', () => {
  it('the key’s answer is right, an accepted one partial, any other wrong', () => {
    expect(grade(price, picks('again'))).toBe('right');
    expect(grade(price, picks('now'))).toBe('partial');
    expect(grade(price, picks('order'))).toBe('wrong');
    expect(grade(compare, picks('later'))).toBe('right');
    expect(grade(compare, picks('fast'))).toBe('wrong');
    expect(grade(note, picks('lost'))).toBe('right');
    expect(grade(note, picks('all'))).toBe('wrong');
  });

  it('a messy case is graded by its option only, whatever cost is named', () => {
    expect(grade(messy, { picks: ['B'], cost: 'nothing at all' })).toBe('right');
    expect(grade(messy, { picks: ['C'], cost: forCost })).toBe('partial');
    expect(grade(messy, { picks: ['A'], cost: forCost })).toBe('wrong');
  });
});

describe('a fork', () => {
  it('the right option is right with its reason, and partial with another', () => {
    expect(grade(fork, { picks: ['B'], reason: 'apart' })).toBe('right');
    expect(grade(fork, { picks: ['B'], reason: 'again' })).toBe('partial');
  });

  it('a reason never lifts a wrong option, nor lowers an accepted one', () => {
    expect(grade(fork, { picks: ['A'], reason: 'apart' })).toBe('wrong');
    expect(grade(fork, { picks: ['A'], reason: 'cheap' })).toBe('wrong');
    expect(grade(fork, { picks: ['C'], reason: 'again' })).toBe('partial');
    expect(grade(fork, { picks: ['C'], reason: 'cheap' })).toBe('partial');
  });
});

describe('a shift', () => {
  it('the next answer over is partial, on either side, and further away is wrong', () => {
    const results = (one: typeof shift) =>
      ['much-less', 'less', 'same', 'more', 'much-more'].map((way) => grade(one, picks(way)));
    expect(results(shift)).toEqual(['right', 'partial', 'wrong', 'wrong', 'wrong']);
    const inTheMiddle = { ...shift, key: { ...shift.key, answer: 'same' as const } };
    expect(results(inTheMiddle)).toEqual(['wrong', 'partial', 'right', 'partial', 'wrong']);
  });

  it('where experts split, what a run answered is partial', () => {
    expect(grade(contestedShift, picks('more'))).toBe('partial');
    expect(grade(contestedShift, picks('much-more'))).toBe('wrong');
    const agreed = { ...contestedShift.key };
    delete agreed.contested;
    expect(grade({ ...contestedShift, key: agreed }, picks('more'))).toBe('wrong');
  });
});

describe('an ask card', () => {
  it('two picks worth the most are right, at least half of it partial, less wrong', () => {
    // Worth 3, 2, 1 and 0: the most is 5.
    expect(grade(ask, picks('again', 'waits'))).toBe('right');
    expect(grade(ask, picks('waits', 'many'))).toBe('partial');
    expect(grade(ask, picks('again', 'many'))).toBe('partial');
    expect(grade(ask, picks('waits', 'language'))).toBe('partial');
    expect(grade(ask, picks('again', 'language'))).toBe('wrong');
    expect(grade(ask, picks('many', 'language'))).toBe('wrong');
  });

  it('either of two questions worth the same is as good', () => {
    const questions = ask.questions.map((one) => (one.id === 'many' ? { ...one, worth: 2 } : one));
    const even = { ...ask, questions };
    expect(grade(even, picks('waits', 'again'))).toBe('right');
    expect(grade(even, picks('waits', 'many'))).toBe('right');
    expect(grade(even, picks('again', 'many'))).toBe('partial');
  });

  it('where experts split, the two a run picked are partial, in any order', () => {
    expect(grade(contestedAsk, picks('language', 'many'))).toBe('partial');
    expect(grade(contestedAsk, picks('language', 'again'))).toBe('wrong');
    const agreed = { ...contestedAsk.key };
    delete agreed.contested;
    expect(grade({ ...contestedAsk, key: agreed }, picks('language', 'many'))).toBe('wrong');
  });
});
