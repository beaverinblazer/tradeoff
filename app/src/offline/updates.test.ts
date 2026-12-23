import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WAITS, fetchNewest, isBetween, keepUpToDate } from './updates.ts';

const HOUR = 3_600_000;

/** The browser's side: which version its worker serves, and what the page asked of it. */
class Workers extends EventTarget {
  controller: object | null = {};
  asked: string[] = [];
  updating: () => Promise<void> = () => Promise.resolve();
  registration = {
    installing: null as (EventTarget & { state: string }) | null,
    waiting: null,
    update: () => {
      this.asked.push('update');
      return this.updating();
    },
  };
  register = (url: string, options: object) => {
    this.asked.push(`register ${url} ${JSON.stringify(options)}`);
    return Promise.resolve(this.registration);
  };
  getRegistration = () => Promise.resolve(this.registration);
}

let workers: Workers;
let served: string;
let stop: () => void = () => undefined;
const reload = vi.fn();

const settle = () => vi.advanceTimersByTimeAsync(0);
/** A new version takes over as the page's worker. */
async function takesOver(version: string) {
  served = version;
  workers.dispatchEvent(new Event('controllerchange'));
  await settle();
}
const go = (from: string, to: string) =>
  dispatchEvent(
    new HashChangeEvent('hashchange', {
      oldURL: `https://tradeoff.test/${from}`,
      newURL: `https://tradeoff.test/${to}`,
    }),
  );
interface Start {
  hasUnsaved?: () => boolean;
  loaded?: Promise<unknown>;
}
async function start({ hasUnsaved = () => false, loaded = Promise.resolve() }: Start = {}) {
  stop = keepUpToDate({ loaded, hasUnsaved, reload });
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers();
  workers = new Workers();
  served = 'v1';
  Object.defineProperty(navigator, 'serviceWorker', { value: workers, configurable: true });
  document.head.innerHTML = '<meta name="version" content="v1">';
  vi.stubGlobal('fetch', () =>
    Promise.resolve(new Response(`<meta name="version" content="${served}">`)),
  );
});

