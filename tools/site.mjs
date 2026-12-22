// What a build must hold to be published: its pages are there, nothing else is, nothing in it is
// made up, and the device test page is the committed file, byte for byte.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DEVICE_TEST = 'device-test/index.html';

// Every file the site may hold. A later issue that adds a kind of file (a manifest, icons, a
// service worker) adds its pattern here, on purpose; anything else, such as a stray .DS_Store, a
// source map or a test file left in app/public, is refused.
export const ALLOWED = [
  /^index\.html$/,
  // The commit the build was made from, written by the deploy.
  /^version\.txt$/,
  /^device-test\/index\.html$/,
  // Bundled assets, named by their contents.
  /^assets\/[\w.-]+-[\w-]{8}\.(js|css)$/,
];

/** Every made-up item says so in its text. */
const MADE_UP = 'FIXTURE';

const filesIn = (dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => statSync(join(dir, f)).isFile())
    .map((f) => relative(dir, join(dir, f)).split(sep).join('/'))
    .sort();

/** Why `site` (a built app) must not be published, as lines; none for a good one. */
export function siteProblems(site, publicDir) {
  const problems = [];
  for (const file of ['index.html', DEVICE_TEST]) {
    if (!existsSync(join(site, file))) problems.push(`missing: ${file}`);
  }
  for (const file of filesIn(site)) {
    if (!ALLOWED.some((pattern) => pattern.test(file))) problems.push(`unexpected: ${file}`);
    if (file.startsWith('assets/') && readFileSync(join(site, file), 'utf8').includes(MADE_UP)) {
      problems.push(`${file} holds made-up content, which is only for tests and the dev server`);
    }
  }
  if (existsSync(join(site, DEVICE_TEST))) {
    const built = readFileSync(join(site, DEVICE_TEST));
    const source = readFileSync(join(publicDir, DEVICE_TEST));
    if (!built.equals(source)) problems.push(`${DEVICE_TEST} differs from app/public`);
  }
  return problems;
}
