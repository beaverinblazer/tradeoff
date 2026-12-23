// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';
import { LABEL, NOTE, PHONE, TOUCH } from './layout.ts';

const css = readCss(new URL('./diagram.css', import.meta.url));
const tokens = readCss(new URL('../tokens.css', import.meta.url));
const rule = rulesOf(css);

describe('the diagram’s styles', () => {
  it('colours come from the design tokens only', () => {
    const colours = [...css.matchAll(/(?:fill|stroke|color|background|--mark):\s*([^;]+);/g)];
    expect(colours.length).toBeGreaterThan(10);
    for (const [, value = ''] of colours) expect(value).toMatch(/^(none|(var|color-mix)\(.+\))$/);
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('the layout’s finger and text sizes are the ones drawn', () => {
    expect(tokens).toContain(`--touch: ${TOUCH}px;`);
    expect(LABEL.size).toBe(NOTE.size);
    expect(rule('.diagram .canvas text')).toContain(`font-size: ${LABEL.size}px;`);
    expect(rule('.diagram .canvas .note text')).not.toContain('font-size');
  });

  it('letters are not kerned, so a line is as wide as the layout adds it up to be', () => {
    expect(rule('.diagram .canvas text')).toContain('font-kerning: none;');
  });

  it('the phone the layout knows is 360px less the screen’s sides and the ground’s', () => {
    expect(tokens).toContain('--side: 20px;');
    const app = readCss(new URL('../app.css', import.meta.url));
    expect(rulesOf(app)('.screen')).toContain('padding: var(--space-2) var(--side)');
    const [narrow = ''] = css.split('@media (min-width: 48rem) {');
    const frame = rulesOf(narrow)('.diagram .frame');
    expect(frame).toContain('margin-inline: -12px;');
    expect(frame).toContain('padding: var(--space-3) 8px;');
    expect(PHONE).toBe(360 - 2 * 20 + 2 * 12 - 2 * 8);
  });

  it('nothing moves for a learner who asked for less motion', () => {
    const [before = '', after = ''] = css.split('@media (prefers-reduced-motion: no-preference) {');
    expect(after).toContain('animation: diagram-new');
    const outside = before + after.slice(after.indexOf('\n}\n'));
    expect(outside).not.toMatch(/(animation|transition)[\w-]*:/);
  });

  it('what is new has a heavier line, not only another colour', () => {
    for (const part of ['.box.new > rect', '.arrow.new .line']) {
      expect(rule(`.diagram ${part}`)).toContain('stroke-width: 3;');
    }
    expect(rule('.diagram .line')).toContain('stroke-width: 1.5;');
    expect(rule('.diagram .box > rect')).toContain('stroke-width: 1.5;');
  });

  it('an arrow that does not wait is dashed, and its head is open', () => {
    expect(rule('.diagram .line.does-not-wait')).toContain('stroke-dasharray');
    expect(rule('.diagram .head.waits')).toContain('fill: var(--muted)');
    expect(rule('.diagram svg')).toContain('fill: none');
    expect(css).not.toContain('.head.does-not-wait');
  });

  it('no line shows through a label', () => {
    // The colour of the ground it stands on.
    expect(rule('.diagram .frame')).toContain('background: var(--soft)');
    expect(rule('.diagram .note > rect')).toContain('fill: var(--soft)');
  });

  it('a focused part has a visible ring', () => {
    expect(rule('.diagram .canvas button:focus-visible')).toContain(
      'outline: 2px solid var(--accent)',
    );
  });

  it('a diagram that is too wide scrolls in its frame, not the page', () => {
    expect(rule('.diagram .frame')).toContain('overflow-x: auto');
    expect(rule('.diagram')).toContain('min-width: 0');
  });

  it('the text version opens with a touch target', () => {
    expect(rule('.diagram summary')).toContain('min-height: var(--touch)');
  });
});
