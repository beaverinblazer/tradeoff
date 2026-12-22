// @vitest-environment node
import { expect, it } from 'vitest';
import { type Use, pickCard } from './pick.ts';
import type { PracticeCard } from './deck.ts';

const TODAY = '2026-12-22';

const card = (id: string, kind: PracticeCard['kind'], ...domains: string[]): PracticeCard => ({
  id,
  kind,
  domains,
});

const used = (...uses: [string, string][]): Use[] =>
  uses.map(([scenario, day]) => ({ scenario, day }));

const picked = (cards: PracticeCard[], uses: Use[], isMessy = false) =>
  pickCard({ cards }, isMessy, uses, TODAY)?.id;

it('a scenario never seen comes before any seen one, whatever its domain', () => {
  const cards = [
    card('seen', 'fork', 'logistics'),
    card('last', 'price', 'payments'),
    card('fresh', 'fork', 'payments'),
  ];
  expect(picked(cards, used(['seen', '2026-01-01'], ['last', '2026-12-01']))).toBe('fresh');
});

it('the next scenario comes from another domain than the last one, if there is one', () => {
  const cards = [
    card('last', 'fork', 'payments'),
    card('same-domain', 'price', 'payments'),
    card('half-the-same', 'compare', 'payments', 'travel'),
    card('other-domain', 'fork', 'logistics'),
  ];
  expect(picked(cards, used(['last', '2026-12-01']))).toBe('other-domain');
  expect(picked(cards.slice(0, 2), used(['last', '2026-12-01']))).toBe('same-domain');
});

it('between two other domains, the kind of card met least comes first', () => {
  const cards = [
    card('last', 'fork', 'payments'),
    card('a-fork', 'fork', 'logistics'),
    card('a-shift', 'shift', 'logistics'),
  ];
  expect(picked(cards, used(['last', '2026-12-01']))).toBe('a-shift');
});

it('between two cards of one kind, the domain met least comes first', () => {
  const cards = [
    card('first', 'fork', 'logistics'),
    card('last', 'fork', 'payments'),
    card('met-domain', 'fork', 'logistics'),
    card('new-domain', 'fork', 'travel'),
  ];
  expect(picked(cards, used(['first', '2026-12-01'], ['last', '2026-12-05']))).toBe('new-domain');
});

it('a topic starts with a fork', () => {
  const cards = [card('a-compare', 'compare', 'a', 'b'), card('a-fork', 'fork', 'a')];
  expect(picked(cards, [])).toBe('a-fork');
});

it('when every scenario has been seen, the one seen longest ago comes back', () => {
  const cards = [card('a', 'fork', 'x'), card('b', 'fork', 'y'), card('c', 'fork', 'z')];
  const uses = used(['b', '2026-10-01'], ['a', '2026-10-02'], ['c', '2026-10-05']);
  expect(picked(cards, uses)).toBe('b');
  expect(picked(cards, [...uses, ...used(['b', '2026-11-01'])])).toBe('a');
});

it('a scenario never comes twice in a day, even if no other is left', () => {
  const cards = [card('a', 'fork', 'x'), card('b', 'fork', 'x')];
  expect(picked(cards, used(['a', '2026-12-01'], ['b', TODAY]))).toBe('a');
  expect(picked(cards, used(['a', TODAY], ['b', TODAY]))).toBeUndefined();
});

it('a messy case is picked only when one is asked for', () => {
  const cards = [card('messy', 'messy', 'x'), card('fork', 'fork', 'x')];
  expect(picked(cards, used(['fork', TODAY]))).toBeUndefined();
  expect(picked(cards, [], true)).toBe('messy');
});
