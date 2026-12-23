// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREFIX } from './copies.ts';
import { Device, pageOf, releaseOf, siteOf, typeOf } from './fixture.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

const script = (version: string) => `/assets/index-${version}.js`;

describe('offline', () => {
  it('after the first visit the page and every file of the app come without the network', async () => {
    const device = new Device({});
    const worker = await device.update('v1');
    device.isOnline = false;
    device.asked = [];
    expect(await worker.get('/')).toBe(pageOf('v1'));
    expect(await worker.get('/index.html?from=home')).toBe(pageOf('v1'));
    expect(await worker.get(script('v1'))).toBe('the script of v1');
    expect(await worker.get('/assets/files-one.js')).toBe('the course one');
    expect(await worker.get('/icons/icon.svg')).toBe('<svg/>');
    expect(device.asked).toEqual([]);
  });

  it('every file has the type it came with, or a browser would refuse the script', async () => {
    const device = new Device({});
    const worker = await device.update('v1');
    for (const path of ['/', script('v1'), '/icons/icon.svg']) {
      const headers = (await worker.ask(path))?.headers;
      expect(headers?.get('Content-Type'), path).toBe(typeOf(path));
      // The copy is not packed any more.
      expect(headers?.get('Content-Encoding'), path).toBeNull();
    }
  });

  it('the device test page, version.txt, the worker and other sites are never answered for', async () => {
    const worker = await new Device({}).update('v1');
    const others = [
      '/device-test/',
      '/device-test/index.html',
      '/version.txt?abc',
      '/sw.js',
      '/nowhere',
      'https://elsewhere.test/',
      `https://elsewhere.test${script('v1')}`,
    ];
    for (const path of others) expect(await worker.get(path), path).toBeUndefined();
    expect(await worker.get('/', { method: 'POST' })).toBeUndefined();
  });

  it('a file that the page has just loaded is not downloaded a second time', async () => {
    const device = new Device({});
    device.httpCache = { ...siteOf('v1') };
    await device.update('v1');
    expect(device.asked).toEqual([]);
  });
});

describe('a new version', () => {
  it('takes over by itself, but only once it has everything', async () => {
    const device = new Device(siteOf('v1'));
    const release = await releaseOf('v1', device.site);
    const worker = await device.worker(release);
    await worker.install();
    expect(worker.calls).toEqual(['skipWaiting']);
    expect(device.heldAtSkip).toBe(Object.keys(release.files).length + 1);
    await worker.activate();
    expect(worker.calls).toEqual(['skipWaiting', 'claim']);
  });

  it('downloads the course again only when it changed', async () => {
    const device = new Device({});
    await device.update('v1', 'one');
    device.asked = [];
    await device.update('v2', 'one');
    expect(device.asked.sort()).toEqual(['/', script('v2')]);
    device.asked = [];
    await device.update('v3', 'two');
    expect(device.asked).toContain('/assets/files-two.js');
  });

  it.each([
    ['answers that there is none', {}],
    ['answers with the app’s page', { '/assets/files-two.js': pageOf('v2') }],
  ])('that lacks one file, for which the site %s, is not taken', async (_, answer) => {
    const device = new Device({});
    const old = await device.update('v1');
    const { '/assets/files-two.js': course, ...others } = siteOf('v2', 'two');
    expect(course).toBeDefined();
    const release = await releaseOf('v2', siteOf('v2', 'two'));
    device.site = { ...others, ...answer };
    const next = await device.worker(release);
    await expect(next.install()).rejects.toThrow(
      '/assets/files-two.js is not the one of version v2',
    );
    expect(next.calls).toEqual([]);
    device.isOnline = false;
    expect(await old.get('/')).toBe(pageOf('v1'));
    expect(await old.get('/assets/files-one.js')).toBe('the course one');
  });

  it('whose download stopped in the middle goes on from there the next time', async () => {
    const device = new Device({});
    const site = siteOf('v1');
    const release = await releaseOf('v1', site);
    device.site = { ...site, [script('v1')]: 'cut off' };
    await expect((await device.worker(release)).install()).rejects.toThrow();
    device.asked = [];
    device.site = site;
    await (await device.worker(release)).install();
    expect(device.asked.sort()).toEqual(['/', script('v1')]);
  });

  it('is not made of an old file from the browser’s cache or of another version’s page', async () => {
    const device = new Device({});
    device.httpCache = { '/': pageOf('v0'), '/icons/icon.svg': '<svg>old</svg>' };
    const worker = await device.update('v1');
    expect(await worker.get('/')).toBe(pageOf('v1'));
    expect(await worker.get('/icons/icon.svg')).toBe('<svg/>');
    const release = await releaseOf('v2', siteOf('v2'));
    device.site = { ...siteOf('v2'), '/': pageOf('v3') };
    await expect((await device.worker(release)).install()).rejects.toThrow('/ is not the one');
  });

  it('is taken when Cloudflare adds a line to the page', async () => {
    const device = new Device({});
    const page = pageOf('v1', '<script src="https://example.test/beacon.js"></script>');
    device.site = { ...siteOf('v1'), '/': page };
    const worker = await device.worker(await releaseOf('v1', device.site));
    await worker.install();
    expect(await worker.get('/')).toBe(page);
  });

  it('leaves a tab of the one before its files, and deletes what is older', async () => {
    const device = new Device({});
    await device.update('v1', 'one');
    await device.update('v2', 'two');
    const worker = await device.update('v3', 'three');
    device.isOnline = false;
    expect(await worker.get('/assets/files-two.js')).toBe('the course two');
    expect(await worker.get('/')).toBe(pageOf('v3'));
    expect(device.copies).toEqual(['v2', 'v3']);
  });

  it('deletes what is left of one that never got whole, not the one that tabs still run', async () => {
    const device = new Device({});
    await device.update('v1');
    device.site = { '/': pageOf('v2') };
    await expect(
      (await device.worker(await releaseOf('v2', siteOf('v2', 'two')))).install(),
    ).rejects.toThrow();
    expect(device.copies).toEqual(['v1', 'v2']);
    await device.update('v3');
    expect(device.copies).toEqual(['v1', 'v3']);
  });

  it('answers with its own file where the one before it had another', async () => {
    const device = new Device({});
    await device.update('v1', 'one', { '/icons/icon.svg': '<svg>old</svg>' });
    const worker = await device.update('v2');
    expect(await worker.get('/icons/icon.svg')).toBe('<svg/>');
  });

  it('after a bad one was undone leaves the good one that tabs run, not the bad one', async () => {
    const device = new Device({});
    await device.update('good', 'one');
    await device.update('bad', 'two');
    await device.update('good', 'one');
    await device.update('next', 'three');
    expect(device.copies).toEqual(['good', 'next']);
  });

  it('with only another worker still leaves the one before it to the tabs that run it', async () => {
    const device = new Device({});
    await device.update('v1', 'one');
    await device.update('v2', 'two');
    await device.update('v2', 'two');
    expect(device.copies).toEqual(['v1', 'v2']);
  });

  it('is told to open tabs even when there is no room to clean up', async () => {
    const device = new Device(siteOf('v1'));
    const worker = await device.worker(await releaseOf('v1', device.site));
    await worker.install();
    device.isFull = true;
    await worker.activate();
    expect(worker.calls).toContain('claim');
  });

  it('can be an earlier one again, which is how a bad one is undone', async () => {
    const device = new Device({});
    await device.update('v1', 'one');
    await device.update('v2', 'two');
    const worker = await device.update('v1', 'one');
    device.isOnline = false;
    expect(await worker.get('/')).toBe(pageOf('v1'));
    expect(await worker.get('/assets/files-one.js')).toBe('the course one');
  });
});

