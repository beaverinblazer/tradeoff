// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { answer, minute } from '../progress/fixture.ts';
import { emptyHistory, recordEpisode, recordSession } from '../schedule/history.ts';
import { daysLearned, streakOf } from './days.ts';

describe('the days learned', () => {
  it('a day counts once, whatever was done on it', () => {
    const day = 24 * 60;
    let log = recordEpisode(answer(0), 'fixture-episode', minute(1));
    log = recordEpisode(log, 'fixture-other', minute(day));
    log = recordSession(log, 4, [], minute(2 * day));
    expect(daysLearned(log)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(daysLearned(emptyHistory())).toEqual([]);
  });
});

describe('the streak', () => {
  // Mondays to Thursdays, with three days off in between.
  const fourAWeek = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-14'];

  it('counts the days learned, not the days between', () => {
    expect(streakOf(fourAWeek, '2026-12-14')).toBe(5);
  });

  it('a break of three days does not end it, and one of four does', () => {
    expect(streakOf(['2026-12-10', '2026-12-14'], '2026-12-14')).toBe(2);
    expect(streakOf(['2026-12-09', '2026-12-14'], '2026-12-14')).toBe(1);
  });

  it('today is not missed while it lasts', () => {
    expect(streakOf(['2026-12-10'], '2026-12-14')).toBe(1);
    expect(streakOf(['2026-12-10'], '2026-12-15')).toBe(0);
  });

  it('a day dated tomorrow, after a journey, belongs to it', () => {
    expect(streakOf(['2026-12-14', '2026-12-15'], '2026-12-14')).toBe(2);
  });

  it('there is none before the first day', () => {
    expect(streakOf([], '2026-12-14')).toBe(0);
  });
});
