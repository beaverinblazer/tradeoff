// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { type History, emptyHistory } from '../schedule/history.ts';
import { answer, answers, everyKind } from './fixture.ts';
import { append, join, keyOf, readLog, sizeOf, without } from './log.ts';

/** Every other entry of each list, starting at the first or the second. */
const half = (log: History, start: 0 | 1): History => {
  const pick = <E>(entries: E[]) => entries.filter((_, i) => i % 3 === start || i % 3 === 2);
  return {
    answers: pick(log.answers),
    episodes: log.episodes,
    sessions: start ? log.sessions : [],
  };
};

describe('joining two logs', () => {
  const whole = append(answers(10, 40), everyKind());
  const one = half(whole, 0);
  const other = half(whole, 1);

  it('gives the same log whichever comes first', () => {
    expect(join(one, other)).toEqual(join(other, one));
  });

  it('loses nothing of either and holds equal entries once', () => {
    const joined = join(one, other);
    expect(sizeOf(joined)).toBe(sizeOf(whole));
    for (const part of [one, other, whole]) expect(sizeOf(without(part, joined))).toBe(0);
  });

  it('changes nothing when it is done again', () => {
    const joined = join(one, other);
    expect(join(joined, other)).toEqual(joined);
    expect(join(joined, joined)).toEqual(joined);
  });

  it('is the same from three devices in any order', () => {
    const third = answers(35, 50);
    expect(join(join(one, other), third)).toEqual(join(one, join(third, other)));
  });

  it('keeps two entries that differ in one field', () => {
    const right = answer(1);
    const wrong = answer(1, { result: 'wrong' });
    expect(join(right, wrong).answers).toHaveLength(2);
    expect(join(right, wrong)).toEqual(join(wrong, right));
  });
});

it('an entry is known by its content, not by the order of its fields', () => {
  expect(keyOf({ at: '1', day: '2' })).toBe(keyOf({ day: '2', at: '1' }));
  expect(keyOf({ at: '1', day: '2' })).not.toBe(keyOf({ at: '1', day: '3' }));
});

describe('reading a log', () => {
  it('one bad entry costs only itself, and is counted', () => {
    const log = everyKind();
    const bad = [
      { ...log.answers[0], result: 'good' },
      null,
      'text',
      { ...log.answers[0], more: 1 },
    ];
    const lists = { ...log, answers: [bad[0], ...log.answers, ...bad.slice(1)], sessions: [7] };
    expect(readLog(lists)).toEqual({ log: { ...log, sessions: [] }, unreadable: 5 });
  });

  it('a list that is not there is empty', () => {
    expect(readLog({})).toEqual({ log: emptyHistory(), unreadable: 0 });
  });
});
