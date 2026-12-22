// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { inUnit, numberFrom } from './number.ts';

describe('a number as people type it', () => {
  it.each([
    ['1200', 1200],
    [' 1200 ', 1200],
    ['1,200', 1200],
    ['1 200', 1200],
    ['1\u00a0200\u202f000', 1_200_000],
    ['1’200', 1200],
    ['1,200,000', 1_200_000],
    ['1.200.000', 1_200_000],
    ['1,200.5', 1200.5],
    ['1.200,5', 1200.5],
    ['1 200,5', 1200.5],
    ['1.8', 1.8],
    ['1,8', 1.8],
    ['.5', 0.5],
    ['0,125', 0.125],
    ['0', 0],
    ['80k', 80_000],
    ['80 K', 80_000],
    ['1.5k', 1500],
    ['80 thousand', 80_000],
    ['3 million', 3_000_000],
    ['3M', 3_000_000],
    ['1.1 million', 1_100_000],
    ['1,1 mln', 1_100_000],
    ['2 bn', 2_000_000_000],
    ['2 billion', 2_000_000_000],
    ['3e7', 30_000_000],
    ['about 200,000', 200_000],
    ['~200k', 200_000],
  ])('%j is %d', (typed, number) => {
    expect(numberFrom(typed)).toBe(number);
  });

  it.each(['', ' ', 'many', '-5', '1-2', '10 to 20', '1,20,000', '1 20', '1.2.3', '5 apples', 'k'])(
    '%j is no number',
    (typed) => {
      expect(numberFrom(typed)).toBeUndefined();
    },
  );

  it('may have its unit after it, but no other', () => {
    expect(numberFrom('1.8 seconds', 'seconds')).toBe(1.8);
    expect(numberFrom('80k requests a second', 'requests a second')).toBe(80_000);
    expect(numberFrom('1.8 minutes', 'seconds')).toBeUndefined();
  });

  it('is shown with its unit, so that the learner sees how it was read', () => {
    expect(inUnit(1_800_000, 'orders')).toBe('1,800,000 orders');
    expect(inUnit(1.8, 'seconds')).toBe('1.8 seconds');
  });
});
