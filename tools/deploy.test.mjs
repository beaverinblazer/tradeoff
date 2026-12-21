// The deploy script's rules, run in a scratch repository with a stand-in for pnpm.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('deploy.sh', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-deploy-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const clone = join(scratch, 'clone');
const worktree = join(scratch, 'worktree');
const seen = join(scratch, 'seen');
const git = (...args) => execFileSync('git', args, { stdio: 'ignore' });
git('init', '-b', 'main', clone);
writeFileSync(join(clone, '.gitignore'), 'dist/\n');
git('-C', clone, 'add', '.gitignore');
git('-C', clone, '-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-m', 'x');
git('-C', clone, 'checkout', '-b', 'other');
git('-C', clone, 'worktree', 'add', worktree, 'main');
// Every call is logged with the token it saw; a call whose arguments are FAIL_ON fails.
writeFileSync(
  join(scratch, 'pnpm'),
  `#!/bin/sh\necho "$* [$CLOUDFLARE_API_TOKEN $CLOUDFLARE_ACCOUNT_ID]" >> "${seen}"\n[ "$*" != "$FAIL_ON" ]\n`,
);
chmodSync(join(scratch, 'pnpm'), 0o755);

const BUILD = '--filter @tradeoff/app build';
const SITE_CHECK = 'exec node tools/check-site.mjs';
const PUBLISH = 'exec wrangler pages deploy app/dist --project-name tradeoffapp --branch main';
const calls = () => (existsSync(seen) ? readFileSync(seen, 'utf8').trim().split('\n') : []);

function deploy(cwd = worktree, failOn = '') {
  rmSync(seen, { force: true });
  const env = { ...process.env, PATH: `${scratch}:${process.env.PATH}`, FAIL_ON: failOn };
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  return spawnSync('sh', [script], { cwd, env, encoding: 'utf8' });
}

test("deploy from a worktree reads the clone's .env, builds, checks the build, publishes app/dist as main and prints no token", () => {
  writeFileSync(
    join(clone, '.env'),
    'CLOUDFLARE_API_TOKEN="fake-token"\nexport CLOUDFLARE_ACCOUNT_ID=fake-account\n',
  );
  const run = deploy();
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(calls(), [
    `${BUILD} [ ]`,
    `${SITE_CHECK} [ ]`,
    `${PUBLISH} [fake-token fake-account]`,
  ]);
  assert.doesNotMatch(run.stdout + run.stderr, /fake-token/);
});

test('deploy hides a token the caller had exported from the build', () => {
  const env = {
    ...process.env,
    PATH: `${scratch}:${process.env.PATH}`,
    CLOUDFLARE_API_TOKEN: 'caller-token',
  };
  rmSync(seen, { force: true });
  const run = spawnSync('sh', [script], { cwd: worktree, env, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(calls()[0], `${BUILD} [ ]`);
});

test('deploy publishes nothing when the build fails', () => {
  const run = deploy(worktree, BUILD);
  assert.equal(run.status, 1);
  assert.deepEqual(calls(), [`${BUILD} [ ]`]);
});

test('deploy publishes nothing when the site check refuses the build', () => {
  const run = deploy(worktree, SITE_CHECK);
  assert.equal(run.status, 1);
  assert.deepEqual(calls(), [`${BUILD} [ ]`, `${SITE_CHECK} [ ]`]);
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

test('deploy refuses a branch other than main and publishes nothing', () => {
  const run = deploy(clone);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /on other, deploy from main/);
  assert.deepEqual(calls(), []);
});

test('deploy refuses a dirty checkout and publishes nothing', () => {
  writeFileSync(join(worktree, 'stray.html'), 'x');
  const run = deploy();
  rmSync(join(worktree, 'stray.html'));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /uncommitted changes[\s\S]*stray\.html/);
  assert.deepEqual(calls(), []);
});
