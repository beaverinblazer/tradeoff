// What a built site must hold to be found by searches, and to look right where its link is shared:
// one home address, one page to list, true words in it without JavaScript, and nothing from elsewhere.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The app's one home. What is served at its older address names this one too. */
export const HOME = 'https://tradeoff.beaverinblazer.site/';
const OLD_HOME = 'tradeoffapp.pages.dev';

/** What the search engines' own rules forbid without real reviews behind it. */
const MADE_UP_PRAISE = /aggregateRating|reviewRating|"review"|ratingValue|interactionStatistic/i;

/** Google reads no more than this of a file, unpacked: a script cut off there does not run. */
const MOST_READ = 2_000_000;

const textOf = (html) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();

/** The attributes of every such tag in the page. */
const tags = (html, name) =>
  [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))].map(([, inside]) =>
    Object.fromEntries(
      [...inside.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [
        key.toLowerCase(),
        value,
      ]),
    ),
  );

/** Whether a page asks search engines to leave it out. */
const isKeptOut = (html) =>
  tags(html, 'meta').some(
    ({ name = '', content = '' }) =>
      /^(robots|\w*bot)$/i.test(name) && /noindex|none/i.test(content),
  );

function headProblems(page) {
  const metas = tags(page, 'meta');
  const said = (name) =>
    metas.filter((one) => (one.property ?? one.name) === name).map(({ content }) => content);
  const problems = [];
  const titles = [...page.matchAll(/<title>([^<]*)<\/title>/g)].map(([, title]) => title);
  if (titles.length !== 1 || !/system design/i.test(titles[0])) {
    problems.push('index.html has not one title that says what the app teaches');
  }
  if (said('description').length !== 1 || said('description')[0].length < 50) {
    problems.push('index.html has not one description of some length');
  }
  if (isKeptOut(page)) problems.push('index.html tells search engines to leave it out');
  const canonical = tags(page, 'link').filter(({ rel }) => rel === 'canonical');
  if (canonical.length !== 1 || canonical[0].href !== HOME) {
    problems.push(`index.html does not name ${HOME} as its one canonical address`);
  }
  const shared = {
    'og:type': 'website',
    'og:url': HOME,
    'og:title': titles[0],
    'og:description': said('description')[0],
    'og:image': `${HOME}share.png`,
    'og:image:width': '1200',
    'og:image:height': '630',
    'twitter:card': 'summary_large_image',
  };
  for (const [name, wanted] of Object.entries(shared)) {
    if (said(name).length !== 1 || said(name)[0] !== wanted) {
      problems.push(`index.html does not say ${name} as "${wanted}"`);
    }
  }
  if (!said('og:image:alt')[0]) problems.push('index.html does not say what its picture shows');
  return problems;
}

/** What is read without JavaScript: the served page, before the app takes its place. */
function wordsProblems(page) {
  const [, body = ''] = /<body>([\s\S]*)<\/body>/.exec(page) ?? [];
  const [, about = ''] = /<main class="about[^"]*">([\s\S]*?)<\/main>/.exec(body) ?? [];
  const problems = [];
  if (
    (body.match(/<h1\b/g) ?? []).length !== 1 ||
    !/<h1>[^<]*system design[^<]*<\/h1>/i.test(about)
  ) {
    problems.push('index.html has not one heading that says what the app teaches');
  }
  const words = textOf(about.replaceAll(/<noscript>[\s\S]*?<\/noscript>/g, ''));
  for (const [what, pattern] of [
    ['what the app teaches', /choose one over another/],
    ['for whom it is', /for people who/],
    ['that it is free', /\bfree\b/],
    ['that it needs no account', /no account/],
  ]) {
    if (!pattern.test(words)) problems.push(`index.html does not say, without JavaScript, ${what}`);
  }
  return problems;
}

function dataProblems(page) {
  const blocks = [
    ...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ].map(([, json]) => json);
  if (blocks.length !== 1) return ['index.html has not one JSON-LD description'];
  if (MADE_UP_PRAISE.test(blocks[0])) return ['the JSON-LD claims ratings, which nobody gave'];
  try {
    const data = JSON.parse(blocks[0]);
    const app = data['@graph']?.find((one) => one['@type'] === 'WebApplication');
    const site = data['@graph']?.find((one) => one['@type'] === 'WebSite');
    const isRight = app?.url === HOME && site?.url === HOME && app.offers?.price === 0;
    return isRight ? [] : [`the JSON-LD does not describe a free app and a site at ${HOME}`];
  } catch {
    return ['the JSON-LD can’t be read'];
  }
}

