// The blind runs of cards and exercises: writes the sheets, reads the answers back, counts.
//   ./tradeoff blind [id…]           sheets for these items, or for what the branch adds
//   ./tradeoff blind report [batch]  the runs' answers next to the keys (the newest batch)
//   ./tradeoff blind count [id…]     what the ten rules want counted (--all: the whole course)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import {
  Batch,
  NUMBERS_FILE,
  type Said,
  answersName,
  numbersOf,
  readAnswers,
  sheetName,
} from './blind/batch.ts';
import { countsText } from './blind/counts.ts';
import { type BlindItem, blindItems, withRuns } from './blind/items.ts';
import { judgeBatch, reportText } from './blind/report.ts';
import { RUNS, deal, fingerprint, placedFor, sheetText } from './blind/sheets.ts';
import { readContent } from './content/content.ts';
import { loadContent } from './content/load.ts';

/** Ignored by git: the sheets and the answers are of no use once the keys hold the runs. */
const FOLDER = 'blind';

class Refusal extends Error {}

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** The items whose files this branch adds, committed or not. */
function addedIds(): Set<string> {
  let base: string;
  try {
    base = git('merge-base', 'origin/main', 'HEAD');
  } catch {
    throw new Refusal('there is no origin/main to compare with: git fetch, or name the items');
  }
  const folders = ['content/scenarios', 'content/episodes'];
  const names = [
    git('diff', '--name-only', '--no-renames', '--diff-filter=A', base, '--', ...folders),
    git('ls-files', '--others', '--exclude-standard', '--', ...folders),
  ];
  return new Set(names.flatMap((list) => list.split('\n')).map((name) => basename(name, '.json')));
}

function allItems(): BlindItem[] {
  const content = readContent(loadContent('content').map(withRuns));
  if ('problems' in content) {
    const list = content.problems.map(
      ({ file, at, reason }) => `content/${file}: ${at === undefined ? '' : `${at}: `}${reason}`,
    );
    throw new Refusal(`the content can't be read yet:\n${list.join('\n')}`);
  }
  return blindItems(content);
}

function named(items: readonly BlindItem[], ids: readonly string[]): BlindItem[] {
  const unknown = ids.filter((id) => !items.some((item) => item.id === id));
  if (unknown.length > 0) throw new Refusal(`no card or episode has the id ${unknown.join(', ')}`);
  return items.filter(({ id }) => ids.includes(id));
}

const batches = (): number[] =>
  existsSync(FOLDER)
    ? readdirSync(FOLDER)
        .filter((name) => existsSync(join(FOLDER, name, NUMBERS_FILE)))
        .map(Number)
        .sort((a, b) => a - b)
    : [];

const readBatch = (number: number): Batch =>
  Batch.parse(JSON.parse(readFileSync(join(FOLDER, String(number), NUMBERS_FILE), 'utf8')));

function write(ids: readonly string[]) {
  const items = allItems();
  const earlier = batches();
  let chosen: BlindItem[];
  if (ids.length > 0) {
    chosen = named(items, ids);
  } else {
    const added = addedIds();
    const before = new Set(earlier.flatMap((n) => Object.entries(readBatch(n).shown).map(String)));
    const mine = items.filter(({ id }) => added.has(id));
    chosen = mine.filter((item) => !before.has(String([item.id, fingerprint(item)])));
    if (chosen.length < mine.length) {
      console.log(
        `${mine.length - chosen.length} items are on an earlier sheet as they are now: left out`,
      );
    }
  }
  if (chosen.length === 0) {
    console.log('nothing to put on a sheet: name items to run them again');
    return;
  }
  const number = (earlier.at(-1) ?? 0) + 1;
  const dir = join(FOLDER, String(number));
  mkdirSync(dir, { recursive: true });
  const sheets = deal(chosen).flatMap((dealt, i) =>
    RUNS.map((run) => {
      const placed = placedFor(dealt, `batch ${number}, run ${run}`);
      const numbers = numbersOf(i + 1, run, placed);
      const file = join(dir, `${sheetName(numbers)}.md`);
      writeFileSync(file, sheetText(placed, resolve(dir, answersName(numbers))));
      return { file, numbers };
    }),
  );
  const batch: Batch = {
    shown: Object.fromEntries(chosen.map((item) => [item.id, fingerprint(item)])),
    sheets: sheets.map(({ numbers }) => numbers),
  };
  writeFileSync(join(dir, NUMBERS_FILE), `${JSON.stringify(batch, null, 1)}\n`);
  console.log(`${chosen.length} items. Give each file to a fresh agent of its own:`);
  for (const { file } of sheets) console.log(`  ${resolve(file)}`);
  console.log(`Then: ./tradeoff blind report ${number}`);
}

function report([name]: readonly string[]) {
  const number = name === undefined ? batches().at(-1) : Number(name);
  if (number === undefined || !batches().includes(number)) {
    throw new Refusal(`there is no batch ${name ?? ''} in ${FOLDER}/`);
  }
  const batch = readBatch(number);
  const said: Said[] = [];
  const problems: string[] = [];
  for (const sheet of batch.sheets) {
    const file = join(FOLDER, String(number), answersName(sheet));
    if (!existsSync(file)) {
      problems.push(`${answersName(sheet)} is not there yet`);
      continue;
    }
    const read = readAnswers(sheet, readFileSync(file, 'utf8'));
    said.push(...read.said);
    problems.push(...read.problems);
  }
  console.log(reportText(judgeBatch(batch, allItems(), said)));
  if (problems.length > 0) throw new Refusal(problems.join('\n'));
}

function count(ids: readonly string[]) {
  const items = allItems();
  if (ids.includes('--all')) console.log(countsText(items));
  else if (ids.length > 0) console.log(countsText(named(items, ids)));
  else {
    const added = addedIds();
    console.log(countsText(items.filter(({ id }) => added.has(id))));
  }
}

const [first, ...rest] = process.argv.slice(2);
try {
  if (first === 'report') report(rest);
  else if (first === 'count') count(rest);
  else write(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
