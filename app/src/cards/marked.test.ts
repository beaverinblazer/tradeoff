// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { cards } from './fixture.ts';
import { piecesOf } from './marked.ts';

const text = 'ten orders a day and two people';
/** The text with its marks in brackets. */
const show = (...quotes: string[]) =>
  piecesOf(text, quotes)
    .map((piece) => (piece.isMarked ? `[${piece.text}]` : piece.text))
    .join('');

describe('the marked words', () => {
  it('are the quotes, in the order of the text', () => {
    expect(show('two people', 'ten orders')).toBe('[ten orders] a day and [two people]');
    expect(show('a day')).toBe('ten orders [a day] and two people');
  });

  it('that overlap, or lie one in the other, are one mark', () => {
    expect(show('ten orders', 'orders a day')).toBe('[ten orders a day] and two people');
    expect(show('ten orders a day', 'orders')).toBe('[ten orders a day] and two people');
  });

  it('leave the text as it was', () => {
    expect(show()).toBe(text);
    expect(show('not in it')).toBe(text);
    for (const card of cards) {
      if (card.card !== 'fork') continue;
      const pieces = piecesOf(card.text, card.key.decidedBy);
      expect(pieces.map((piece) => piece.text).join('')).toBe(card.text);
    }
  });
});
