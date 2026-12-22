// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { headOf } from './signs.tsx';
import { longestWord, widthOf, wrap } from './text.ts';

describe('text in lines', () => {
  it('breaks between words and after a hyphen, and never inside a word', () => {
    expect(wrap('Dead-letter queue', 13, 50)).toEqual(['Dead-', 'letter', 'queue']);
    expect(wrap('Notifications', 13, 20)).toEqual(['Notifications']);
  });

  it('keeps its words and hyphens as they were', () => {
    expect(wrap('read-after-write -5 a - b', 13, 1000)).toEqual(['read-after-write -5 a - b']);
  });

  it('its longest word is the longest piece it can break into', () => {
    expect(longestWord('Help-article', 13)).toBe(widthOf('article', 13));
  });

  it('a character it does not know counts as a wide one', () => {
    for (const char of ['→', '—', '注']) expect(widthOf(char, 13)).toBe(13);
  });
});

it('an arrow’s head has a point at its end, and a width', () => {
  const head = headOf([
    { x: 0, y: 5 },
    { x: 20, y: 5 },
  ]);
  expect(head).toBe('M12 1L20 5L12 9');
});
