// The deploy script's rules, run in a scratch repository with stand-ins for every command that
// would check, build or reach the network: ./tradeoff, pnpm, curl and sleep.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('deploy.sh', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-deploy-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const origin = join(scratch, 'origin.git');
const clone = join(scratch, 'clone');
const worktree = join(scratch, 'worktree');
const seen = join(scratch, 'seen');
const git = (...args) => execFileSync('git', args, { stdio: 'ignore' });
git('init', '--bare', '-b', 'main', origin);
git('init', '-b', 'main', clone);
const commit = (dir, ...args) =>
  git('-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', ...args);
// A stand-in: a script that logs how it was called, with the token it saw, then does `body`.
const standIn = (path, name, body) => {
  writeFileSync(
    path,
    `#!/bin/sh\necho "${name}$* [$CLOUDFLARE_API_TOKEN $CLOUDFLARE_ACCOUNT_ID]" >> "${seen}"\n${body}\n`,
  );
  chmodSync(path, 0o755);
};
// Fails when its arguments are FAIL_ON; the build makes a small app/dist.
standIn(
  join(scratch, 'pnpm'),
  '',
  `[ "$*" != "$FAIL_ON" ] || exit 1
case "$*" in *build) eval "$DURING_BUILD"; mkdir -p app/dist/assets; echo app > app/dist/index.html; echo js > app/dist/assets/a.js ;; esac`,
);
// The live site: it serves the build's version from the LIVE_FROMth request on; before that the
// first request fails and the later ones get another page.
standIn(
  join(scratch, 'curl'),
  'curl ',
  `n=$(grep -c '^curl ' "${seen}")
if [ "$n" -ge "\${LIVE_FROM:-1}" ]; then cat app/dist/version.txt
elif [ "$n" -eq 1 ]; then exit 22
else echo '<p>old</p>'; fi`,
);
standIn(join(scratch, 'sleep'), 'sleep ', '');
standIn(join(clone, 'tradeoff'), 'tradeoff ', '[ "$*" != "$FAIL_ON" ]');
writeFileSync(join(clone, '.gitignore'), 'dist/\n');
git('-C', clone, 'add', '.gitignore', 'tradeoff');
commit(clone, '-m', 'the joined commit');
git('-C', clone, 'remote', 'add', 'origin', origin);
git('-C', clone, 'push', 'origin', 'main');
git('-C', clone, 'checkout', '-b', 'other');
git('-C', clone, 'worktree', 'add', worktree, 'main');

