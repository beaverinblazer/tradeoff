// Fails when content/ holds anything that must not ship, or lacks what is online. Another folder can be
// given, and with it a list of the ids that are online.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contentProblems } from './content/check.ts';
import { LiveIds } from './content/live.ts';
import { loadContent } from './content/load.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const [dir, list] =
  process.argv.length > 2
    ? process.argv.slice(2)
    : [here('../content'), here('content/live-ids.json')];
const now = new Date();
const two = (n: number) => String(n).padStart(2, '0');
const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;

const live = list === undefined ? {} : LiveIds.parse(JSON.parse(readFileSync(list, 'utf8')));
const files = loadContent(dir ?? '');
const problems = contentProblems(files, today, live);
for (const { file, at, reason } of problems) {
  console.error(`content/${file}: ${at === undefined ? '' : `${at}: `}${reason}`);
}
if (problems.length > 0) process.exitCode = 1;
else {
  const online = Object.keys(live).length;
  const compared = online > 0 ? `, with all ${online} ids that are online` : '';
  console.log(`content is fit to ship: ${files.length} files${compared}`);
}
