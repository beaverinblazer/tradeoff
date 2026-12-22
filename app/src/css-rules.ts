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
