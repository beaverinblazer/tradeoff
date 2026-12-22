// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./sessions.css', import.meta.url)).replace(/@import[^;]+;/, '');
const rule = rulesOf(css);

describe('the sessions’ styles', () => {
  it('everything that is tapped is at least a touch target tall', () => {
    for (const tapped of [
      '.quiet',
      '.hand-off textarea',
      '.result-form textarea',
      '.result-form .scores label',
      '.result-form .weak',
      '.session summary',
      '.session-list a',
    ]) {
      expect(rule(tapped), tapped).toContain('min-height: var(--touch)');
    }
  });

  it('colours come from the design tokens only, so dark follows', () => {
    const colours = [...css.matchAll(/(?<![\w-])(?:color|background|border-color):\s*([^;]+);/g)];
    expect(colours.length).toBeGreaterThan(10);
    for (const [, value = ''] of colours) expect(value).toMatch(/^(none|var\(.+\))$/);
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('a code breaks before it makes the page scroll sideways', () => {
    for (const part of ['.session', '.hand-off', '.result-form', '.after-card']) {
      expect(rule(part), part).toContain('overflow-wrap: anywhere');
    }
    expect(rule('.result-form fieldset')).toContain('min-width: 0');
  });

  it('what has the focus has a visible ring', () => {
    for (const focused of [
      '.quiet:focus-visible',
      '.session a:focus-visible',
      '.session summary:focus-visible',
      '.hand-off textarea:focus-visible',
      '.result-form textarea:focus-visible',
      '.result-form label:has(input:focus-visible)',
    ]) {
      expect(rule(focused), focused).toContain('outline: 2px solid var(--accent)');
    }
  });

  it('nothing moves', () => {
    expect(css).not.toMatch(/(animation|transition)[\w-]*:/);
  });
});
