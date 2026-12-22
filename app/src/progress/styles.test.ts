// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the styles', () => {
  const css = readFileSync(new URL('./progress.css', import.meta.url), 'utf8').replaceAll(
    /\/\*.*?\*\//gs,
    '',
  );
  const rule = (selector: string) =>
    css.split('}').find((block) => block.trim().startsWith(`${selector} {`)) ?? '';

  it('everything to press is at least a touch target tall', () => {
    for (const selector of ['.button', '.file input', '.file input::file-selector-button']) {
      expect(rule(selector), selector).toContain('min-height: var(--touch)');
    }
  });

  it('colours come from the design tokens only, so dark follows', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
  });

  it('what has the focus has a visible ring', () => {
    expect(css).toMatch(/\.button:focus-visible,\s*\.file input:focus-visible \{\s*outline: 2px/);
  });
});
