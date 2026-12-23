// What the replay of an update rests on: the site that changes under one address, and the comparing.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { serve } from './chrome.mjs';
import { changedIn } from './saved.mjs';

const REPLAY = fileURLToPath(new URL('./replay.mjs', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-replay-test-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

test('a commit that is not here, as the live one once the history was written anew, is said plainly', () => {
  const { status, stderr } = spawnSync(process.execPath, [REPLAY, 'f'.repeat(40)], {
    encoding: 'utf8',
  });
  assert.equal(status, 1);
  assert.equal(
    stderr,
    `No commit ${'f'.repeat(40)} here. Name one to begin at: ./tradeoff replay <commit>\n`,
  );
});

function release(name) {
  mkdirSync(join(scratch, name, 'assets'), { recursive: true });
  writeFileSync(join(scratch, name, 'index.html'), `page ${name}`);
  writeFileSync(join(scratch, name, 'assets', `${name}.js`), `script ${name}`);
  return join(scratch, name);
}

test('a deploy puts another release at the same address, which answers with its page for what is gone', async () => {
  const [one, two] = [release('one'), release('two')];
  const site = await serve(one);
  const get = async (path) => {
    const response = await fetch(new URL(path, site.url));
    return [response.headers.get('content-type'), await response.text()];
  };
  try {
    assert.deepEqual(await get('/?again'), ['text/html', 'page one']);
    assert.deepEqual(await get('/assets/one.js'), ['text/javascript', 'script one']);
    site.folder = two;
    assert.deepEqual(await get('/'), ['text/html', 'page two']);
    assert.deepEqual(await get('/assets/one.js'), ['text/html', 'page two']);
  } finally {
    site.close();
  }
});

test('a release with a page for what is not there answers with it, and 404, as Pages does', async () => {
  const folder = release('three');
  writeFileSync(join(folder, '404.html'), 'no such page');
  const site = await serve(folder);
  const get = async (path) => {
    const response = await fetch(new URL(path, site.url));
    return [response.status, await response.text()];
  };
  try {
    assert.deepEqual(await get('/'), [200, 'page three']);
    for (const path of ['/foo', '/foo/', '/assets/gone.js']) {
      assert.deepEqual(await get(path), [404, 'no such page'], path);
    }
  } finally {
    site.close();
  }
});

const before = {
  log: { answers: ['a', 'b'], episodes: ['e'], sessions: [] },
  small: { 'tradeoff-episode': '{"at":1}' },
};

test('an update that keeps everything is fine, also when it adds something', () => {
  assert.deepEqual(changedIn(before, before), []);
  const more = {
    log: { ...before.log, answers: ['a', 'b', 'c'], more: ['x'] },
    small: { ...before.small, new: '1' },
  };
  assert.deepEqual(changedIn(before, more), []);
});

test('an entry that is gone, a list that is gone and a small thing that changed are each told', () => {
  const after = { log: { answers: ['b'], sessions: [] }, small: { 'tradeoff-episode': '{}' } };
  assert.deepEqual(changedIn(before, after), [
    'gone from answers: a',
    'gone from episodes: e',
    'tradeoff-episode is not what it was',
  ]);
});
