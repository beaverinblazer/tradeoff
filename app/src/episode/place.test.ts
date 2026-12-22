import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Place, forgetPlace, readPlace, writePlace } from './place.ts';

const place: Place = {
  episode: 'fixture-lunch',
  at: 1,
  given: [{ picks: ['no-cache'], reason: 'crowd' }, { picks: ['A'] }],
};

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('the place in an episode', () => {
  it('is there again after a reload, for that episode only, until it is forgotten', () => {
    writePlace(place);
    expect(readPlace('fixture-lunch')).toEqual(place);
    expect(readPlace('fixture-outage')).toBeUndefined();
    forgetPlace();
    expect(readPlace('fixture-lunch')).toBeUndefined();
  });

  it('that can’t be read is as none', () => {
    for (const text of ['', 'no json', '{"episode":"fixture-lunch","at":-1,"given":[]}', '[]']) {
      localStorage.setItem('tradeoff-episode', text);
      expect(readPlace('fixture-lunch'), text).toBeUndefined();
    }
  });

  it('that can’t be kept stops nothing', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
    expect(() => {
      writePlace(place);
      forgetPlace();
    }).not.toThrow();
    expect(readPlace('fixture-lunch')).toBeUndefined();
  });
});
