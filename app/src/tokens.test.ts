// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leastHeight, readCss, rulesOf } from './css-rules.ts';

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
  ])('text and marks can be read on every ground they stand on, in %s', (_, block) => {
    const colour = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)?.[1] ?? '';
    const grounds = {
      ...Object.fromEntries(
        ['text', 'muted', 'accent', 'right', 'wrong'].map((name) => [
          name,
          ['bg', 'surface', 'soft'],
        ]),
      ),
      'on-accent': ['accent'],
      'highlight-text': ['highlight'],
      'hero-text': ['hero'],
      'hero-muted': ['hero'],
      'hero-button-text': ['hero-button'],
    };
    const pairs = [
      ...Object.entries(grounds).flatMap(([name, all]) => all.map((under) => [name, under])),
      ...['right', 'wrong'].flatMap((name) => [
        [name, `${name}-soft`],
        ['text', `${name}-soft`],
      ]),
    ];
    for (const [name = '', under = ''] of pairs) {
      const on = `${name} on ${under}`;
      expect(contrast(colour(name), colour(under)), on).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('the edge of what can be used is seen on every ground, in %s', (_, block) => {
    const colour = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)?.[1] ?? '';
    for (const [name, under] of [
      ...['edge', 'accent'].flatMap((one) => ['bg', 'surface', 'soft'].map((g) => [one, g])),
      ['hero-button', 'hero'],
      ['sun', 'hero'],
    ]) {
      const on = `${name} on ${under}`;
      expect(contrast(colour(name ?? ''), colour(under ?? '')), on).toBeGreaterThanOrEqual(3);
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
  it('the tabs are at least a touch target tall, on a phone and on a laptop', () => {
    const [phone = '', laptop = ''] = readCss(new URL('./app.css', import.meta.url)).split(
      '@media (min-width: 48rem) {',
    );
    for (const one of [phone, laptop]) {
      expect(leastHeight(rulesOf(one)('.tabs a'))).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('the tabs of a screen without room for them', () => {
  it('scroll away with it, and stand at its top, where they are found', () => {
    const app = readCss(new URL('./app.css', import.meta.url));
    const [, after = ''] = app.split('@media (max-height: 26rem), (max-width: 15rem) {');
    const [small = ''] = after.split('@media');
    expect(rulesOf(small)('.tabs')).toContain('position: static');
    expect(rulesOf(small)('.tabs')).toContain('order: 0');
  });
});

describe('nothing from elsewhere', () => {
  it('no stylesheet loads a font, a picture or another site’s file', () => {
    const files = readdirSync(new URL('.', import.meta.url), { recursive: true, encoding: 'utf8' });
    const sheets = files.filter((file) => file.endsWith('.css'));
    expect(sheets.length).toBeGreaterThan(8);
    for (const file of sheets) {
      expect(readCss(new URL(file, import.meta.url)), file).not.toMatch(/url\(|@font-face|https?:/);
    }
  });

  it('motion is only for a learner who has not asked for less', () => {
    for (const file of ['./look/look.css', './app.css']) {
      expect(readCss(new URL(file, import.meta.url)), file).not.toMatch(
        /(animation|transition)[\w-]*:/,
      );
    }
  });
});
