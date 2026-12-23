// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { releaseOf, writeWorker } from './build.ts';
import { nameFrom } from './name.ts';
import { nameInWorker, nameTag, versionTag } from './release.ts';

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-worker-'));
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

const NAME = '412 · 23 December 2026';
const good = {
  'index.html': `<html>${versionTag('dev')}${nameTag('dev')}</html>`,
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
const versionOf = async (files: Record<string, string>, name = NAME) =>
  (await releaseOf(site(files), name)).version;

describe('the release', () => {
  it('has every file of the app, but not the device test page, version.txt or the worker', async () => {
    const { files } = await releaseOf(site({ ...good, 'sw.js': 'old' }), NAME);
    expect(Object.keys(files)).toEqual(['/assets/index-aaaaaaaa.js', '/icons/icon.svg']);
  });

  it('has nothing that is for search engines and shared links, which no learner needs offline', async () => {
    const others = { 'robots.txt': '', 'sitemap.xml': '', 'share.png': '', '404.html': '' };
    const { files } = await releaseOf(site({ ...good, ...others }), NAME);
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

  it('is another version under another name, or Help would go on saying the old one', async () => {
    expect(await versionOf(good, '413 · 23 December 2026')).not.toBe(await versionOf(good));
  });

  it('is said in the page with its name, and a page with no place for either stops the build', async () => {
    const dir = site(good);
    const { version, name } = await releaseOf(dir, NAME);
    expect(name).toBe(NAME);
    expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe(
      `<html>${versionTag(version)}${nameTag(NAME)}</html>`,
    );
    for (const tag of ['', versionTag('dev'), nameTag('dev')]) {
      const lacking = site({ ...good, 'index.html': `<html>${tag}</html>` });
      await expect(releaseOf(lacking, NAME)).rejects.toThrow('has no version');
    }
  });
});

describe('the built worker', () => {
  const built = async (isOffline: boolean) => {
    const dir = site(good);
    await writeWorker(dir, isOffline, NAME);
    return readFileSync(join(dir, 'sw.js'), 'utf8');
  };

  it('is one plain script with its release in the first line', async () => {
    const code = await built(true);
    expect(code).toMatch(
      /^self\.release=\{"version":"[0-9a-f]{16}","name":"[^"]+","files":\{.*\}\};\n/,
    );
    expect(code).not.toMatch(/\b(import|export|require)\b/);
  });

  it('says its name in that line, where an open page of the version before reads it', async () => {
    expect(nameInWorker(await built(true))).toBe(NAME);
    expect(nameInWorker(await built(false))).toBeUndefined();
    expect(nameInWorker('<!DOCTYPE html>')).toBeUndefined();
  });

  it('has no way to the learner’s log', async () => {
    expect(await built(true)).not.toMatch(/indexedDB|localStorage/);
  });

  it('has no release when offline is switched off, so that it removes itself', async () => {
    expect(await built(false)).toMatch(/^self\.release=null;\n/);
  });
});

describe('the name of a version', () => {
  /** A repository of its own with as many commits, whatever git is set to on this machine. */
  const git = (dir: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x.test', ...args], {
      cwd: dir,
      stdio: 'ignore',
      env: { ...process.env, GIT_COMMITTER_DATE: '2026-12-23T23:30:00+02:00' },
    });
  const commit = (dir: string) => {
    git(dir, 'commit', '--allow-empty', '--no-gpg-sign', '--no-verify', '-m', 'x');
  };
  const repository = (commits: number) => {
    const dir = site({ 'package.json': '{}' });
    git(dir, 'init');
    git(dir, 'add', '.');
    for (let i = 0; i < commits; i++) commit(dir);
    return dir;
  };

  it('is the number of commits, which rises with each, and the day of the last', () => {
    const dir = repository(3);
    expect(nameFrom(dir)).toBe('3 · 23 December 2026');
    commit(dir);
    expect(nameFrom(dir)).toBe('4 · 23 December 2026');
  });

  it('says that there is no number where only a part of the history is there', () => {
    const [whole, shallow] = [repository(3), join(scratch, 'shallow')];
    git(scratch, 'clone', '--depth', '1', `file://${whole}`, shallow);
    expect(nameFrom(shallow)).toBe('without a number · 23 December 2026');
  });

  it('says so without git too, and takes no number from a repository around it', () => {
    const none = site({ 'package.json': '{}' });
    expect(nameFrom(none)).toBe('without a number');
    const around = repository(3);
    const inside = join(around, 'inside');
    mkdirSync(inside);
    writeFileSync(join(inside, 'package.json'), '{}');
    expect(nameFrom(inside)).toBe('without a number');
  });
});
