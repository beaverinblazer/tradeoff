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
