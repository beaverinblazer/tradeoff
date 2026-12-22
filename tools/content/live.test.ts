// What is online stays, under the id a learner's progress has it by.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contentProblems } from './check.ts';
import { readContent } from './content.ts';
import { type Changes, type FixturePath, TODAY, filesWith, itemWith } from './fixture.ts';
import { LiveIds, idsOf } from './live.ts';

function idsIn(files = filesWith()): LiveIds {
  const content = readContent(files);
  assert.ok(!('problems' in content));
  return idsOf(content);
}
const LIVE = idsIn();

/** What the check says once the fixture is online and some of its files have changed. */
const problems = (others: Record<string, unknown>) =>
  contentProblems(filesWith(others), TODAY, LIVE).filter(({ reason }) =>
    reason.includes('is online as'),
  );
const changed = (path: FixturePath, changes: Changes) =>
  problems({ [path]: itemWith(path, changes) }).map(({ file, reason }) => `${file} ${reason}`);

test('content that is all online is fit to ship, also with new items, new text and new places', () => {
  const note = 'scenarios/fixture-note.json';
  const outage = 'episodes/fixture-outage.json';
  const files = filesWith({
    'scenarios/one-more.json': itemWith(note, { id: 'one-more' }),
    [note]: itemWith(note, { text: 'FIXTURE: another text.' }),
    [outage]: itemWith(outage, { title: 'FIXTURE: another title', place: 7 }),
  });
  assert.deepEqual(contentProblems(files, TODAY, LIVE), []);
});

test('a scenario, episode, note, decision or session that was online must not go away', () => {
  const paths = {
    'scenarios/fixture-fork.json': 'scenarios/fixture-fork',
    'episodes/fixture-outage.json': 'episodes/fixture-outage',
    'notes/fixture-topic.json': 'notes/fixture-topic',
    'decisions/14-fixture.json': 'decisions/14',
    'sessions/fixture-boss.json': 'sessions/1',
  };
  for (const [path, id] of Object.entries(paths)) {
    const [found] = problems({ [path]: undefined });
    assert.equal(found?.file, id);
    assert.match(found.reason, /bring it back under this id.*add a new one beside it$/);
  }
  assert.equal(contentProblems([], TODAY, LIVE).length, Object.keys(LIVE).length);
});

test('a new name for something that was online is refused under its old one', () => {
  const path = 'episodes/fixture-story.json';
  const found = problems({
    [path]: undefined,
    'episodes/new-name.json': itemWith(path, { id: 'new-name' }),
  });
  assert.deepEqual(
    found.map(({ file }) => file),
    ['episodes/fixture-story'],
  );
});

test('an id that was online must not come to mean something else', () => {
  const now = (text: string) => new RegExp(`but here it is ${text}: make it again what it was`);
  const [topic] = changed('scenarios/fixture-price.json', { decision: 14 });
  assert.match(topic ?? '', now('a price of decision 14'));
  const [kind] = problems({
    'scenarios/fixture-price.json': itemWith('scenarios/fixture-note.json', {
      id: 'fixture-price',
    }),
  });
  assert.match(kind?.reason ?? '', now('a card of note fixture-topic'));
  const [episode] = changed('episodes/fixture-story.json', { 'ladder.decision': 14 });
  assert.match(episode ?? '', now('an episode about decision 14'));
  const [session] = changed('sessions/fixture-drill.json', { number: 2 });
  assert.match(session ?? '', /^sessions\/2 .*online as fixture-mock, a mock-review/);
  const [decision] = problems({
    'decisions/14-fixture.json': undefined,
    'decisions/14-other-words.json': itemWith('decisions/14-fixture.json'),
  });
  assert.match(decision?.reason ?? '', now('other-words'));
  const [control] = changed('decisions/14-fixture.json', { unit: 3 });
  assert.match(control ?? '', now('fixture, a control'));
});

test('a question of the tests must not become practice, nor practice a question of the tests', () => {
  const { weekZero } = (itemWith('course.json') as { tests: { weekZero: string[] } }).tests;
  const other = weekZero.map((id) => (id === 'fixture-test-13' ? 'fixture-price' : id));
  const found = problems({
    'course.json': itemWith('course.json', { 'tests.weekZero': other, 'tests.final': other }),
  });
  assert.deepEqual(
    found.map(({ file }) => file),
    ['scenarios/fixture-price', 'scenarios/fixture-test-13'],
  );
});

const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-live-'));
after(() => {
  rmSync(scratch, { recursive: true, force: true });
});
const tool = (name: string, ...args: string[]) =>
  spawnSync(process.execPath, [fileURLToPath(new URL(`../${name}`, import.meta.url)), ...args], {
    encoding: 'utf8',
  });

test('the list is written before a deploy, which is refused without it, and then holds', () => {
  const list = join(scratch, 'live-ids.json');
  const put = (path: string, text: string) => {
    const file = join(scratch, 'content', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  const dir = join(scratch, 'content');
  for (const { path, text } of filesWith()) put(path, text);

  const early = tool('live-ids.ts', '--check', dir, list);
  assert.equal(early.status, 1);
  assert.match(early.stderr, /Run \.\/tradeoff live-ids, commit the list/);
  assert.equal(tool('live-ids.ts', dir, list).status, 0);
  assert.deepEqual(JSON.parse(readFileSync(list, 'utf8')), LIVE);
  assert.equal(tool('live-ids.ts', '--check', dir, list).status, 0);
  assert.equal(tool('check-content.ts', dir, list).status, 0);

  rmSync(join(dir, 'scenarios/fixture-fork.json'));
  const gone = tool('check-content.ts', dir, list);
  assert.equal(gone.status, 1);
  assert.match(
    gone.stderr,
    /^content\/scenarios\/fixture-fork: is online as a fork of decision 13/m,
  );
  assert.equal(tool('live-ids.ts', dir, list).status, 1, 'an id that went away stays in the list');
  assert.deepEqual(JSON.parse(readFileSync(list, 'utf8')), LIVE);
});

test('the check of content/ compares it with the list, without being told to', () => {
  const list = LiveIds.parse(
    JSON.parse(readFileSync(new URL('./live-ids.json', import.meta.url), 'utf8')),
  );
  const count = Object.keys(list).length;
  assert.ok(count > 0);
  const { stdout, stderr } = tool('check-content.ts');
  assert.match(stdout, new RegExp(`, with all ${count} ids that are online$`, 'm'), stderr);
});
