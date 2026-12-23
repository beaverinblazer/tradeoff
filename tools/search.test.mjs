// The rules for being found, each against the app's own page and files with one thing changed.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { searchProblems } from './search.mjs';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'tradeoff-search-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

let count = 0;
/** The site with one file changed; a change that changes nothing would test nothing. */
function site(file, change) {
  const dir = join(scratch, `site${count++}`);
  cpSync(at('app/public'), dir, { recursive: true });
  // As the build does: the script is a file of the site.
  const page = readFileSync(at('app/index.html'), 'utf8').replace('/src/main.tsx', '/assets/a.js');
  writeFileSync(join(dir, 'index.html'), page);
  if (file === undefined) return dir;
  const before = readFileSync(join(dir, file), 'latin1');
  const now = change(before);
  assert.notEqual(now, before, `${file} was not changed`);
  writeFileSync(join(dir, file), now, 'latin1');
  return dir;
}
const without = (file) => {
  const dir = site();
  rmSync(join(dir, file));
  return dir;
};
const swap = (from, to) => (text) => text.replaceAll(from, to);
const head = (more) => swap('</head>', `${more}</head>`);

/** Each change to the file is refused with such a line. */
function refuses(file, line, ...changes) {
  for (const change of changes) {
    const problems = searchProblems(site(file, change));
    assert.ok(
      problems.some((one) => line.test(one)),
      `${line}: ${problems.join('; ') || 'nothing'}`,
    );
  }
}

test('the page and the files as they are pass', () => {
  assert.deepEqual(searchProblems(site()), []);
});

test('robots.txt lets every search engine in and names the sitemap by its whole address', () => {
  refuses(
    'robots.txt',
    /does not let every/,
    swap('Allow: /', 'Disallow: /'),
    swap('User-agent: *', 'User-agent: Googlebot'),
  );
  refuses('robots.txt', /does not name the sitemap/, swap(/Sitemap: .*/g, 'Sitemap: /sitemap.xml'));
});

test('the sitemap lists the home address and nothing else', () => {
  const more = '</url><url><loc>https://tradeoff.beaverinblazer.site/#/how</loc></url>';
  refuses('sitemap.xml', /does not list/, swap('</url>', more), swap(/<url>.*<\/url>/g, ''));
});

test('nothing tells a search engine to leave the page out, neither a tag nor a header', () => {
  refuses(
    'index.html',
    /leave it out/,
    head('<meta name="robots" content="noindex">'),
    head('<meta content="none" name="googlebot">'),
  );
  for (const said of ['noindex', 'googlebot: none']) {
    const dir = site();
    writeFileSync(join(dir, '_headers'), `/*\n  X-Robots-Tag: ${said}\n`);
    assert.deepEqual(searchProblems(dir), ['_headers keeps search engines out']);
  }
});

test('the canonical address is the home address, once, also where the old one serves the page', () => {
  refuses(
    'index.html',
    /canonical/,
    swap(/<link rel="canonical".*>/g, ''),
    swap(/(rel="canonical" href=")[^"]*/g, '$1https://tradeoffapp.pages.dev/'),
    head('<link rel="canonical" href="https://tradeoff.beaverinblazer.site/a">'),
  );
});

test('no file for search engines names the old address', () => {
  refuses('index.html', /names the old address/, head('<!-- tradeoffapp.pages.dev -->'));
});

test('an address that is none has a page of its own, which stays out and leads to the app', () => {
  refuses('404.html', /may be listed/, swap(/<meta name="robots".*>/g, ''));
  refuses('404.html', /does not lead/, swap('href="/"', 'href="/foo"'));
});

test('a site without one of these files is refused', () => {
  for (const file of ['robots.txt', 'sitemap.xml', '404.html', 'share.png', 'index.html']) {
    const [problem, ...others] = searchProblems(without(file));
    assert.match(problem, new RegExp(`^missing: ${file}`));
    assert.deepEqual(others, []);
  }
});

test('the title, the description and the one heading say what the app teaches', () => {
  refuses('index.html', /one title/, swap(/<title>.*<\/title>/g, '<title>Tradeoff</title>'));
  refuses('index.html', /one description/, swap(/<meta name="description".*>/g, ''));
  refuses(
    'index.html',
    /one heading/,
    swap(/<h1>.*<\/h1>/g, ''),
    swap(/<h1>.*<\/h1>/g, '<h1>Today</h1>'),
    swap('</main>', '<h1>More system design</h1></main>'),
  );
});

test('without JavaScript the page says what it teaches, for whom, that it is free and has no account', () => {
  for (const [words, line] of [
    ['choose one over another', /what the app teaches/],
    ['for people who', /for whom/],
    [/\bfree\b/g, /that it is free/],
    ['no account', /needs no account/],
  ]) {
    refuses('index.html', line, swap(words, 'x'));
  }
  // All of it, when the words are taken out of the page.
  refuses('index.html', /for whom/, swap(/<main[\s\S]*<\/main>/g, ''));
});

test('a shared link has its title, its description and a picture of our own, 1200 by 630', () => {
  for (const name of [
    'type',
    'url',
    'title',
    'description',
    'image',
    'image:width',
    'image:height',
  ]) {
    const tag = new RegExp(`<meta property="og:${name}".*>`, 'g');
    refuses('index.html', new RegExp(`does not say og:${name} `), swap(tag, ''));
  }
  refuses('index.html', /twitter:card/, swap('summary_large_image', 'summary'));
  refuses('index.html', /what its picture shows/, swap(/<meta property="og:image:alt".*>/g, ''));
  // The width is in the bytes 16 to 19 of a PNG.
  refuses(
    'share.png',
    /1200 by 630/,
    (png) => `${png.slice(0, 18)}\x02${png.slice(19)}`,
    () => 'x',
  );
});

test('the JSON-LD describes a free app at the home address and claims no ratings', () => {
  refuses('index.html', /can’t be read/, swap('"@graph": [', '"@graph": [,'));
  refuses('index.html', /not one JSON-LD/, swap('application/ld+json', 'text/plain'));
  refuses(
    'index.html',
    /does not describe/,
    swap('"price": 0', '"price": 5'),
    swap('"WebApplication"', '"Thing"'),
  );
  refuses('index.html', /ratings/, swap('"offers"', '"aggregateRating": {}, "offers"'));
});

test('the page loads nothing from another site', () => {
  for (const more of [
    '<script async src="https://elsewhere.test/count.js"></script>',
    '<link rel="stylesheet" href="//elsewhere.test/font.css">',
    '<link rel="preconnect" href="https://elsewhere.test">',
    '<img alt="" src="https://elsewhere.test/pixel.gif">',
  ]) {
    refuses('index.html', /elsewhere\.test.*not a file of the site/, head(more));
  }
});

test('no file of the app is longer than what Google reads of one, or it would list a page where nothing loaded', () => {
  const dir = site();
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'assets/a.js'), 'x'.repeat(2_000_000));
  assert.deepEqual(searchProblems(dir), []);
  writeFileSync(join(dir, 'assets/b.js'), 'x'.repeat(2_000_001));
  assert.deepEqual(searchProblems(dir), [
    'assets/b.js has 2000001 bytes: Google reads only 2000000',
  ]);
});
