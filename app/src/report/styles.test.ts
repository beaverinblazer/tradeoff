// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./report.css', import.meta.url)).replace(/@import[^;]+;/, '');
const rule = rulesOf(css);

describe('the styles of a report', () => {
  it('everything to press is at least a touch target tall', () => {
    for (const pressed of ['.report .ask', '.report .button']) {
      expect(rule(pressed), pressed).toContain('min-height: var(--touch)');
    }
  });

  it('it is small and quiet', () => {
    expect(rule('.report')).toContain('font-size: var(--text-small)');
    expect(rule('.report .ask')).toContain('color: var(--muted)');
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('a long address breaks before it makes the page scroll sideways', () => {
    expect(rule('.report')).toContain('overflow-wrap: anywhere');
  });

  it('what has the focus has a visible ring', () => {
    for (const focused of [
      '.report .ask:focus-visible',
      '.report .button:focus-visible',
      '.report textarea:focus-visible',
    ]) {
      expect(rule(focused), focused).toContain('outline: 2px solid var(--accent)');
    }
  });
});
