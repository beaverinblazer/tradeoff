// The copies of the app on this device: one cache for each version, whole or not used. A version's
// page is written last, so a cache that has a page has everything.
import { PAGE, type Release, isFrom } from './release.ts';

/** Only caches with this name are the app's; it never touches another. */
export const PREFIX = 'tradeoff-app-';

const nameOf = ({ version }: Release) => PREFIX + version;

const ours = async () => (await caches.keys()).filter((name) => name.startsWith(PREFIX));

/** The file as it goes into the copy, or undefined when it is not that release's. */
async function checked(
  release: Release,
  path: string,
  response: Response | undefined,
): Promise<Response | undefined> {
  if (!response?.ok) return undefined;
  const bytes = await response.arrayBuffer();
  if (!(await isFrom(release, path, bytes))) return undefined;
  // A response of its own: a redirected one can't answer for a page. The bytes are unpacked by now.
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  return new Response(bytes, { headers });
}

/** From an earlier version when it did not change, else from the network. */
async function find(release: Release, path: string): Promise<Response> {
  for (const name of await ours()) {
    const kept = await (await caches.open(name)).match(path);
    const same = await checked(release, path, kept);
    if (same) return same;
  }
  // First what the browser has just loaded for the page itself; asked again if that is not it.
  for (const cache of ['force-cache', 'reload'] as const) {
    const found = await checked(release, path, await fetch(path, { cache }));
    if (found) return found;
  }
  throw new Error(`${path} is not the one of version ${release.version}`);
}

/**
 * Makes this release's copy whole, or fails. What did arrive stays, for the next try; but when the
 * device is full it goes, as the learner's progress needs the room more.
 */
export async function download(release: Release): Promise<void> {
  const cache = await caches.open(nameOf(release));
  const add = async (path: string) => {
    if (await cache.match(path)) return;
    await cache.put(path, await find(release, path));
  };
  try {
    const results = await Promise.allSettled(Object.keys(release.files).map(add));
    for (const result of results) if (result.status === 'rejected') throw result.reason;
    await add(PAGE);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      await caches.delete(nameOf(release));
    }
    throw error;
  }
}

/** Deletes old copies but for the last whole one: a tab that is still open may run it. */
export async function clean(release: Release): Promise<void> {
  const others = (await ours()).filter((name) => name !== nameOf(release));
  let last: string | undefined;
  for (const name of others) if (await (await caches.open(name)).match(PAGE)) last = name;
  for (const name of others) if (name !== last) await caches.delete(name);
}

/** Deletes every copy. */
export async function forget(): Promise<void> {
  for (const name of await ours()) await caches.delete(name);
}

/**
 * Which file of the app a request is for; undefined for everything the worker must leave alone, such
 * as the device test page and version.txt.
 */
export function fileFor(release: Release, request: Request): string | undefined {
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return undefined;
  if (pathname === PAGE || pathname === '/index.html') return PAGE;
  // A file in assets/ is named by its contents: one that is not in this release is an open tab's.
  return pathname in release.files || pathname.startsWith('/assets/') ? pathname : undefined;
}

async function isWhole(release: Release): Promise<boolean> {
  const cache = await caches.open(nameOf(release));
  return (await cache.keys()).length > Object.keys(release.files).length;
}

/** The app's page: the copy's when it is whole, for a page without its files would not start. */
async function page(release: Release, request: Request): Promise<Response> {
  const kept = await (await caches.open(nameOf(release))).match(PAGE);
  if (kept && (await isWhole(release))) return kept;
  try {
    return await fetch(request);
  } catch (error) {
    if (kept) return kept;
    throw error;
  }
}

/** Answers for a file of the app: from this release's copy, an older one's, or the network. */
export async function answer(release: Release, path: string, request: Request): Promise<Response> {
  if (path === PAGE) return page(release, request);
  const others = (await ours()).filter((name) => name !== nameOf(release));
  for (const name of [nameOf(release), ...others]) {
    const kept = await (await caches.open(name)).match(path);
    if (kept) return kept;
  }
  return fetch(request);
}

/** Puts back what the browser cleared, if it did. */
export async function repair(release: Release): Promise<void> {
  if (!(await isWhole(release))) await download(release);
}