const head = () =>
  execFileSync('git', ['-C', worktree, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const IDS = 'exec node tools/live-ids.ts --check';
const CHECK = 'tradeoff check';
const BUILD = '--filter @tradeoff/app build';
const SITE_CHECK = 'exec node tools/check-site.mjs';
const PUBLISH = 'exec wrangler pages deploy app/dist --project-name tradeoffapp --branch main';
const asked = () => `curl -fsS --max-time 10 https://tradeoffapp.pages.dev/version.txt?${head()}`;
const calls = () => (existsSync(seen) ? readFileSync(seen, 'utf8').trim().split('\n') : []);
const blind = (lines) => lines.map((line) => `${line} [ ]`);

function deploy({ cwd = worktree, args = [], env = {} } = {}) {
  rmSync(seen, { force: true });
  const inherited = { ...process.env };
  delete inherited.CLOUDFLARE_API_TOKEN;
  delete inherited.CLOUDFLARE_ACCOUNT_ID;
  delete inherited.PAGES_PROJECT;
  return spawnSync('sh', [script, ...args], {
    cwd,
    env: { ...inherited, PATH: `${scratch}:${process.env.PATH}`, ...env },
    encoding: 'utf8',
  });
}
const failOn = (step) => ({ env: { FAIL_ON: step } });
const writeEnv = () =>
  writeFileSync(
    join(clone, '.env'),
    'CLOUDFLARE_API_TOKEN="fake-token"\nexport CLOUDFLARE_ACCOUNT_ID=fake-account\n',
  );

test("deploy from a worktree reads the clone's .env, checks, builds, publishes app/dist as main, asks the live site and prints no token", () => {
  writeEnv();
  const run = deploy();
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(calls(), [
    ...blind([IDS, CHECK, BUILD, SITE_CHECK]),
    `${PUBLISH} [fake-token fake-account]`,
    ...blind([asked()]),
  ]);
  assert.doesNotMatch(run.stdout + run.stderr, /fake-token|fake-account/);
});

test('the published build holds the commit it was made from', () => {
  writeEnv();
  assert.equal(deploy().status, 0);
  assert.equal(readFileSync(join(worktree, 'app/dist/version.txt'), 'utf8'), `${head()}\n`);
});

test('deploy hides a token the caller had exported from the checks, the build and the live check', () => {
  writeEnv();
  const run = deploy({ env: { CLOUDFLARE_API_TOKEN: 'caller-token' } });
  assert.equal(run.status, 0, run.stderr);
  const blindTo = calls().filter((line) => !line.startsWith('exec wrangler'));
  assert.deepEqual(blindTo, blind([IDS, CHECK, BUILD, SITE_CHECK, asked()]));
});

test('deploy sends nothing when the checks fail', () => {
  writeEnv();
  const run = deploy(failOn('check'));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /checks failed/);
  assert.deepEqual(calls(), blind([IDS, CHECK]));
});

test('deploy sends nothing when an id is not in the list of those that are online', () => {
  writeEnv();
  const run = deploy(failOn(IDS));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /list of ids is not up to date/);
  assert.deepEqual(calls(), blind([IDS]));
});

test('deploy publishes nothing when the build fails', () => {
  writeEnv();
  const run = deploy(failOn(BUILD));
  assert.equal(run.status, 1);
  assert.deepEqual(calls(), blind([IDS, CHECK, BUILD]));
});

test('deploy publishes nothing when the site check refuses the build', () => {
  writeEnv();
  const run = deploy(failOn(SITE_CHECK));
  assert.equal(run.status, 1);
  assert.deepEqual(calls(), blind([IDS, CHECK, BUILD, SITE_CHECK]));
});

test('a failed upload fails the deploy, without asking the live site', () => {
  writeEnv();
  const run = deploy(failOn(PUBLISH));
  assert.equal(run.status, 1);
  assert.equal(calls().length, 5);
});

test('deploy waits and asks again until the live site serves the new version', () => {
  writeEnv();
  const run = deploy({ env: { LIVE_FROM: '3' } });
  assert.equal(run.status, 0, run.stderr);
  const wait = 'sleep 6';
  assert.deepEqual(calls().slice(5), blind([asked(), wait, asked(), wait, asked()]));
});

test('deploy fails loudly after ten tries when the live site never serves the new version', () => {
  writeEnv();
  const run = deploy({ env: { LIVE_FROM: '99' } });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /SENT, BUT NOT SEEN LIVE: https:\/\/tradeoffapp\.pages\.dev/);
  assert.equal(calls().filter((line) => line.startsWith('curl ')).length, 10);
  assert.match(run.stderr, /last served: <p>old<\/p>\n[\s\S]*again is safe/);
});

test('a dry run needs no .env, checks and builds, shows the commit and the files, and sends nothing', () => {
  rmSync(join(clone, '.env'), { force: true });
  const run = deploy({ args: ['--dry-run'] });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(calls(), blind([IDS, CHECK, BUILD, SITE_CHECK]));
  assert.ok(run.stdout.includes(`commit: ${head()} the joined commit\n`), run.stdout);
  assert.match(run.stdout, /files:\n {2}assets\/a\.js\n {2}index\.html\n {2}version\.txt\n/);
  assert.match(run.stdout, /nothing sent/);
});

test('a dry run fails when the checks fail', () => {
  const run = deploy({ args: ['--dry-run'], ...failOn('check') });
  assert.equal(run.status, 1);
  assert.doesNotMatch(run.stdout, /files:/);
});

