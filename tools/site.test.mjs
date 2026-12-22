// The site check's rules, each against a small built site in a scratch folder.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { siteProblems } from './site.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-site-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const publicDir = join(scratch, 'public');
mkdirSync(join(publicDir, 'device-test'), { recursive: true });
writeFileSync(join(publicDir, 'device-test/index.html'), '<p>device test</p>\n');

let count = 0;
function site(files) {
  const dir = join(scratch, `site${count++}`);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
const without = (files, name) =>
  Object.fromEntries(Object.entries(files).filter(([n]) => n !== name));
const good = { 'index.html': '<p>app</p>', 'device-test/index.html': '<p>device test</p>\n' };

test('a build with the app and the unchanged device test page is fit to publish', () => {
  assert.deepEqual(siteProblems(site(good), publicDir), []);
});

test('a build without the app page is refused', () => {
  assert.deepEqual(siteProblems(site(without(good, 'index.html')), publicDir), [
    'missing: index.html',
  ]);
});

test('a build without the device test page is refused', () => {
  assert.deepEqual(siteProblems(site(without(good, 'device-test/index.html')), publicDir), [
    'missing: device-test/index.html',
  ]);
});

test('a build whose device test page was changed is refused', () => {
  const changed = site({ ...good, 'device-test/index.html': '<p>device test</p>' });
  assert.deepEqual(siteProblems(changed, publicDir), [
    'device-test/index.html differs from app/public',
  ]);
});

test('a hashed script and stylesheet in assets/ are allowed', () => {
  const built = site({
    ...good,
    'assets/index-CT5RRbAM.css': 'a',
    'assets/index-5wDH4c2j.js': 'b',
  });
  assert.deepEqual(siteProblems(built, publicDir), []);
});

test("the deploy's version file is allowed at the top of the build", () => {
  assert.deepEqual(siteProblems(site({ ...good, 'version.txt': 'abc\n' }), publicDir), []);
});

test('a stray file anywhere in the build is refused, each by name', () => {
  const strays = [
    '.DS_Store',
    'device-test/.DS_Store',
    '.env',
    'stray.map',
    'assets/index-5wDH4c2j.js.map',
    'assets/index.js',
    'example.test.js',
    'notes/todo.txt',
  ];
  for (const stray of strays) {
    assert.deepEqual(
      siteProblems(site({ ...good, [stray]: 'x' }), publicDir),
      [`unexpected: ${stray}`],
      stray,
    );
  }
});

test('made-up content in the app is refused', () => {
  const built = site({ ...good, 'assets/files-DZnCfw3m.js': 'var a="FIXTURE: a shop"' });
  assert.deepEqual(siteProblems(built, publicDir), [
    'assets/files-DZnCfw3m.js holds made-up content, which is only for tests and the dev server',
  ]);
});
