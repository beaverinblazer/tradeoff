// Plays an update before it is deployed: a learner begins in one release, the next one takes its
// place at the same address, and nothing of theirs may be gone. Each release is built from its commit.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pause, serve, startChrome } from './chrome.mjs';
import { changedIn, savedBy } from './saved.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const LIVE = 'https://tradeoff.beaverinblazer.site/version.txt';

const git = (...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

/** The commit it names. The live one may be gone from here, once the history was written anew. */
function commitOf(name) {
  try {
    return git('rev-parse', '--verify', '--end-of-options', `${name}^{commit}`);
  } catch {
    console.error(`No commit ${name} here. Name one to begin at: ./tradeoff replay <commit>`);
    process.exit(1);
  }
}

/** Builds a commit in a clone of its own, so that this checkout stays as it is. */
function built(commit, folder) {
  const run = (command, ...args) =>
    execFileSync(command, args, { cwd: folder, stdio: ['ignore', 'ignore', 'inherit'] });
  git('clone', '--quiet', '--shared', '--no-checkout', root, folder);
  run('git', 'checkout', '--quiet', commit);
  run('pnpm', 'install', '--frozen-lockfile', '--silent');
  run('pnpm', '--silent', '--filter', '@tradeoff/app', 'build', '--logLevel', 'error');
  return join(folder, 'app/dist');
}

const VERSION = `document.querySelector('meta[name="version"]')?.content`;
const NAME = `document.querySelector('meta[name="version-name"]')?.content`;
const IS_TODAY = `document.querySelector('.day h2') !== null`;

/** One step of a learner: picks the first of what is asked, else presses the button that leads on. */
const STEP = `(() => {
  const main = document.querySelector('main');
  const groups = Map.groupBy(main.querySelectorAll('input[type=radio]:not(:disabled)'), (one) => one.name);
  const open = [...groups.values()].find((all) => !all.some((one) => one.checked));
  if (open) return open[0].click();
  const buttons = [...main.querySelectorAll('.card button')].filter(
    (one) => !one.disabled && one.getAttribute('aria-disabled') !== 'true' && !one.closest('.report'),
  );
  (buttons.find((one) => one.matches('.main')) ?? buttons.at(-1))?.click();
})()`;

/** Goes to a screen, and does things there until `isDone`. */
async function learn(tab, hash, isDone) {
  await tab.run(`location.hash = '${hash}'`);
  for (let i = 0; i < 40; i++) {
    await pause(150);
    if (await isDone()) return;
    await tab.run(STEP);
  }
  throw new Error(`the made-up learner got nowhere at ${hash}`);
}

/** Plays it, says what happened, and returns what is wrong. */
async function play(from, to) {
  const site = await serve(from);
  const chrome = await startChrome();
  try {
    const tab = await chrome.tab();
    const saved = () => tab.run(savedBy);
    await tab.open(site.url);
    await tab.until(IS_TODAY);
    await tab.until('navigator.serviceWorker.controller !== null');
    const old = await tab.run(VERSION);
    const canOpen = (await tab.run(NAME)) !== undefined;
    await learn(tab, '#/test/first', async () => (await saved()).log.answers.length === 2);
    await learn(tab, '#/day', async () => (await saved()).small['tradeoff-episode'] !== undefined);
    const before = await saved();

    site.folder = to;
    // Chrome looks for no new worker in the first seconds of another one.
    await pause(2_500);
    await tab.open(`${site.url}?again`);
    const isNew = `${VERSION} !== '${old}' && ${IS_TODAY}`;
    const problems = [];
    await tab.run(`location.hash = '#/today'`);
    if (await tab.until(isNew, 6_000)) console.log('The new version opened by itself.');
    else {
      if (canOpen) problems.push('the new version did not open by itself');
      await tab.run(`location.hash = '#/help'`);
      await pause(1_500);
      await tab.run(`location.hash = '#/today'`);
      if (!(await tab.until(isNew))) return [...problems, 'the new version did not open'];
      console.log('The new version opened at the next screen.');
    }
    console.log(`Version ${await tab.run(NAME)}`);
    await tab.until(`document.querySelector('.hero') !== null`);
    if (!(await tab.run(`/Go on/.test(document.querySelector('.hero').innerText)`))) {
      problems.push('Today does not go on with what is half done');
    }
    return [...problems, ...changedIn(before, await saved()), ...tab.problems];
  } finally {
    await chrome.close();
    site.close();
  }
}

const [from = (await (await fetch(LIVE)).text()).trim(), to = 'HEAD'] = process.argv.slice(2);
const commits = [from, to].map(commitOf);
if (commits[0] === commits[1]) throw new Error('both are the same commit: there is no update');
const folder = mkdtempSync(join(tmpdir(), 'tradeoff-replay-'));
try {
  console.log(
    `From ${commits.map((one) => git('log', '-1', '--format=%h %s', one)).join('\nto   ')}`,
  );
  const [old, next] = commits.map((commit, i) => built(commit, join(folder, String(i))));
  const problems = await play(old, next);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
  else console.log('Everything the learner had is still there.');
} finally {
  rmSync(folder, { recursive: true, force: true });
}
