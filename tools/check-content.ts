// Fails when content/ (or the folder given) holds anything that must not ship.
import { fileURLToPath } from 'node:url';
import { contentProblems } from './content/check.ts';
import { loadContent } from './content/load.ts';

const dir = process.argv[2] ?? fileURLToPath(new URL('../content', import.meta.url));
const now = new Date();
const two = (n: number) => String(n).padStart(2, '0');
const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;

const files = loadContent(dir);
const problems = contentProblems(files, today);
for (const { file, at, reason } of problems) {
  console.error(`content/${file}: ${at === undefined ? '' : `${at}: `}${reason}`);
}
if (problems.length > 0) process.exitCode = 1;
else console.log(`content is fit to ship: ${files.length} files`);
