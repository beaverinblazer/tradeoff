// @vitest-environment node
import { expect, it } from 'vitest';
import { SECONDS } from './rules.ts';

it('each card is budgeted the time the product doc gives it', () => {
  expect(SECONDS).toEqual({
    fork: 30,
    shift: 20,
    ask: 30,
    price: 15,
    compare: 30,
    note: 15,
    messy: 60,
    defend: 90,
  });
});
