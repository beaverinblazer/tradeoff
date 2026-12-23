// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { leastHeight, readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./feedback.css', import.meta.url));
const rule = rulesOf(css);
const offer = readCss(new URL('./offer.css', import.meta.url));
const offered = rulesOf(offer);

describe('the styles of the form', () => {
  it('everything to press is at least a touch target tall', () => {
    for (const pressed of ['.message .kind', '.message .add']) {
      expect(leastHeight(rule(pressed)), pressed).toBeGreaterThanOrEqual(44);
    }
    expect(leastHeight(offered('.report .ask'))).toBeGreaterThanOrEqual(44);
  });

  it('a phone does not zoom in on the words: they are 16px', () => {
    expect(rule('.message textarea')).toContain('font: var(--text-base)');
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css + offer).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('a long file name breaks before it makes the page scroll sideways', () => {
    expect(rule('.message')).toContain('overflow-wrap: anywhere');
    expect(offered('.report')).toContain('overflow-wrap: anywhere');
  });

  it('with large letters the three kinds go under each other, before a word is broken', () => {
    expect(rule('.message .kinds')).toContain('repeat(auto-fit, minmax(min(100%, 5.5rem), 1fr))');
  });

  it('a report is small and quiet', () => {
    expect(offered('.report')).toContain('font-size: var(--text-small)');
    expect(offered('.report .ask')).toContain('color: var(--muted)');
  });

  it('what has the focus has a visible ring, also where the input itself is unseen', () => {
    for (const focused of [
      '.message .kind:has(:focus-visible)',
      '.message .add:has(:focus-visible)',
      '.message textarea:focus-visible',
    ]) {
      expect(rule(focused), focused).toContain('outline: 2px solid var(--accent)');
    }
    expect(offered('.report .ask:focus-visible')).toContain('outline: 2px solid var(--accent)');
  });
});