test('a mistyped or extra argument is refused, so that it never publishes', () => {
  writeEnv();
  for (const args of [['--dryrun'], ['-n'], ['--dry-run', 'x'], ['']]) {
    const run = deploy({ args });
    assert.equal(run.status, 1, args.join(' '));
    assert.match(run.stderr, /unknown arguments/);
    assert.deepEqual(calls(), []);
  }
});

test('deploy stops when a value is missing', () => {
  writeFileSync(join(clone, '.env'), 'CLOUDFLARE_API_TOKEN=fake-token\n');
  const run = deploy();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /CLOUDFLARE_ACCOUNT_ID is missing/);
  assert.deepEqual(calls(), []);
  assert.doesNotMatch(run.stdout + run.stderr, /fake-token/);
});

test('deploy stops when the clone has no .env', () => {
  rmSync(join(clone, '.env'), { force: true });
  const run = deploy();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /deploy: no .*\.env/);
  assert.deepEqual(calls(), []);
});

test('deploy refuses a branch other than main and sends nothing', () => {
  const run = deploy({ cwd: clone });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /on other, deploy from main/);
  assert.deepEqual(calls(), []);
});

test('deploy refuses a dirty checkout and sends nothing', () => {
  writeFileSync(join(worktree, 'stray.html'), 'x');
  const run = deploy();
  rmSync(join(worktree, 'stray.html'));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /uncommitted changes[\s\S]*stray\.html/);
  assert.deepEqual(calls(), []);
});

test('deploy refuses an untracked file even when git is set to hide them', () => {
  writeEnv();
  git('-C', clone, 'config', 'status.showUntrackedFiles', 'no');
  writeFileSync(join(worktree, 'stray.html'), 'x');
  const run = deploy();
  rmSync(join(worktree, 'stray.html'));
  git('-C', clone, 'config', '--unset', 'status.showUntrackedFiles');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /uncommitted changes[\s\S]*stray\.html/);
  assert.deepEqual(calls(), []);
});

const COMMIT = 'git -c user.name=t -c user.email=t@example.test commit -q --allow-empty -m later';
for (const [change, during, refusal] of [
  ['a file is edited', 'echo edited >> .gitignore', /uncommitted changes/],
  ['the branch is switched', 'git checkout -q -b elsewhere', /on elsewhere, deploy from main/],
  ['main gets another commit', COMMIT, /main moved during the deploy/],
]) {
  test(`deploy uploads nothing when ${change} while it checks and builds`, () => {
    writeEnv();
    const joined = head();
    const run = deploy({ env: { DURING_BUILD: during } });
    git('-C', worktree, 'checkout', '-f', 'main');
    git('-C', worktree, 'reset', '--hard', joined);
    spawnSync('git', ['-C', worktree, 'branch', '-D', 'elsewhere']);
    assert.equal(run.status, 1);
    assert.match(run.stderr, refusal);
    assert.deepEqual(calls(), blind([IDS, CHECK, BUILD, SITE_CHECK]));
  });
}

test('deploy refuses a main that origin does not have, or has moved past, and sends nothing', () => {
  writeEnv();
  const joined = head();
  commit(worktree, '--allow-empty', '-m', 'not joined');
  const ahead = deploy();
  git('-C', worktree, 'push', 'origin', 'main');
  git('-C', worktree, 'reset', '--hard', joined);
  const behind = deploy();
  git('-C', worktree, 'push', '--force', 'origin', 'main');
  for (const run of [ahead, behind]) {
    assert.equal(run.status, 1);
    assert.match(run.stderr, /differs from origin\/main/);
  }
  assert.deepEqual(calls(), []);
});

test('deploy sends nothing when origin cannot be read', () => {
  git('-C', clone, 'remote', 'set-url', 'origin', join(scratch, 'gone.git'));
  const run = deploy();
  git('-C', clone, 'remote', 'set-url', 'origin', origin);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /cannot read main on origin/);
  assert.deepEqual(calls(), []);
});
