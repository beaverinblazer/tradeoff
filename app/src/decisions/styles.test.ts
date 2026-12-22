// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '../css-rules.ts';

const css = readCss(new URL('./decisions.css', import.meta.url));
const [narrow = '', wide = ''] = css.split('@media (min-width: 48rem) {');
const rule = rulesOf(narrow);

describe('the decisions’ styles', () => {
  it('on a narrow screen each dimension is a block, with the option’s name beside each value', () => {
    for (const part of ['table', 'tbody', 'tr', 'tbody th']) {
      expect(rule(`.decisions ${part}`), part).toContain('display: block');
    }
    expect(rule('.decisions tbody td')).toContain('display: grid');
    expect(rule('.decisions tbody td')).toContain(
      'grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)',
    );
    expect(rule('.decisions .which')).not.toContain('display: none');
    expect(rule('.decisions thead')).toContain('clip-path: inset(50%)');
  });

  it('on a wide one it is a table, no wider than the window, and the names are its header', () => {
    expect(rulesOf(wide)('.decisions table')).toContain('display: table');
    expect(rulesOf(wide)('.decisions table')).toContain('width: min(100vw');
    expect(rulesOf(wide)('.decisions thead')).toContain('display: table-header-group');
    expect(rulesOf(wide)('.decisions .which')).toContain('display: none');
  });

  it('a long word breaks before it makes the page scroll sideways', () => {
    expect(rule('.decisions')).toContain('overflow-wrap: anywhere');
  });

  it('everything that is tapped is at least a touch target tall', () => {
    for (const tapped of ['a', 'summary']) {
      expect(rule(`.decisions ${tapped}`), tapped).toContain('min-height: var(--touch)');
    }
  });

  it('the focus has a visible ring', () => {
    for (const focused of ['a', 'summary']) {
      expect(rule(`.decisions ${focused}:focus-visible`)).toContain('outline: 2px solid');
    }
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });
});
