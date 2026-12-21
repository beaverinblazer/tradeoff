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
mkdirSync(join(worktree, 'app/dist'), { recursive: true });
writeFileSync(join(worktree, 'app/dist/index.html'), 'built');
writeFileSync(
  join(scratch, 'pnpm'),
  `#!/bin/sh\necho "$@ $CLOUDFLARE_API_TOKEN $CLOUDFLARE_ACCOUNT_ID" > "${seen}"\n`,
);
chmodSync(join(scratch, 'pnpm'), 0o755);

function deploy(cwd = worktree) {
  const env = { ...process.env, PATH: `${scratch}:${process.env.PATH}` };
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  return spawnSync('sh', [script], { cwd, env, encoding: 'utf8' });
}

test("deploy from a worktree reads the clone's .env, publishes app/dist as main and prints no token", () => {
  writeFileSync(
    join(clone, '.env'),
    'CLOUDFLARE_API_TOKEN="fake-token"\nexport CLOUDFLARE_ACCOUNT_ID=fake-account\n',
  );
  const run = deploy();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(
    readFileSync(seen, 'utf8').trim(),
    'exec wrangler pages deploy app/dist --project-name tradeoffapp --branch main fake-token fake-account',
  );
  assert.doesNotMatch(run.stdout + run.stderr, /fake-token/);
});

test('deploy stops when a value is missing', () => {
  writeFileSync(join(clone, '.env'), 'CLOUDFLARE_API_TOKEN=fake-token\n');
  const run = deploy();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /CLOUDFLARE_ACCOUNT_ID is missing/);
  assert.doesNotMatch(run.stdout + run.stderr, /fake-token/);
});

test('deploy stops when the clone has no .env', () => {
  rmSync(join(clone, '.env'), { force: true });
  const run = deploy();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /deploy: no .*\.env/);
});

test('deploy refuses a branch other than main and publishes nothing', () => {
  rmSync(seen, { force: true });
  const run = deploy(clone);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /on other, deploy from main/);
  assert.ok(!existsSync(seen));
});

test('deploy refuses a dirty checkout and publishes nothing', () => {
  rmSync(seen, { force: true });
  writeFileSync(join(worktree, 'stray.html'), 'x');
  const run = deploy();
  rmSync(join(worktree, 'stray.html'));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /uncommitted changes[\s\S]*stray\.html/);
  assert.ok(!existsSync(seen));
});

test('deploy refuses when there is no build and publishes nothing', () => {
  rmSync(seen, { force: true });
  rmSync(join(worktree, 'app/dist'), { recursive: true });
  const run = deploy();
  mkdirSync(join(worktree, 'app/dist'));
  writeFileSync(join(worktree, 'app/dist/index.html'), 'built');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /no app\/dist\/index\.html, build first/);
  assert.ok(!existsSync(seen));
});
