// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { type History, type Scoring, emptyHistory, recordSession } from '../schedule/history.ts';
import { readFile } from './file.ts';
import { answer, answers, everyKind, minute } from './fixture.ts';
import { VERSION, append, join, keyOf, readLog, sizeOf, without } from './log.ts';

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

describe('a log saved by version 1, before sessions had scores', () => {
  const when = { at: '2026-12-01T09:00:00.000Z', day: '2026-12-01' };
  const later = { at: '2026-12-01T09:01:00.000Z' };
  const card = { part: 'review', result: 'right', confidence: 'medium' };
  const saved = {
    answers: [
      { ...when, topic: 1, scenario: 'fixture-0', card: 'fork', ...card },
      { ...when, topic: 'a-note', scenario: 'fixture-1', card: 'defend', ...card, ...later },
    ],
    episodes: [{ ...when, episode: 'fixture-episode' }],
    sessions: [{ ...when, session: 4, weak: [12, 19] }],
  };

  it('is read whole, and nothing in it changes', () => {
    expect(readLog(saved)).toEqual({ log: saved, unreadable: 0 });
  });

  it('is read whole from its file too', async () => {
    const file = new File([JSON.stringify({ app: 'tradeoff', version: 1, ...saved })], 'old.json');
    expect(await readFile(file)).toEqual({ log: saved, unreadable: 0 });
  });
});

describe('what was chosen in a test', () => {
  const when = { at: '2026-12-01T09:00:00.000Z', day: '2026-12-01' };
  const right = { result: 'right', confidence: 'medium' };
  const entry = { ...when, topic: 1, scenario: 'fixture-0', card: 'fork', ...right };
  const read = (answer: object) => readLog({ answers: [answer] });

  it('is read back, and a log saved by version 2, without it, is read whole', () => {
    for (const part of ['final-test', 'week-zero-test']) {
      const old = { ...entry, part };
      for (const answer of [old, { ...old, picks: ['A'], reason: 'first' }]) {
        expect(read(answer)).toEqual({
          log: { ...emptyHistory(), answers: [answer] },
          unreadable: 0,
        });
      }
    }
  });

  it('raised the version, for a build of version 2 can’t read an answer that holds a choice', () => {
    expect(VERSION).toBeGreaterThanOrEqual(3);
  });

  it('is kept for the tests only, and a reason only with a choice', () => {
    expect(read({ ...entry, part: 'review', picks: ['A'] }).unreadable).toBe(1);
    expect(read({ ...entry, part: 'final-test', reason: 'first' }).unreadable).toBe(1);
  });
});

it('two devices that saved the same scores at other moments keep both, for the scheduler to count once', () => {
  const scoring: Scoring = { scores: [3, 2], chat: 'claude', prompt: '1.1', source: 'code' };
  const on = (n: number) => recordSession(emptyHistory(), 4, [12], minute(n), scoring);
  expect(join(on(1), on(2)).sessions).toHaveLength(2);
  expect(join(on(1), on(1)).sessions).toHaveLength(1);
});