afterEach(() => {
  stop();
  stop = () => undefined;
  reload.mockReset();
  sessionStorage.clear();
  Reflect.deleteProperty(navigator, 'serviceWorker');
  document.head.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('where a new version may take over', () => {
  it.each([
    ['today', 'day'],
    ['day', 'today'],
    ['today', 'decisions'],
    ['decisions', 'decisions'],
    ['progress', 'backup'],
    ['session', 'today'],
  ] as const)('between %s and %s', (from, to) => {
    expect(isBetween(from, to)).toBe(true);
  });

  it.each([
    ['day', 'defend'],
    ['defend', 'day'],
    ['day', 'session'],
    ['session', 'day'],
    ['day', 'test'],
    ['test', 'day'],
    ['backup', 'today'],
    ['day', 'feedback'],
  ] as const)('never between %s and %s, where something is in the middle', (from, to) => {
    expect(isBetween(from, to)).toBe(false);
  });
});

describe('a new version', () => {
  it('opens when the learner goes to another screen, and not before', async () => {
    await start();
    await takesOver('v2');
    await vi.advanceTimersByTimeAsync(7 * 24 * HOUR);
    expect(reload).not.toHaveBeenCalled();
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('waits while the learner is in the day, a session or a Defend', async () => {
    await start();
    await takesOver('v2');
    go('#/day', '#/defend');
    go('#/defend', '#/day');
    go('#/day', '#/session/7');
    expect(reload).not.toHaveBeenCalled();
    go('#/day', '#/today');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('waits while something is not saved', async () => {
    let isUnsaved = true;
    await start({ hasUnsaved: () => isUnsaved });
    await takesOver('v2');
    go('#/day', '#/today');
    expect(reload).not.toHaveBeenCalled();
    isUnsaved = false;
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('is tried once, so that a page that stays old does not reload for ever', async () => {
    await start();
    await takesOver('v2');
    go('#/today', '#/day');
    go('#/day', '#/today');
    expect(reload).toHaveBeenCalledOnce();
    await takesOver('v3');
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('that took over while the page was loading is seen', async () => {
    served = 'v2';
    await start();
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('is not seen in the first copy of the version that is open', async () => {
    workers.controller = null;
    const fetching = vi.fn(fetch);
    vi.stubGlobal('fetch', fetching);
    await start();
    // Without a worker the page would be downloaded a second time to look.
    expect(fetching).not.toHaveBeenCalled();
    workers.controller = {};
    await takesOver('v1');
    go('#/today', '#/day');
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('an open app', () => {
  it('asks for its worker once the course has loaded, or failed, past the browser’s cache', async () => {
    let load: (value?: unknown) => void = () => undefined;
    await start({
      loaded: new Promise((resolve) => {
        load = resolve;
      }),
    });
    expect(workers.asked).toEqual([]);
    load();
    await settle();
    expect(workers.asked).toEqual(['register /sw.js {"updateViaCache":"none"}', 'update']);
    stop();
    workers.asked = [];
    await start({ loaded: Promise.reject(new Error('no course')) });
    expect(workers.asked).toHaveLength(2);
  });

  const updates = () => workers.asked.filter((one) => one === 'update').length;

  /** An answer takes a moment, as it does from a site. */
  const slowly = () => new Promise<void>((resolve) => setTimeout(resolve, 300));
  const see = async (state: 'visible' | 'hidden') => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(1_000);
  };

  it('looks for a new version every hour', async () => {
    workers.updating = slowly;
    await start({ loaded: slowly() });
    await vi.advanceTimersByTimeAsync(1_000);
    workers.asked = [];
    await vi.advanceTimersByTimeAsync(10 * HOUR);
    expect(updates()).toBe(10);
  });

  it('does not look while nobody sees it, but does when it is looked at after a week', async () => {
    await start();
    workers.asked = [];
    await see('hidden');
    await vi.advanceTimersByTimeAsync(3 * HOUR);
    expect(updates()).toBe(0);
    // A phone does not run the timers of an app that is not on the screen.
    vi.setSystemTime(Date.now() + 7 * 24 * HOUR);
    await see('visible');
    expect(updates()).toBe(1);
    await see('visible');
    expect(updates()).toBe(1);
  });

  it('looks again at the next look when the last one failed, not an hour later', async () => {
    workers.updating = () => Promise.reject(new TypeError('no network'));
    await start();
    workers.asked = [];
    workers.updating = () => Promise.resolve();
    await see('visible');
    expect(updates()).toBe(1);
  });

  it('leaves the network to the course while that loads', async () => {
    await start({ loaded: new Promise(() => undefined) });
    await see('visible');
    expect(workers.asked).toEqual([]);
  });

  it('looks for a new version when it is back online, also after a download that failed', async () => {
    await start();
    workers.asked = [];
    workers.updating = () => Promise.reject(new TypeError('no network'));
    dispatchEvent(new Event('online'));
    await settle();
    dispatchEvent(new Event('online'));
    await settle();
    expect(updates()).toBe(2);
  });

  it('works as before where there are no workers', () => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    expect(() => {
      keepUpToDate({ loaded: Promise.resolve(), hasUnsaved: () => false })();
    }).not.toThrow();
  });
});

describe('fetching the newest version', () => {
  const ends = async () => {
    const done = vi.fn();
    void fetchNewest().then(done);
    await settle();
    return done;
  };

  it('ends when the new version has taken over', async () => {
    const worker = Object.assign(new EventTarget(), { state: 'installing' });
    workers.registration.installing = worker;
    const done = await ends();
    expect(workers.asked).toEqual(['update']);
    expect(done).not.toHaveBeenCalled();
    worker.state = 'activated';
    worker.dispatchEvent(new Event('statechange'));
    await settle();
    expect(done).toHaveBeenCalled();
  });

  it('ends at once offline and when there is nothing new, and in time when it takes too long', async () => {
    expect(await ends()).toHaveBeenCalled();
    workers.updating = () => Promise.reject(new TypeError('no network'));
    expect(await ends()).toHaveBeenCalled();
    workers.updating = () => new Promise(() => undefined);
    const done = await ends();
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(done).toHaveBeenCalled();
  });
});