/** What the page would fetch from another site, by which that site would learn of the visitor. */
function elsewhereProblems(page) {
  const fetched = [
    ...tags(page, '(?:script|img|iframe|source|video|audio|embed)').map(({ src }) => src),
    ...tags(page, 'link')
      .filter(({ rel }) => rel !== 'canonical')
      .map(({ href }) => href),
  ];
  return fetched
    .filter((address) => address !== undefined && !/^\/(?!\/)/.test(address))
    .map((address) => `index.html loads ${address}, which is not a file of the site`);
}

/** Width and height as a PNG says them in its first bytes; undefined for another kind of file. */
function sizeOf(file) {
  const bytes = readFileSync(file);
  if (bytes.length < 24 || bytes.toString('latin1', 1, 4) !== 'PNG') return undefined;
  return `${bytes.readUInt32BE(16)} by ${bytes.readUInt32BE(20)}`;
}

/** The groups of a robots.txt that forbid anything. */
const forbids = (robots) => /^\s*disallow:\s*\S/im.test(robots);

function filesProblems(site) {
  const read = (file) =>
    existsSync(join(site, file)) ? readFileSync(join(site, file), 'utf8') : undefined;
  const problems = [];
  const robots = read('robots.txt');
  if (robots === undefined) problems.push('missing: robots.txt');
  else {
    if (forbids(robots) || !/^user-agent: \*$/im.test(robots)) {
      problems.push('robots.txt does not let every search engine in');
    }
    if (!robots.split('\n').includes(`Sitemap: ${HOME}sitemap.xml`)) {
      problems.push('robots.txt does not name the sitemap by its whole address');
    }
  }
  const sitemap = read('sitemap.xml');
  if (sitemap === undefined) problems.push('missing: sitemap.xml');
  else {
    const listed = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, address]) => address);
    if (!sitemap.startsWith('<?xml ') || listed.join() !== HOME) {
      problems.push(`sitemap.xml does not list ${HOME}, the one page there is, and nothing else`);
    }
  }
  const none = read('404.html');
  // Without it Cloudflare Pages answers for every address with the app's page, as if it were there.
  if (none === undefined)
    problems.push('missing: 404.html, so an address that is none would be found');
  else {
    // Its own address, /404, answers with 200: only this keeps it out.
    if (!isKeptOut(none)) problems.push('404.html may be listed by search engines');
    if (!none.includes('<a href="/">')) problems.push('404.html does not lead to the app');
  }
  if (/noindex|x-robots-tag:.*\bnone\b/i.test(read('_headers') ?? ''))
    problems.push('_headers keeps search engines out');
  if (!existsSync(join(site, 'share.png'))) problems.push('missing: share.png');
  else if (sizeOf(join(site, 'share.png')) !== '1200 by 630') {
    problems.push('share.png is not a PNG of 1200 by 630');
  }
  for (const file of [
    'index.html',
    'robots.txt',
    'sitemap.xml',
    '404.html',
    'manifest.webmanifest',
  ]) {
    if (read(file)?.includes(OLD_HOME)) problems.push(`${file} names the old address`);
  }
  return problems;
}

/** Scripts of which a search engine would get only a part, and with it a page where nothing loads. */
function sizeProblems(site) {
  const assets = join(site, 'assets');
  return (existsSync(assets) ? readdirSync(assets) : [])
    .map((file) => [file, statSync(join(assets, file)).size])
    .filter(([, size]) => size > MOST_READ)
    .map(([file, size]) => `assets/${file} has ${size} bytes: Google reads only ${MOST_READ}`);
}

/** Why searches would not find `site` (a built app), or show it wrongly, as lines; none for a good one. */
export function searchProblems(site) {
  const page = existsSync(join(site, 'index.html'))
    ? readFileSync(join(site, 'index.html'), 'utf8')
    : undefined;
  return [
    ...(page === undefined
      ? ['missing: index.html']
      : [headProblems, wordsProblems, dataProblems, elsewhereProblems].flatMap((one) => one(page))),
    ...filesProblems(site),
    ...sizeProblems(site),
  ];
}
