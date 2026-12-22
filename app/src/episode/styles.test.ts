// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./episode.css', import.meta.url));

describe('the episode’s styles', () => {
  it('the line breaks of a story and of a note stay', () => {
    expect(rulesOf(css)('.card .text')).toContain('white-space: pre-line');
  });

  it('have no colour but the design tokens, and nothing moves', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
    expect(css).not.toMatch(/(animation|transition)[\w-]*:/);
  });
});
