// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { MOST_WORDS, asTyped, headlineOf, lineOn } from './message.ts';

describe('what a message is about', () => {
  it('has the kind of screen, the item’s id, where in it, and its title', () => {
    expect(lineOn({ kind: 'card', id: 'fixture-fork' })).toBe('card fixture-fork');
    expect(lineOn({ kind: 'episode', id: 'rush', at: 'decision 6, step 2', title: 'Rush' })).toBe(
      'episode rush, decision 6, step 2, “Rush”',
    );
  });

  it('is the app when it is no item', () => {
    expect(lineOn(undefined)).toBe('the app');
  });

  it('has a question of a test by its opening words, cut short between whole characters', () => {
    const line = lineOn({ kind: 'test card', title: '🧀'.repeat(200) });
    expect(line).toBe(`test card, “${'🧀'.repeat(140)}…”`);
  });
});

it('a headline is the first words, on one line', () => {
  expect(headlineOf('  The key\n\nis wrong ')).toBe('The key is wrong');
  expect(headlineOf('word '.repeat(50))).toBe(`${'word '.repeat(14).trim()}…`);
});

describe('the words as Markdown', () => {
  it('show every sign as it was typed: a type keeps its end, a number stays no heading', () => {
    expect(asTyped('# 1 List<Order> a*b*c `x` [y] <!-- &lt; $z$ |~ d_e_f \\')).toBe(
      '\\# 1 List\\<Order\\> a\\*b\\*c \\`x\\` \\[y\\] \\<!-- \\&lt; \\$z\\$ \\|\\~ d\\_e\\_f \\\\',
    );
  });

  it('call nobody at GitHub and lead to no issue, which a backslash alone does not stop', () => {
    expect(asTyped('@Transactional on #3 or gh-3, me@example.com, a @ b, C# or @_x')).toBe(
      '@<!-- -->Transactional on #<!-- -->3 or gh-<!-- -->3, me@<!-- -->example.com, a @ b, C\\# or @<!-- -->\\_x',
    );
  });

  it('fit into an issue even when every sign of them is escaped', () => {
    const longest = Math.max(
      ...['@a', '#1', '@@', '<'].map(
        (one) => asTyped(one.repeat(5000).slice(0, MOST_WORDS)).length,
      ),
    );
    expect(longest).toBeLessThan(60_000);
  });

  it('leave a web address whole, so that it can be followed', () => {
    const address = 'https://example.com/a_b?c=1&d=*#e';
    expect(asTyped(`see ${address} and_that`)).toBe(`see ${address} and\\_that`);
  });
});
