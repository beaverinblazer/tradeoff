// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { leastHeight, readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./look.css', import.meta.url));
const rule = rulesOf(css);

describe('the shared look', () => {
  it('everything that is tapped is at least a touch target tall', () => {
    for (const tapped of ['.button', '.button.main', '.way', '.row', '.page-head']) {
      expect(leastHeight(rule(tapped)), tapped).toBeGreaterThanOrEqual(44);
    }
    expect(rule('.way')).toContain('min-width: var(--touch)');
  });

  it('what has the focus has a visible ring, on the blue card in a colour seen there', () => {
    expect(rule('.button:focus-visible')).toContain('outline: 2px solid var(--accent)');
    expect(rule('.hero .button:focus-visible')).toContain('outline-color: var(--hero-text)');
  });

  it('a long word breaks before it makes the page scroll sideways', () => {
    for (const part of ['.row .words', '.hero']) {
      expect(rule(part), part).toContain('overflow-wrap: anywhere');
    }
    expect(rule('.row .words')).toContain('min-width: 0');
  });

  it('with large letters the parts of a line go under each other, before a word is broken', () => {
    for (const line of ['.actions', '.bar', '.row', '.hero .top']) {
      expect(rule(line), line).toContain('flex-wrap: wrap');
    }
    for (const words of ['.row .words', '.hero .top > div']) {
      expect(rule(words), words).toMatch(/flex: 1 1 [78]rem/);
    }
    expect(rule('.hero .actions > *'), 'as wide as its words').toContain('flex: 1 1 auto');
  });

  it('a bar is still there where the system picks the colours', () => {
    const forced = css.split('@media (forced-colors: active) {')[1] ?? '';
    expect(rulesOf(forced)('.track > span')).toContain('background: CanvasText');
    expect(rulesOf(forced)('.bar progress')).toContain('appearance: auto');
  });

  it('what is only read out is never seen, and not hidden from the reader', () => {
    expect(rule('.unseen')).toContain('clip-path: inset(50%)');
    expect(rule('.unseen')).not.toMatch(/display: none|visibility/);
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });
});
