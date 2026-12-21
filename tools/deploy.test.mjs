// The deploy script's rules, run in a scratch repository with a stand-in for pnpm.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
git('init', clone);
git('-C', clone, '-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '--allow-empty', '-m', 'x');
git('-C', clone, 'worktree', 'add', worktree);
writeFileSync(join(scratch, 'pnpm'), `#!/bin/sh\necho "$@ $CLOUDFLARE_API_TOKEN $CLOUDFLARE_ACCOUNT_ID" > "${seen}"\n`);
chmodSync(join(scratch, 'pnpm'), 0o755);

function deploy() {
  const env = { ...process.env, PATH: `${scratch}:${process.env.PATH}` };
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  return spawnSync('sh', [script], { cwd: worktree, env, encoding: 'utf8' });
}

test("deploy from a worktree reads the clone's .env, publishes app/public as main and prints no token", () => {
  writeFileSync(join(clone, '.env'), 'CLOUDFLARE_API_TOKEN="fake-token"\nexport CLOUDFLARE_ACCOUNT_ID=fake-account\n');
  const run = deploy();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(
    readFileSync(seen, 'utf8').trim(),
    'exec wrangler pages deploy app/public --project-name tradeoffapp --branch main --commit-dirty=true fake-token fake-account',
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
