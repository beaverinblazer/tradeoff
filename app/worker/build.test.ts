// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { releaseOf, writeWorker } from './build.ts';
import { versionTag } from './release.ts';

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-worker-'));
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

const good = {
  'index.html': `<html>${versionTag('dev')}</html>`,
  'assets/index-aaaaaaaa.js': 'script',
  'icons/icon.svg': '<svg/>',
  'device-test/index.html': 'device test',
  'version.txt': 'abc',
};
let count = 0;
function site(files: Record<string, string>): string {
  const dir = join(scratch, `site${count++}`);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
const versionOf = async (files: Record<string, string>) => (await releaseOf(site(files))).version;

describe('the release', () => {
  it('has every file of the app, but not the device test page, version.txt or the worker', async () => {
    const { files } = await releaseOf(site({ ...good, 'sw.js': 'old' }));
    expect(Object.keys(files)).toEqual(['/assets/index-aaaaaaaa.js', '/icons/icon.svg']);
  });

  it('is another version when any file or the page changes, and the same when nothing does', async () => {
    const first = await versionOf(good);
    expect(await versionOf(good)).toBe(first);
    expect(await versionOf({ ...good, 'icons/icon.svg': '<svg />' })).not.toBe(first);
    expect(await versionOf({ ...good, 'index.html': `${good['index.html']} ` })).not.toBe(first);
    // The deploy's commit is no part of the app.
    expect(await versionOf({ ...good, 'version.txt': 'def' })).toBe(first);
  });

  it('is named in the page, and a page with no place for it stops the build', async () => {
    const dir = site(good);
    const { version } = await releaseOf(dir);
    expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe(
      `<html>${versionTag(version)}</html>`,
    );
    await expect(releaseOf(site({ ...good, 'index.html': '<html></html>' }))).rejects.toThrow(
      'has no version',
    );
  });
});

describe('the built worker', () => {
  const built = async (isOffline: boolean) => {
    const dir = site(good);
    await writeWorker(dir, isOffline);
    return readFileSync(join(dir, 'sw.js'), 'utf8');
  };

  it('is one plain script with its release in the first line', async () => {
    const code = await built(true);
    expect(code).toMatch(/^self\.release=\{"version":"[0-9a-f]{16}","files":\{.*\}\};\n/);
    expect(code).not.toMatch(/\b(import|export|require)\b/);
  });

  it('has no way to the learner’s log', async () => {
    expect(await built(true)).not.toMatch(/indexedDB|localStorage/);
  });

  it('has no release when offline is switched off, so that it removes itself', async () => {
    expect(await built(false)).toMatch(/^self\.release=null;\n/);
  });
});
