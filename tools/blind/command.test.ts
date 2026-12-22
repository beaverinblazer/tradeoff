// The command itself, in a scratch repository with a branch that adds cards.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { filesWith, itemWith } from '../content/fixture.ts';
import { cardsOf } from './fixture.ts';

const NOTE = 'scenarios/fixture-note.json';
const repository = mkdtempSync(join(tmpdir(), 'tradeoff-blind-'));
after(() => {
  rmSync(repository, { recursive: true, force: true });
});

const git = (...args: string[]) =>
  execFileSync(
    'git',
    ['-C', repository, '-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args],
    { stdio: 'ignore' },
  );
const put = (path: string, item: unknown) => {
  const file = join(repository, 'content', path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof item === 'string' ? item : JSON.stringify(item));
};
const blind = (...args: string[]) =>
  spawnSync(process.execPath, [fileURLToPath(new URL('../blind.ts', import.meta.url)), ...args], {
    cwd: repository,
    encoding: 'utf8',
  });
const sheets = (batch: number) =>
  readdirSync(join(repository, 'blind', String(batch))).filter((name) => name.endsWith('.md'));

git('init', '-b', 'main');
for (const { path, text } of filesWith()) put(path, text);
git('add', '.');
git('commit', '-m', 'the course');
git('update-ref', 'refs/remotes/origin/main', 'HEAD');

test('without ids, what the branch adds goes on the sheets, committed or not, and only once', () => {
  assert.match(blind().stdout, /^nothing to put on a sheet/);

  put('scenarios/new-1.json', itemWith(NOTE, { id: 'new-1', 'key.runs': [] }));
  git('add', '.');
  git('commit', '-m', 'one card');
  put('scenarios/new-2.json', itemWith(NOTE, { id: 'new-2' }));
  put(NOTE, itemWith(NOTE, { text: 'FIXTURE: changed, not added.' }));
  assert.match(blind().stdout, /^2 items\./);
  assert.equal(sheets(1).length, 6, 'two cards of one note, three runs each');

  put('scenarios/new-1.json', itemWith(NOTE, { id: 'new-1', text: 'FIXTURE: reworded.' }));
  const again = blind().stdout;
  assert.match(again, /^1 items are on an earlier sheet as they are now: left out\n1 items\./);
  assert.match(blind().stdout, /^2 items are on an earlier sheet[^]*nothing to put on a sheet/);
});

test('named items go on a sheet whether they are new or not; an unknown id is refused', () => {
  assert.match(blind('fixture-fork', 'fixture-story').stdout, /^2 items\./);
  const refused = blind('fixture-fork', 'no-such-card');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /no card or episode has the id no-such-card/);
});

test('the runs’ answers are reported, and missing ones named', () => {
  const [, number] = /blind report (\d+)/.exec(blind('fixture-price').stdout) ?? [];
  const folder = join(repository, 'blind', number ?? '');
  const waiting = blind('report', number ?? '');
  assert.equal(waiting.status, 1);
  assert.match(waiting.stderr, /sheet-1-run-3\.answers\.json is not there yet/);

  for (const run of [1, 2, 3]) {
    const sheet = readFileSync(join(folder, `sheet-1-run-${run}.md`), 'utf8');
    const first = /^(\d)\. The first$/m.exec(sheet)?.[1];
    writeFileSync(
      join(folder, `sheet-1-run-${run}.answers.json`),
      JSON.stringify([{ item: 1, answer: Number(first), weighing: 1 }]),
    );
  }
  const done = blind('report');
  assert.equal(done.status, 0, done.stderr);
  assert.match(done.stdout, /"runs": \["first","first","first"\]/);
  assert.match(done.stdout, /1 of 1 items are as the key/);
  assert.equal(blind('report', '99').status, 1);
});

test('direct readers get what the branch adds once, their verdicts are reported, and a shift is refused', () => {
  assert.match(blind('direct').stdout, /^2 items\./);
  assert.match(
    blind('direct').stdout,
    /^2 items are on an earlier sheet[^]*nothing to put on a sheet/,
  );
  const waiting = blind('direct', 'report');
  assert.equal(waiting.status, 1);
  assert.match(waiting.stderr, /cards-1-reader-1\.answers\.json is not there yet/);

  writeFileSync(
    join(repository, 'blind', 'direct-1', 'cards-1-reader-1.answers.json'),
    JSON.stringify([1, 2].map((card) => ({ card, verdict: 0, quote: '' }))),
  );
  const done = blind('direct', 'report');
  assert.equal(done.status, 0, done.stderr);
  assert.match(done.stdout, /^2 of 2 items were flagged by nobody/);

  assert.match(blind('direct', '--readers', '2', 'fixture-fork').stdout, /reader-2\.md/);
  assert.match(
    blind('direct', 'fixture-shift').stderr,
    /not a kind for these sheets: fixture-shift/,
  );
  assert.match(blind('direct', '--readers', 'two').stderr, /--readers takes a number/);

  rmSync(join(repository, 'blind', 'direct-1'), { recursive: true });
  const next = blind('direct', 'fixture-note').stdout;
  assert.match(next, /direct-3/, 'after a deleted batch, no other one is written over');
});

test('the counts are over what the branch adds, the named cards, or all of them', () => {
  assert.match(blind('count').stdout, /^2 cards: note 2$/m);
  assert.match(blind('count', 'fixture-fork').stdout, /^1 cards: fork 1$/m);
  assert.match(blind('count', '--all').stdout, /^16 cards: /m);
});

test('content that can’t be read is refused with the file and the reason', () => {
  put('scenarios/new-2.json', { id: 'new-2' });
  const result = blind();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /content\/scenarios\/new-2\.json/);
  put('scenarios/new-2.json', Object.values(cardsOf(NOTE, 'new', 2))[1]);
});
