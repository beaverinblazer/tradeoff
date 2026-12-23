// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./day.css', import.meta.url));
const rule = rulesOf(css);

describe('the day’s styles', () => {
  it('a heading and the words at the end of its line go under each other on a phone', () => {
    expect(rule('.day .line')).toContain('flex-wrap: wrap');
    expect(rule('.week')).toContain('flex-wrap: wrap');
    expect(rule('.new-home')).toContain('flex-wrap: wrap');
  });

  it('how far the course is stands on Today only beside the day, where a laptop has room', () => {
    const [narrow = '', wide = ''] = css.split('@media (min-width: 64rem) {');
    const itself = '.day .side > section.course-so-far';
    expect(rulesOf(narrow)(itself)).toContain('display: none');
    expect(rulesOf(wide)(itself)).toContain('display: grid');
  });

  it('have no colour but the design tokens, and nothing moves', () => {
    const colours = [...css.matchAll(/(?:color|background):\s*([^;]+);/g)];
    expect(colours.length).toBeGreaterThan(3);
    for (const [, value = ''] of colours) expect(value).toMatch(/^(none|var\(.+\))$/);
    expect(css).not.toMatch(/(animation|transition)[\w-]*:/);
  });
});
