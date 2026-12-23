// For tests of stylesheets: what a rule sets, by its exact selector.
import { readFileSync } from 'node:fs';

/** A stylesheet's text without its comments. */
export const readCss = (url: URL) => readFileSync(url, 'utf8').replaceAll(/\/\*.*?\*\//gs, '');

export function rulesOf(css: string): (selector: string) => string {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  return (selector) =>
    blocks
      .filter(([, selectors = '']) => selectors.split(',').some((one) => one.trim() === selector))
      .map(([, , body = '']) => body)
      .join('');
}

/** The height a rule asks for at least, in px at the usual text size; 0 if it asks for none. */
export function leastHeight(rule: string): number {
  const value = /min-height: ([^;]+);/.exec(rule)?.[1] ?? '';
  if (value === 'var(--touch)') return 44;
  return parseFloat(value) * (value.endsWith('rem') ? 16 : 1) || 0;
}
