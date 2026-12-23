// The site check's rules, each against a small built site in a scratch folder.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { FIRST_LOAD, siteProblems } from './site.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-site-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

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
const pages = {
  'index.html':
    '<meta name="version" content="v1"><meta name="version-name" content="1"><p>app</p>',
};
/** With the worker that the build writes for these files. */
const withWorker = (files, change = (kept) => kept) => {
  const kept = Object.entries(files)
    .filter(([name]) => /^(assets|icons)\/|^manifest/.test(name))
    .map(([name, text]) => [`/${name}`, createHash('sha256').update(text).digest('hex')]);
  const release = { version: 'v1', name: '1', files: change(Object.fromEntries(kept)) };
  return { ...files, 'sw.js': `self.release=${JSON.stringify(release)};\ncode` };
};
const good = withWorker(pages);

test('a build with the app and its worker is fit to publish', () => {
  assert.deepEqual(siteProblems(site(good)), []);
});

test('a build without the app page is refused', () => {
  assert.deepEqual(siteProblems(site(without(good, 'index.html'))), ['missing: index.html']);
});

test('a hashed script and stylesheet in assets/ are allowed', () => {
  const built = site(
    withWorker({ ...pages, 'assets/index-CT5RRbAM.css': 'a', 'assets/index-5wDH4c2j.js': 'b' }),
  );
  assert.deepEqual(siteProblems(built), []);
});

test("the deploy's version file is allowed at the top of the build", () => {
  assert.deepEqual(siteProblems(site({ ...good, 'version.txt': 'abc\n' })), []);
});

test('a stray file anywhere in the build is refused, each by name', () => {
  const strays = [
    '.DS_Store',
    'icons/.DS_Store',
    '.env',
    'stray.map',
    'assets/index-5wDH4c2j.js.map',
    'assets/index.js',
    'example.test.js',
    'notes/todo.txt',
  ];
  for (const stray of strays) {
    assert.deepEqual(
      siteProblems(site({ ...good, [stray]: 'x' })).filter((one) => !/^sw/.test(one)),
      [`unexpected: ${stray}`],
      stray,
    );
  }
});

test('made-up content in the app is refused', () => {
  const built = site(
    withWorker({ ...pages, 'assets/files-DZnCfw3m.js': 'var a="FIXTURE: a shop"' }),
  );
  assert.deepEqual(siteProblems(built), [
    'assets/files-DZnCfw3m.js holds made-up content, which is only for tests and the dev server',
  ]);
});

const installable = {
  ...pages,
  'manifest.webmanifest': '{}',
  'icons/icon.svg': '<svg/>',
  'icons/icon-192.png': 'png',
};

test('the manifest and the icons are allowed, and the worker has them', () => {
  assert.deepEqual(siteProblems(site(withWorker(installable))), []);
});

test('a build without the worker is refused: a browser that has one would keep it for good', () => {
  assert.deepEqual(siteProblems(site(pages)), [
    'missing: sw.js, without which nobody gets a new version',
  ]);
});

test('a worker that lacks a file of the app, or has another one, is refused', () => {
  const lacking = withWorker(installable, (kept) => without(kept, '/icons/icon.svg'));
  const other = { ...withWorker(installable), 'icons/icon.svg': '<svg />' };
  for (const files of [lacking, other]) {
    assert.deepEqual(siteProblems(site(files)), ['sw.js has another icons/icon.svg, or none']);
  }
});

const FOR_OTHERS = ['robots.txt', 'sitemap.xml', 'share.png', '404.html'];

test('what is for search engines and shared links is allowed, and the worker must not keep it', () => {
  const files = { ...good, ...Object.fromEntries(FOR_OTHERS.map((name) => [name, 'x'])) };
  assert.deepEqual(siteProblems(site(files)), []);
  for (const name of FOR_OTHERS) {
    const keeping = withWorker(pages, (kept) => ({ ...kept, [`/${name}`]: 'x' }));
    assert.deepEqual(siteProblems(site({ ...keeping, [name]: 'x' })), [
      `sw.js wants /${name}, which must not be kept`,
    ]);
  }
});

test('a worker that keeps version.txt, itself or a file that is not there is refused', () => {
  for (const path of ['/version.txt', '/sw.js', '/assets/gone.js']) {
    const files = withWorker(pages, (kept) => ({ ...kept, [path]: 'x' }));
    assert.deepEqual(siteProblems(site({ ...files, 'version.txt': 'abc' })), [
      `sw.js wants ${path}, which must not be kept`,
    ]);
  }
});

test('a page and a worker of different versions are refused, for no one could install it', () => {
  const page = pages['index.html'].replace('"v1"', '"v2"');
  const files = { ...good, 'index.html': page };
  assert.deepEqual(siteProblems(site(files)), ['index.html does not name the version of sw.js']);
});

test('a page and a worker that call the version by different names are refused', () => {
  const page = pages['index.html'].replace('"1"', '"2"');
  assert.deepEqual(siteProblems(site({ ...good, 'index.html': page })), [
    'index.html and sw.js do not call the version by the same name',
  ]);
});

test('a file that is not the worker the build writes is refused', () => {
  assert.deepEqual(siteProblems(site({ ...pages, 'sw.js': 'x' })), [
    'sw.js does not say what it is for',
  ]);
});

test('the worker that removes itself is fit to publish', () => {
  assert.deepEqual(siteProblems(site({ ...pages, 'sw.js': 'self.release=null;\ncode' })), []);
});

test('a build whose first load has grown too heavy is refused, and the course is not counted', () => {
  const heavy = randomBytes(FIRST_LOAD).toString('base64');
  const build = (page) =>
    siteProblems(
      site(
        withWorker({
          ...pages,
          'index.html': `${pages['index.html']}${page}`,
          'assets/index-abcd1234.js': heavy,
        }),
      ),
    );
  assert.deepEqual(build(''), []);
  const [problem, ...others] = build('<script src="/assets/index-abcd1234.js"></script>');
  assert.match(problem, /^a first visit loads \d+ bytes/);
  assert.deepEqual(others, []);
});
