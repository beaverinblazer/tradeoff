// A device and a site for the worker's tests: the browser's caches in memory, a site that answers as
// Cloudflare Pages does, and the worker's own code run against them.
import { vi } from 'vitest';
import { PREFIX } from './copies.ts';
import { type Release, hashOf, versionTag } from './release.ts';

export const ORIGIN = 'https://tradeoff.test';
/** What it is made of: the text of each file, by its address. */
export type Site = Readonly<Record<string, string>>;

export const pageOf = (version: string, more = '') =>
  `<!DOCTYPE html>${versionTag(version)}<title>Tradeoff</title>${more}`;

/** A version of the app: its page, its script, its course and an icon. */
export const siteOf = (version: string, course = 'one'): Site => ({
  '/': pageOf(version),
  [`/assets/index-${version}.js`]: `the script of ${version}`,
  [`/assets/files-${course}.js`]: `the course ${course}`,
  '/icons/icon.svg': '<svg/>',
  '/sw.js': `the worker of ${version}`,
  '/version.txt': version,
  '/device-test/': 'the device test',
});

export async function releaseOf(version: string, site: Site): Promise<Release> {
  const files: Record<string, string> = {};
  for (const [path, text] of Object.entries(site)) {
    if (/^\/(assets|icons)\//.test(path))
      files[path] = await hashOf(new TextEncoder().encode(text));
  }
  return { version, files };
}

class MemoryCache {
  readonly entries = new Map<string, Response>();
  constructor(private readonly device: Device) {}
  match(path: string) {
    return Promise.resolve(this.entries.get(path)?.clone());
  }
  put(path: string, response: Response) {
    if (this.device.isFull) return Promise.reject(new DOMException('full', 'QuotaExceededError'));
    this.entries.set(path, response);
    return Promise.resolve();
  }
  keys() {
    return Promise.resolve([...this.entries.keys()]);
  }
}

type Handler = (event: unknown) => void;

/** A browser with the app's site in reach, or not. */
export class Device {
  readonly caches = new Map<string, MemoryCache>();
  isOnline = true;
  isFull = false;
  /** What the browser's own HTTP cache holds, which may be old. */
  httpCache: Record<string, string> = {};
  /** What was asked of the network. */
  asked: string[] = [];
  /** How many files a new version had when it took over. */
  heldAtSkip = 0;

  constructor(public site: Site) {
    vi.stubGlobal('caches', {
      open: (name: string) => {
        const cache = this.caches.get(name) ?? new MemoryCache(this);
        this.caches.set(name, cache);
        return Promise.resolve(cache);
      },
      keys: () => Promise.resolve([...this.caches.keys()]),
      delete: (name: string) => Promise.resolve(this.caches.delete(name)),
    });
    vi.stubGlobal('fetch', (to: string | Request, init?: RequestInit) =>
      this.fetch(typeof to === 'string' ? to : new URL(to.url).pathname, init?.cache),
    );
  }

  private async fetch(path: string, mode?: RequestCache): Promise<Response> {
    const cached = this.httpCache[path];
    if (mode === 'force-cache' && cached !== undefined) return new Response(cached);
    this.asked.push(path);
    await Promise.resolve();
    if (!this.isOnline) throw new TypeError('no network');
    // Pages answers for a file it does not have with the app's page, and 200.
    return new Response(this.site[path] ?? this.site['/']);
  }

  /** The browser starts the site's worker, as its code does with this release as its first line. */
  async worker(release: Release | null) {
    const handlers = new Map<string, Handler>();
    const calls: string[] = [];
    vi.stubGlobal('self', {
      release,
      location: { origin: ORIGIN },
      addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
      skipWaiting: () => {
        this.heldAtSkip = this.caches.get(`${PREFIX}${release?.version}`)?.entries.size ?? 0;
        return Promise.resolve(calls.push('skipWaiting'));
      },
      clients: { claim: () => Promise.resolve(calls.push('claim')) },
      registration: { unregister: () => Promise.resolve(calls.push('unregister')) },
    });
    vi.resetModules();
    await import('./sw.ts');
    const { self } = globalThis as unknown as { self: object };
    /** Fires an event and waits for all that the worker does for it. */
    const fire = async (type: string, event: object = {}) => {
      vi.stubGlobal('self', self);
      const waits: unknown[] = [];
      const answers: Promise<Response>[] = [];
      handlers.get(type)?.({
        ...event,
        waitUntil: (one: unknown) => waits.push(one),
        respondWith: (one: Promise<Response>) => answers.push(one),
      });
      const response = await answers[0];
      await Promise.all(waits);
      return response;
    };
    return {
      calls,
      listensTo: (type: string) => handlers.has(type),
      install: () => fire('install'),
      activate: () => fire('activate'),
      /** What the worker answers; undefined when it leaves the request to the browser. */
      get: async (path: string, init?: RequestInit) => {
        const request = new Request(new URL(path, ORIGIN), init);
        return (await fire('fetch', { request }))?.text();
      },
    };
  }

  /** Puts a version on the site, and takes it as a browser does. */
  async update(version: string, course?: string) {
    this.site = siteOf(version, course);
    const worker = await this.worker(await releaseOf(version, this.site));
    await worker.install();
    await worker.activate();
    return worker;
  }
}
