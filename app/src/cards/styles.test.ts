// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { leastHeight, readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./cards.css', import.meta.url));
const rule = rulesOf(css);

describe('the cards’ styles', () => {
  it('everything that is tapped is at least a touch target tall', () => {
    for (const tapped of ['.choice', '.typed input', '.taps .button', 'summary', '.sources a']) {
      expect(leastHeight(rule(`.card ${tapped}`)), tapped).toBeGreaterThanOrEqual(44);
    }
  });

  it('colours come from the design tokens only', () => {
    const colours = [...css.matchAll(/(?:fill|stroke|color|background|--sign):\s*([^;]+);/g)];
    expect(colours.length).toBeGreaterThan(10);
    for (const [, value = ''] of colours) expect(value).toMatch(/^(none|(solid )?var\(.+\))$/);
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('a long word breaks before it makes the page scroll sideways', () => {
    for (const grid of ['.card', '.card .question', '.card .feedback']) {
      expect(rule(grid)).toContain('grid-template-columns: minmax(0, 1fr)');
      expect(rule(grid)).toContain('overflow-wrap: anywhere');
    }
    expect(rule('.card fieldset')).toContain('min-width: 0');
  });

  it('large letters do not widen the room around a choice, so that its words stay whole', () => {
    expect(rule('.card .choice')).toMatch(/gap: \d+px/);
    expect(rule('.card .choice')).toMatch(/padding: \d+px \d+px/);
  });

  it('the word on a button stays whole: the buttons go under each other first', () => {
    expect(rule('.card .button')).toContain('overflow-wrap: normal');
    expect(rule('.card .taps')).toContain('flex-wrap: wrap');
    expect(rule('.card .taps .button')).toMatch(/flex: 1 0 /);
  });

  it('the focus has a visible ring, round the whole choice', () => {
    expect(rule('.card :focus-visible')).toContain('outline: 2px solid var(--accent)');
    expect(rule('.card .choice:has(input:focus-visible)')).toContain(
      'outline: 2px solid var(--accent)',
    );
  });

  it('a mark and a chosen answer are told by more than a colour', () => {
    expect(rule('.card mark')).toContain('text-decoration: underline');
    expect(rule('.card mark')).toContain('font-weight: 600');
    // The button itself is filled, whatever its colour.
    expect(rule('.card .choice input:checked')).toContain('border: 8px solid');
    expect(rule(".card .choice input[type='checkbox']:checked::after")).toContain('content:');
  });

  it('keys are shown only where there is a mouse', () => {
    const [before = '', after = ''] = css.split('@media (hover: hover) and (pointer: fine) {');
    expect(rulesOf(before)('.card kbd')).toContain('display: none');
    expect(after).toMatch(/^\s*\.card kbd \{\s*display: inline-block/);
  });

  it('what is ticked can be seen where the system picks the colours', () => {
    const forced = css.split('@media (forced-colors: active) {')[1] ?? '';
    expect(rulesOf(forced)('.card .choice input')).toContain('appearance: auto');
  });

  it('nothing moves', () => {
    expect(css).not.toMatch(/(animation|transition)[\w-]*:/);
  });
});
