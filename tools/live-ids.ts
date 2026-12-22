// Writes the list of the ids that are online, tools/content/live-ids.json, from content/ (or the folder
// given). With --check it only says whether the list has them all, which a deploy asks for.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readContent } from './content/content.ts';
import { idsOf, liveProblems, LiveIds, notListed } from './content/live.ts';
import { loadContent } from './content/load.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const args = process.argv.slice(2);
const [dir = here('../content'), list = here('content/live-ids.json')] = args.filter(
  (arg) => arg !== '--check',
);

const fail = (text: string) => {
  console.error(text);
  process.exitCode = 1;
};

const content = readContent(loadContent(dir));
if ('problems' in content) fail('the content has problems: ./tradeoff check:content');
else {
  const now = idsOf(content);
  const live = existsSync(list) ? LiveIds.parse(JSON.parse(readFileSync(list, 'utf8'))) : {};
  const missing = notListed(now, live);
  if (args.includes('--check')) {
    if (missing.length > 0) {
      fail(
        `not in tools/content/live-ids.json, and about to go online: ${missing.slice(0, 3).join(', ')}` +
          `${missing.length > 3 ? ` and ${missing.length - 3} more` : ''}. ` +
          'Run ./tradeoff live-ids, commit the list and push it',
      );
    }
  } else if (liveProblems(now, live).length > 0) {
    fail('something that is online is missing or changed: ./tradeoff check:content');
  } else {
    writeFileSync(list, `${JSON.stringify(now, null, 2)}\n`);
    console.log(`${Object.keys(now).length} ids, ${missing.length} of them new`);
  }
}