describe('the device', () => {
  it('that is full keeps its room for the learner’s progress, not for half a version', async () => {
    const device = new Device(siteOf('v1'));
    device.isFull = true;
    const worker = await device.worker(await releaseOf('v1', device.site));
    await expect(worker.install()).rejects.toThrow('full');
    expect([...device.caches.keys()]).toEqual([]);
  });

  it('that is full keeps the copy in use when only the worker changed', async () => {
    const device = new Device({});
    await device.update('v1');
    device.isFull = true;
    device.asked = [];
    const next = await device.worker(await releaseOf('v1', device.site));
    await next.install();
    await next.activate();
    expect(device.asked).toEqual([]);
    device.isOnline = false;
    expect(await next.get('/')).toBe(pageOf('v1'));
  });

  it('that is full, and lost a part of the copy, keeps the rest', async () => {
    const device = new Device({});
    const worker = await device.update('v1');
    device.caches.get(`${PREFIX}v1`)?.entries.delete('/icons/icon.svg');
    device.isFull = true;
    await worker.get('/');
    device.isOnline = false;
    expect(await worker.get('/')).toBe(pageOf('v1'));
    expect(await worker.get(script('v1'))).toBe('the script of v1');
  });

  it('that lost a part of the copy opens the site’s page, and gets the part back', async () => {
    const device = new Device({});
    const worker = await device.update('v1');
    device.caches.get(`${PREFIX}v1`)?.entries.delete('/assets/files-one.js');
    device.asked = [];
    expect(await worker.get('/')).toBe(pageOf('v1'));
    expect(device.asked).toEqual(['/', '/assets/files-one.js']);
    device.isOnline = false;
    expect(await worker.get('/assets/files-one.js')).toBe('the course one');
  });

  it('that lost a part of the copy still opens offline with what it has', async () => {
    const device = new Device({});
    const worker = await device.update('v1');
    device.caches.get(`${PREFIX}v1`)?.entries.delete('/icons/icon.svg');
    device.isOnline = false;
    expect(await worker.get('/')).toBe(pageOf('v1'));
  });

  it('keeps every cache that is not the app’s', async () => {
    const device = new Device({});
    await caches.open('someone-else');
    await device.update('v1');
    await device.update('v2');
    await (await device.worker(null)).activate();
    expect([...device.caches.keys()]).toEqual(['someone-else']);
  });
});

describe('the worker that switches offline off', () => {
  it('takes over after a second, so that the old one has answered, removes all, and answers for nothing', async () => {
    const device = new Device({});
    await device.update('v1');
    const worker = await device.worker(null);
    vi.useFakeTimers();
    const installed = worker.install();
    await vi.advanceTimersByTimeAsync(999);
    expect(worker.calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    await installed;
    vi.useRealTimers();
    await worker.activate();
    expect(worker.calls).toEqual(['skipWaiting', 'unregister']);
    expect([...device.caches.keys()]).toEqual([]);
    expect(worker.listensTo('fetch')).toBe(false);
  });
});
