// What a build must hold to be published: its pages are there, nothing else is, nothing in it is
// made up, and the device test page is the committed file, byte for byte.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DEVICE_TEST = 'device-test/index.html';

// Every file the site may hold. A change that adds a kind of file adds its pattern here, on purpose;
// anything else, such as a stray .DS_Store, a source map or a test file left in app/public, is
// refused.
export const ALLOWED = [
  /^index\.html$/,
  // The commit the build was made from, written by the deploy.
  /^version\.txt$/,
  /^device-test\/index\.html$/,
  // Bundled assets, named by their contents.
  /^assets\/[\w.-]+-[\w-]{8}\.(js|css)$/,
  // The app offline and on a home screen: its worker, its name and its icons.
  /^sw\.js$/,
  /^manifest\.webmanifest$/,
  /^icons\/[\w-]+\.(png|svg)$/,
];

/** What the worker must not keep a copy of, itself among them: these are always asked of the site. */
const NEVER_KEPT = /^(device-test\/|version\.txt$|sw\.js$)/;

/** Every made-up item says so in its text. */
const MADE_UP = 'FIXTURE';

const filesIn = (dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => statSync(join(dir, f)).isFile())
    .map((f) => relative(dir, join(dir, f)).split(sep).join('/'))
    .sort();

/** Why the worker would leave learners on an old version, or with one that is not whole. */
function workerProblems(site) {
  const worker = join(site, 'sw.js');
  // A site without it does not remove the one a browser has: that one would go on for good.
  if (!existsSync(worker)) return ['missing: sw.js, without which nobody gets a new version'];
  const code = readFileSync(worker, 'utf8');
  const [, json] = /^self\.release=(.*);\n/.exec(code) ?? [];
  if (json === undefined) return ['sw.js does not say what it is for'];
  const release = JSON.parse(json);
  // It is the one that removes itself.
  if (release === null) return [];
  const problems = [];
  const page = readFileSync(join(site, 'index.html'), 'utf8');
  if (!page.includes(`<meta name="version" content="${release.version}">`)) {
    problems.push('index.html does not name the version of sw.js');
  }
  const kept = filesIn(site).filter((file) => file !== 'index.html' && !NEVER_KEPT.test(file));
  for (const file of kept) {
    const hash = createHash('sha256')
      .update(readFileSync(join(site, file)))
      .digest('hex');
    if (release.files[`/${file}`] !== hash) problems.push(`sw.js has another ${file}, or none`);
  }
  for (const path of Object.keys(release.files)) {
    if (!kept.includes(path.slice(1))) problems.push(`sw.js wants ${path}, which must not be kept`);
  }
  return problems;
}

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
  if (existsSync(join(site, 'index.html'))) problems.push(...workerProblems(site));
  return problems;
}
