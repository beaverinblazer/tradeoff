// @vitest-environment node
import { expect, it } from 'vitest';
import { readCss } from '../css-rules.ts';

const css = readCss(new URL('./growth.css', import.meta.url));

it('colours come from the design tokens only, so dark follows', () => {
  expect(css).not.toMatch(/#[0-9a-f]{3}|\brgb|\bhsl/i);
});
