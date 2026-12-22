// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ask,
  cards,
  compare,
  contestedFork,
  fork,
  library,
  messy,
  note,
  price,
  shift,
} from './fixture.ts';
import { missingFrom, picked, questionOf, shortcut } from './question.ts';
import { shuffled } from './shuffle.ts';

const of = (scenario: (typeof cards)[number]) => questionOf(scenario, library);
const ids = (items: readonly { id: string }[] = []) => items.map(({ id }) => id);

describe('what each kind asks', () => {
  it('a fork: the decision’s question and options, and a reason', () => {
    const question = of(fork);
    expect(question.about).toBe('Fork · Logistics');
    expect(question.heading).toBe(library.decisions[0]?.question);
    expect(question.items[1]).toEqual({ id: 'B', text: 'Queue' });
    expect(question.reasons).toHaveLength(4);
    expect(question.asksCost).toBe(false);
  });

  it('a messy case: the same, with a cost in place of the reason', () => {
    const question = of(messy);
    expect(question.about).toBe('Messy case · Logistics');
    expect(question.heading).toBe(library.decisions[0]?.question);
    expect(question.reasons).toBeUndefined();
    expect(question.asksCost).toBe(true);
  });

  it('a shift: the option, the new fact, and the five directions in their order', () => {
    const question = of(shift);
    expect(question.heading).toContain('Queue');
    expect(question.fact).toEqual({ label: 'New fact', text: shift.newFact });
    expect(ids(question.items)).toEqual(['much-less', 'less', 'same', 'more', 'much-more']);
  });

  it('an ask card: 2 of its questions', () => {
    expect(of(ask).picks).toBe(2);
    expect(ids(of(ask).items).sort()).toEqual(ids(ask.questions).sort());
    for (const scenario of cards.filter(({ card }) => card !== 'ask')) {
      expect(of(scenario).picks).toBe(1);
    }
  });

  it('a price: what was chosen, and what it may have cost', () => {
    expect(of(price).fact).toEqual({ label: 'You chose', text: 'Queue' });
    expect(ids(of(price).items).sort()).toEqual(ids(price.choices).sort());
  });

  it('a compare: both cases, each with its domain', () => {
    expect(of(compare).scenes).toEqual([
      { title: 'Payments', text: compare.cases[0].text },
      { title: 'Logistics', text: compare.cases[1].text },
    ]);
  });

  it('a note: what follows from it', () => {
    expect(of(note).about).toBe('Note · Payments');
    expect(ids(of(note).items).sort()).toEqual(ids(note.choices).sort());
  });

  it('nothing of the key is in the question, nor that experts split, nor what a question is worth', () => {
    for (const scenario of cards) {
      const asked = JSON.stringify(of(scenario));
      expect(asked).not.toContain(scenario.key.why);
      expect(asked).not.toMatch(/worth|contested|split/);
    }
    expect(of(contestedFork).label).toBe(of(fork).label);
  });
});

describe('the order', () => {
  const items = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

  it('is the same every time for the same scenario', () => {
    expect(shuffled(items, 'one')).toEqual(shuffled([...items].reverse(), 'one'));
  });

  it('puts each one in every place about as often', () => {
    for (const list of [items, fork.reasons]) {
      for (const { id: written } of list) {
        const places = [0, 0, 0, 0];
        for (let i = 0; i < 2000; i += 1) {
          const place = shuffled(list, `scenario-${i}`).findIndex(({ id }) => id === written);
          places[place] = (places[place] ?? 0) + 1;
        }
        // Even would be 500.
        for (const times of places) expect(times, written).toBeGreaterThan(400);
      }
    }
  });

  it('is shuffled for reasons, choices and questions, and kept for options', () => {
    // Enough scenarios that one left in the writer's order would show.
    const isEverMoved = (scenario: (typeof cards)[number], part: 'items' | 'reasons') =>
      Array.from({ length: 20 }, (_, i) => ids(of({ ...scenario, id: `s-${i}` })[part])).some(
        (order, _, orders) => order.join() !== orders[0]?.join(),
      );
    for (const scenario of [ask, price, compare, note]) {
      expect(isEverMoved(scenario, 'items'), scenario.card).toBe(true);
    }
    expect(isEverMoved(fork, 'reasons')).toBe(true);
    for (const scenario of [fork, messy, shift]) {
      expect(isEverMoved(scenario, 'items'), scenario.card).toBe(false);
    }
  });
});

describe('what is still missing', () => {
  it('is said in words, and nothing once all is given', () => {
    expect(missingFrom(of(fork), { picks: [] })).toBe('First give an answer and a reason.');
    expect(missingFrom(of(fork), { picks: ['A'] })).toBe('First give a reason.');
    expect(missingFrom(of(fork), { picks: ['A'], reason: 'apart' })).toBeUndefined();
    expect(missingFrom(of(price), { picks: ['now'] })).toBeUndefined();
  });

  it('an ask card needs both questions', () => {
    expect(missingFrom(of(ask), { picks: [] })).toBe('First give 2 more questions.');
    expect(missingFrom(of(ask), { picks: ['waits'] })).toBe('First give 1 more question.');
    expect(missingFrom(of(ask), { picks: ['waits', 'again'] })).toBeUndefined();
  });

  it('a messy case needs a cost, and spaces are not one', () => {
    expect(missingFrom(of(messy), { picks: ['A'], cost: '  ' })).toBe(
      'First give the cost you accept.',
    );
    expect(missingFrom(of(messy), { picks: ['A'], cost: 'a broker' })).toBeUndefined();
  });
});

describe('picking', () => {
  it('of one, the new pick replaces the old', () => {
    expect(picked(of(fork), ['A'], 'B')).toEqual(['B']);
  });

  it('of two, a third changes nothing until one is let go', () => {
    const two = picked(of(ask), ['waits'], 'again');
    expect(two).toEqual(['waits', 'again']);
    expect(picked(of(ask), two, 'many')).toEqual(two);
    expect(picked(of(ask), two, 'waits')).toEqual(['again']);
  });
});

describe('the keys', () => {
  it('letters pick options, and numbers the reasons as they are shown', () => {
    expect(shortcut(of(fork), 'b')).toEqual({ pick: 'B' });
    expect(shortcut(of(fork), 'B')).toEqual({ pick: 'B' });
    expect(shortcut(of(fork), 'e')).toBeUndefined();
    expect(shortcut(of(fork), '2')).toEqual({ reason: of(fork).reasons?.[1]?.id });
    expect(shortcut(of(fork), '5')).toBeUndefined();
  });

  it('numbers pick where there are no options, and letters do nothing', () => {
    expect(shortcut(of(ask), '3')).toEqual({ pick: of(ask).items[2]?.id });
    expect(shortcut(of(shift), '5')).toEqual({ pick: 'much-more' });
    expect(shortcut(of(shift), 'a')).toBeUndefined();
  });

  it('L, M and H are the confidence', () => {
    expect(['l', 'm', 'H'].map((key) => shortcut(of(note), key))).toEqual([
      { confidence: 'low' },
      { confidence: 'medium' },
      { confidence: 'high' },
    ]);
  });
});
