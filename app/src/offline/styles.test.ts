// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

describe('the look of the updating screen', () => {
  const css = readCss(new URL('./updating.css', import.meta.url));
  const rule = rulesOf(css);

  it('covers the whole screen, and scrolls where large letters need more', () => {
    for (const one of ['position: fixed', 'inset: 0', 'overflow-y: auto', 'safe center']) {
      expect(rule('.updating')).toContain(one);
    }
    expect(rule('.updating')).toContain('overflow-wrap: anywhere');
  });

  it('has the colours of the blue card, which has a dark one, and nothing that moves', () => {
    expect(rule('.updating')).toContain('background: var(--hero)');
    expect(rule('.updating')).toContain('color: var(--hero-text)');
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl|animation|transition/i);
  });
});
