// Writes the service worker into a finished build, with the release it is for.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Plugin, build } from 'vite';
import { nameFrom } from './name.ts';
import { type Release, hashOf, nameTag, releaseLine, versionTag } from './release.ts';
import { OFFLINE } from './switch.ts';

/**
 * Always asked of the site itself: the device test page, the deploy's commit, the worker, and what is
 * for others than the app: search engines, shared links, whoever opens an address that is none.
 */
const NOT_THE_APP =
  /^(device-test\/|(version\.txt|sw\.js|robots\.txt|sitemap\.xml|share\.png|404\.html)$)/;

/** What a built app is made of; its page then says the version and its name. */
export async function releaseOf(site: string, name: string): Promise<Release> {
  const paths = readdirSync(site, { recursive: true, encoding: 'utf8' })
    .filter((path) => statSync(join(site, path)).isFile())
    .map((path) => relative(site, join(site, path)).split(sep).join('/'))
    .filter((path) => path !== 'index.html' && !NOT_THE_APP.test(path))
    .sort();
  const files: Record<string, string> = {};
  for (const path of paths) {
    files[`/${path}`] = await hashOf(new Uint8Array(readFileSync(join(site, path))));
  }
  const pageFile = join(site, 'index.html');
  const template = readFileSync(pageFile, 'utf8');
  if (![versionTag('dev'), nameTag('dev')].every((tag) => template.includes(tag))) {
    throw new Error(`${pageFile} has no version to fill in`);
  }
  // The name is part of the page: a release with another one is another version.
  const page = template.replace(nameTag('dev'), nameTag(name));
  const all = new TextEncoder().encode(JSON.stringify([page, files]));
  const version = (await hashOf(all)).slice(0, 16);
  writeFileSync(pageFile, page.replace(versionTag('dev'), versionTag(version)));
  return { version, name, files };
}

/** The worker's own code in one plain script: not every browser takes a worker with imports. */
async function workerCode(): Promise<string> {
  const built = await build({
    configFile: false,
    logLevel: 'warn',
    build: {
      write: false,
      rolldownOptions: {
        input: fileURLToPath(new URL('./sw.ts', import.meta.url)),
        output: { format: 'iife' },
      },
    },
  });
  const [chunk] = 'output' in built ? built.output : [];
  if (chunk?.type !== 'chunk') throw new Error('the service worker was not built');
  return chunk.code;
}

/** Writes sw.js; with `isOffline` false, one that removes itself. */
export async function writeWorker(site: string, isOffline: boolean, name: string): Promise<void> {
  const release = await releaseOf(site, name);
  const first = releaseLine(isOffline ? release : null);
  writeFileSync(join(site, 'sw.js'), `${first}\n${await workerCode()}`);
}

export const serviceWorker: Plugin = {
  name: 'service-worker',
  apply: 'build',
  // Once everything is written, the files of app/public with it.
  async writeBundle({ dir }) {
    if (dir === undefined) throw new Error('the build has no folder');
    await writeWorker(dir, OFFLINE, nameFrom(fileURLToPath(new URL('..', import.meta.url))));
  },
};
