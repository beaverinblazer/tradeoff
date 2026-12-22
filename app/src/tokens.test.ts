// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const css = read('./tokens.css');
const app = read('./app.css');

const [light = '', dark = ''] = css.split('@media (prefers-color-scheme: dark)');
const names = (block: string) => [...block.matchAll(/(--[\w-]+):/g)].map((m) => m[1]);

describe('design tokens', () => {
  it('a touch target is 44px', () => {
    expect(light).toContain('--touch: 44px;');
  });

  it('dark redefines only tokens that light defines', () => {
    expect(dark.length).toBeGreaterThan(0);
    const defined = new Set(names(light));
    for (const name of names(dark)) expect(defined.has(name), name).toBe(true);
  });

  it('dark redefines every colour that light defines', () => {
    const colours = (block: string) =>
      [...block.matchAll(/(--[\w-]+): #/g)].map((m) => m[1]).sort();
    expect(colours(dark)).toEqual(colours(light));
  });
});

/** How well a colour stands out on another, as WCAG counts it. */
const contrast = (one: string, other: string) => {
  const light = (hex: string) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
      const part = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
      return sum + share * (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
    }, 0.05);
  const [a, b] = [light(one), light(other)];
  return Math.max(a, b) / Math.min(a, b);
};

describe('contrast', () => {
  it.each([
    ['light', light],
    ['dark', dark],
  ])('text and marks can be read on every background, in %s', (_, block) => {
    const colour = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)?.[1] ?? '';
    for (const name of ['text', 'muted', 'accent', 'right', 'wrong']) {
      for (const under of ['bg', 'surface']) {
        const on = `${name} on ${under}`;
        expect(contrast(colour(name), colour(under)), on).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const [name, under] of [
      ['text', 'highlight'],
      ['on-accent', 'accent'],
    ] as const) {
      const on = `${name} on ${under}`;
      expect(contrast(colour(name), colour(under)), on).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('focus', () => {
  it('a focused link has a visible ring drawn inside it, so no edge cuts it off', () => {
    expect(app).toMatch(/a:focus-visible \{[^}]*outline: 2px solid var\(--accent\)/);
    expect(app).toMatch(/a:focus-visible \{[^}]*outline-offset: -2px/);
  });
});

describe('touch targets', () => {
  it('the name link in the masthead is at least a touch target tall', () => {
    expect(app).toMatch(/\.masthead \.name \{[^}]*min-height: var\(--touch\)/);
  });
});
