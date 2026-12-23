// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const worker = (file: string) => new URL(`../../worker/${file}`, import.meta.url);

/** A file's code and that of every file of the app it imports, by address. */
function withImports(file: URL, seen = new Map<string, string>()): Map<string, string> {
  if (seen.has(file.href)) return seen;
  const code = readFileSync(file, 'utf8');
  seen.set(file.href, code);
  for (const [, path = ''] of code.matchAll(/(?:from\s*|import[\s(]*)['"`](\.[^'"`]+\.tsx?)/g)) {
    withImports(new URL(path, file), seen);
  }
  return seen;
}

describe('an update never touches progress', () => {
  it.each([
    ['the page’s side', new URL('./updates.ts', import.meta.url)],
    ['the updating screen', new URL('./Updating.tsx', import.meta.url)],
    ['the worker, with what deletes the app’s copies', worker('sw.ts')],
  ])('%s has no way to the database or to local storage', (_, entry) => {
    const files = withImports(entry);
    for (const [file, code] of files) {
      expect(file).not.toMatch(/\/src\/(?!offline|look|routes)/);
      expect(code, file).not.toMatch(/indexedDB|localStorage|\.clear\(|Clear-Site-Data/i);
    }
    // Otherwise it would look at nothing.
    expect(files.size).toBeGreaterThan(1);
  });
});
