// How content files are found, read and named, and what the command says about them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contentProblems } from './check.ts';
import type { ContentFile } from './content.ts';
import { TODAY, filesWith, itemWith } from './fixture.ts';
import { loadContent } from './load.ts';

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-content-'));
after(() => {
  rmSync(scratch, { recursive: true, force: true });
});

function folder(name: string, files: readonly ContentFile[]) {
  const dir = join(scratch, name);
  mkdirSync(dir);
  for (const { path, text } of files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

const run = (dir: string) =>
  spawnSync(
    process.execPath,
    [fileURLToPath(new URL('../check-content.ts', import.meta.url)), dir],
    { encoding: 'utf8' },
  );

test('the fixture, with one of every kind and card, is fit to ship', () => {
  assert.deepEqual(contentProblems(filesWith(), TODAY), []);
});

test('no content at all is fit to ship', () => {
  assert.deepEqual(contentProblems([], TODAY), []);
});

test('the command fails on bad content and names the file, the place and the reason', () => {
  const bad = itemWith('ladders/13-fixture.json', { decision: 13, 'steps[1].best': 'E' });
  const result = run(folder('bad', filesWith({ 'ladders/13-fixture.json': bad })));
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /^content\/ladders\/13-fixture\.json: steps\[1\]\.best: decision 13 has no option E$/m,
  );
});

test('the command passes a folder without content and counts its files', () => {
  const result = run(folder('empty', []));
  assert.equal(result.stdout, 'content is fit to ship: 0 files\n');
  assert.equal(result.status, 0);
});

test('the package and Finder files are not content; anything else found is', () => {
  const own = ['package.json', 'tsconfig.json', 'README.md', 'schema/index.ts', 'schema/a/b.ts'];
  const others = ['.DS_Store', 'notes/.DS_Store', 'node_modules/zod/index.js'];
  const content = ['course.json', 'notes/deep/a.json', 'notes/a.json', 'notes/a.txt'];
  const dir = folder(
    'mixed',
    [...own, ...others, ...content].map((path) => ({ path, text: '{}' })),
  );
  assert.deepEqual(
    loadContent(dir).map((file) => file.path),
    [...content].sort(),
  );
});

test('a file in no known folder is refused', () => {
  for (const path of ['decision/13-a.json', 'notes/a.txt', 'notes/deep/a.json', 'other.json']) {
    assert.deepEqual(contentProblems([...filesWith(), { path, text: '{}' }], TODAY), [
      { file: path, reason: 'is not a content file: see content/README.md' },
    ]);
  }
});

test('content without course.json is refused', () => {
  assert.deepEqual(contentProblems(filesWith({ 'course.json': undefined }), TODAY), [
    { file: 'course.json', reason: 'is missing: it holds the units' },
  ]);
});

test('a file that is not JSON is refused', () => {
  const files = [...filesWith(), { path: 'notes/broken.json', text: '{ "id": ' }];
  const [found, ...rest] = contentProblems(files, TODAY);
  assert.equal(found?.file, 'notes/broken.json');
  assert.match(found.reason, /^is not valid JSON: /);
  assert.deepEqual(rest, []);
});

test('a file that can’t be read hides no other such file, and starts no false alarm', () => {
  const files = filesWith({ 'sources/fixture-docs.json': {}, 'notes/fixture-facts.json': {} });
  const found = new Set(contentProblems(files, TODAY).map((problem) => problem.file));
  assert.deepEqual([...found].sort(), ['notes/fixture-facts.json', 'sources/fixture-docs.json']);
});

test('a file is named after its item', () => {
  const note = itemWith('notes/fixture-facts.json');
  const decision = itemWith('decisions/13-fixture.json');
  const files = filesWith({
    'notes/fixture-facts.json': undefined,
    'notes/other-name.json': note,
    'decisions/13-fixture.json': undefined,
    'decisions/12-fixture.json': decision,
  });
  assert.deepEqual(contentProblems(files, TODAY), [
    {
      file: 'decisions/12-fixture.json',
      reason: "must be named 13-some-words.json, after its decision's number",
    },
    { file: 'notes/other-name.json', reason: 'must be named fixture-facts.json, after its id' },
  ]);
});
