// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { type LocalDay, addDays } from '../schedule/days.ts';
import type { Answer, History, Result } from '../schedule/history.ts';
import { figuresOf } from './figures.ts';

const TODAY = '2026-12-22';
let clock = 0;

/** `count` answers of topics of their own on a day, so many of them right and the rest wrong. */
const some = (count: number, right: number, more: Partial<Answer> = {}): Answer[] =>
  Array.from({ length: count }, (_, i) => {
    clock += 1;
    const result: Result = i < right ? 'right' : 'wrong';
    const day: LocalDay = more.day ?? TODAY;
    return {
      at: `${day}T09:00:00.${String(clock % 1000).padStart(3, '0')}Z`,
      day,
      topic: i + 1,
      scenario: `fixture-${clock}`,
      card: 'fork',
      part: 'review',
      result,
      confidence: 'medium',
      ...more,
    };
  });

const log = (...answers: Answer[][]): History => ({
  answers: answers.flat(),
  episodes: [],
  sessions: [],
});
const [REVIEWS, SEEN, CONFIDENCE] = [0, 1, 2];
const figure = (which: number, ...answers: Answer[][]) => {
  const found = figuresOf(log(...answers), TODAY, false)[which];
  if (!found) throw new Error('no such figure');
  return found;
};

describe('reviews right', () => {
  it('it is too early to say with 19 reviews, and not with 20', () => {
    const few = figure(REVIEWS, some(19, 19));
    expect(few.meaning).toBe('Too early to say: it takes 20 reviews, and there are 19 so far.');
    expect(few.bars).toEqual([{ label: 'Right', percent: undefined, answers: 19 }]);
    expect(figure(REVIEWS, some(20, 20)).bars[0]?.percent).toBe(100);
    expect(figure(REVIEWS).meaning).toMatch(/there are none yet/);
  });

  it('85% reaches the goal, less is under it, and under 80% new decisions come too fast', () => {
    expect(figure(REVIEWS, some(100, 85)).meaning).toMatch(/You reach the goal of 85%/);
    expect(figure(REVIEWS, some(100, 84)).meaning).toMatch(/a little under the goal/);
    expect(figure(REVIEWS, some(100, 80)).meaning).toMatch(/a little under the goal/);
    expect(figure(REVIEWS, some(100, 79)).meaning).toMatch(/do only the reviews/);
  });

  it('with no episode left, nobody is told to put new ones off', () => {
    const [finished] = figuresOf(log(some(100, 79)), TODAY, true);
    expect(finished?.meaning).toMatch(/going on with the reviews is what helps/);
    expect(finished?.meaning).not.toMatch(/episode/);
  });

  it('is rounded to the nearest percent', () => {
    expect(figure(REVIEWS, some(30, 26)).bars[0]?.percent).toBe(87);
  });

  it('looks back 14 days, today included', () => {
    const on = (days: number) =>
      figure(REVIEWS, some(20, 20, { day: addDays(TODAY, -days) })).bars[0]?.answers;
    expect([on(13), on(14)]).toEqual([20, 0]);
  });
});

describe('the memorisation gap', () => {
  /** 100 topics met new a month ago, then the same scenarios again. */
  const met = (rightNew: number, rightAgain: number, daysAgo = 0, count = 100) => {
    const first = some(100, rightNew, { day: '2026-11-20' });
    const again = some(count, rightAgain, { day: addDays(TODAY, -daysAgo) });
    return figure(
      SEEN,
      first,
      again.map((answer, i) => ({ ...answer, scenario: first[i]?.scenario ?? '' })),
    );
  };

  it('more than 15 points better on seen scenarios is called remembering, 15 is not', () => {
    expect(met(70, 86).meaning).toMatch(/16 points better.*sign of remembering answers/);
    expect(met(70, 85).meaning).toMatch(/15 points better.*Up to 15 is normal/);
  });

  it('says that a few points more on seen scenarios are to be expected', () => {
    for (const again of [70, 80, 90]) {
      expect(met(70, again).about).toMatch(/A few points more .* are to be expected/);
    }
  });

  it('about the same, or better on new ones, is said to be no memorising', () => {
    expect(met(80, 85).meaning).toMatch(/about as well on scenarios you had never seen/);
    expect(met(80, 75).meaning).toMatch(/about as well on scenarios you had never seen/);
    expect(met(80, 74).meaning).toMatch(/better on scenarios you had never seen/);
  });

  it('it is too early to say with fewer than 20 seen again in the last 7 days', () => {
    expect(met(80, 80).bars.map(({ answers }) => answers)).toEqual([100, 100]);
    expect(met(80, 19, 0, 19).meaning).toMatch(/^Too early to say/);
    expect(met(80, 80, 6).meaning).not.toMatch(/^Too early to say/);
    expect(met(80, 80, 7).meaning).toMatch(/^Too early to say/);
  });
});

