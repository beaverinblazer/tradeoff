// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./day.css', import.meta.url));
const rule = rulesOf(css);

describe('the day’s styles', () => {
  it('a long title and its time go under each other on a phone', () => {
    expect(rule('.parts li')).toContain('flex-wrap: wrap');
    expect(rule('.parts li')).toContain('overflow-wrap: anywhere');
    expect(rule('.bar')).toContain('flex-wrap: wrap');
  });

  it('an offer keeps its distance from the buttons of the part above it', () => {
    expect(rule('.day > section + section')).toContain('margin-top: var(--space-3)');
  });

  it('have no colour but the design tokens, and nothing moves', () => {
    const colours = [...css.matchAll(/(?:color|background):\s*([^;]+);/g)];
    expect(colours.length).toBeGreaterThan(3);
    for (const [, value = ''] of colours) expect(value).toMatch(/^var\(.+\)$/);
    expect(css).not.toMatch(/(animation|transition)[\w-]*:/);
  });
});
