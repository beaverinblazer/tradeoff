// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./feedback.css', import.meta.url));
const rule = rulesOf(css);

describe('the styles of the form', () => {
  it('everything to press is at least a touch target tall', () => {
    for (const pressed of ['.kind', '.add', '.send', '.more', 'li button']) {
      expect(rule(`.feedback ${pressed}`), pressed).toMatch(
        /min-height: (var\(--touch\)|calc\(1\.\d \* var\(--touch\)\))/,
      );
    }
  });

  it('a phone does not zoom in on the words: they are 16px', () => {
    expect(rule('.feedback textarea')).toContain('font: var(--text-base)');
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('a long file name breaks before it makes the page scroll sideways', () => {
    expect(rule('.feedback')).toContain('overflow-wrap: anywhere');
  });

  it('what has the focus has a visible ring, also where the input itself is unseen', () => {
    for (const focused of [
      '.feedback .kind:has(:focus-visible)',
      '.feedback .add:has(:focus-visible)',
      '.feedback textarea:focus-visible',
      '.feedback button:focus-visible',
    ]) {
      expect(rule(focused), focused).toContain('outline: 2px solid var(--accent)');
    }
  });
});