describe('calibration', () => {
  const taps = (low: number, medium: number, high: number) =>
    figure(
      CONFIDENCE,
      some(100, low, { confidence: 'low' }),
      some(100, medium, { confidence: 'medium' }),
      some(100, high, { confidence: 'high' }),
    );

  it('each tap shows how often it was right', () => {
    expect(taps(60, 80, 95).bars).toEqual([
      { label: 'High', percent: 95, answers: 100 },
      { label: 'Medium', percent: 80, answers: 100 },
      { label: 'Low', percent: 60, answers: 100 },
    ]);
  });

  it('confidence means something from 10 points between the surest and the least sure', () => {
    expect(taps(80, 85, 90).meaning).toMatch(/^You are right more often when you tap High than/);
    expect(taps(81, 85, 90).meaning).toMatch(/^You are right about as often/);
    expect(taps(90, 85, 81).meaning).toMatch(/^You are right about as often/);
    expect(taps(90, 85, 80).meaning).toMatch(
      /^You are right less often when you tap High than when you tap Low/,
    );
  });

  it('a middle tap that does not fit between the others is told, whatever the ends say', () => {
    const apart = /^Your confidence does not follow your results yet: High was right/;
    expect(taps(80, 40, 90).meaning).toMatch(
      /High was right 90% of the time, Medium 40% and Low 80%/,
    );
    expect(taps(85, 40, 85).meaning).toMatch(apart);
    expect(taps(60, 95, 80).meaning).toMatch(apart);
    expect(taps(80, 93, 88).meaning).toMatch(apart);
    expect(taps(80, 75, 90).meaning).not.toMatch(apart);
    expect(taps(80, 74, 90).meaning).toMatch(apart);
    expect(taps(70, 95, 90).meaning).not.toMatch(apart);
    expect(taps(70, 96, 90).meaning).toMatch(apart);
  });

  it('High that is often wrong is told, even when Low is worse', () => {
    expect(taps(40, 60, 79).meaning).toMatch(/High was right only 79% of the time/);
    expect(taps(40, 60, 80).meaning).not.toMatch(/High was right only/);
    const without = figure(
      CONFIDENCE,
      some(100, 40, { confidence: 'low' }),
      some(100, 60, { confidence: 'medium' }),
    );
    expect(without.meaning).not.toMatch(/was right only/);
  });

  it('it compares the two ends that have enough answers, and needs two', () => {
    const high = some(20, 20, { confidence: 'high' });
    const medium = some(20, 10, { confidence: 'medium' });
    const low = some(19, 0, { confidence: 'low' });
    expect(figure(CONFIDENCE, high, medium, low).meaning).toMatch(
      /^You are right more often when you tap High than when you tap Medium/,
    );
    expect(figure(CONFIDENCE, high, low).meaning).toMatch(/^Too early to say/);
  });

  it('looks back 28 days, today included', () => {
    const on = (days: number) =>
      figure(CONFIDENCE, some(20, 20, { day: addDays(TODAY, -days) })).bars[1]?.answers;
    expect([on(27), on(28)]).toEqual([20, 0]);
  });
});

it('every figure counts a partly right answer as half, and says so', () => {
  const partial = some(20, 20, { result: 'partial', confidence: 'high' });
  expect(figure(CONFIDENCE, partial).bars[0]?.percent).toBe(50);
  for (const { about } of figuresOf(log(partial), TODAY, false)) {
    expect(about).toContain('A partly right answer counts as half.');
  }
});
