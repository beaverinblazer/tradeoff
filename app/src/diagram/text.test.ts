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
    for (const char of ['⇒', '★', '注']) expect(widthOf(char, 13)).toBe(13);
  });
});

/**
 * What browsers drew at 13px with kerning off: Chrome with iPhone's font (SF, semi-bold) and with
 * Android's (Roboto, semi-bold and bold). WebKit, Safari's engine, drew SF narrower than Chrome.
 */
const WORDS: readonly (readonly [string, ...number[]])[] = [
  ['Orders database', 105.62, 96.18, 96.36],
  ['Menu cache', 76.2, 70.92, 71.03],
  ['Payment provider', 112.48, 103.17, 103.63],
  ['Notifications', 80.99, 74.88, 75.17],
  ['Internationalisation', 122.69, 113.43, 113.93],
  ['Recommendations', 117.79, 109.6, 109.74],
  ['Dead-letter queue', 115.79, 104.4, 105.1],
  ['WAL (write-ahead log)', 143.47, 130.11, 130.75],
  ['P99 < 200ms', 85.13, 76.54, 76.73],
  ['10,000 writes/s', 98.8, 90.75, 91.09],
  ['AWS S3 bucket', 98.06, 89.43, 89.79],
  ['mmm WWW @@@ %%%', 158.6, 141.56, 141.41],
  ['illicit fjord, rhythm', 116.58, 106.15, 107.04],
  ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', 234.04, 216.18, 216.73],
  ['abcdefghijklmnopqrstuvwxyz', 187.18, 170.89, 171.53],
  ['0123456789', 82.08, 74.26, 74.62],
  ['Restaurants’ tills', 107.12, 97.83, 98.38],
  ['Subscribers’ cards', 119.47, 108.28, 108.74],
  ['Customers’ page', 108.17, 98.63, 98.87],
  ['“Order now” — €5', 115.18, 101.59, 102.06],
];
/** Signs no label is full of, and characters that were not measured. */
const SIGNS: readonly (readonly [string, ...number[]])[] = [
  ['!"#$%&\'()*+,-./:;<=>?', 139.65, 115.47, 116.43],
  ['@[\\]^_`{|}~', 72.16, 60.29, 60.36],
  ['user_jobs _j_j //// AVATAR', 165.79, 154.54, 154.66],
  ['Menu → café, 3×…', 117.42, 107.77, 108.28],
  ['‘Õhtu’ – ≈ −2 ≤ ≥ ←', 121.63, 109.84, 110.07],
  ['a → b — é ≤ 🚀 注', 104.43, 99.75, 99.72],
];

describe('how wide text is', () => {
  it('is never less than a phone draws it', () => {
    for (const [text, ...drawn] of [...WORDS, ...SIGNS]) {
      // A twentieth of a pixel is how finely a browser places letters.
      expect(widthOf(text, 13), text).toBeGreaterThan(Math.max(...drawn) - 0.05);
    }
  });

  it('is within a few parts in a hundred of the widest, for words in Latin letters', () => {
    for (const [text, ...drawn] of WORDS) {
      expect(widthOf(text, 13), text).toBeLessThan(Math.max(...drawn) * 1.03);
    }
  });
});

it('an arrow’s head has a point at its end, and a width', () => {
  const head = headOf([
    { x: 0, y: 5 },
    { x: 20, y: 5 },
  ]);
  expect(head).toBe('M12 1L20 5L12 9');
});
