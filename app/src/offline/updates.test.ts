import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nameTag, releaseLine, versionTag } from '../../worker/release.ts';
import { SEEN, WAITS, fetchNewest, isBetween, keepUpToDate, versionName } from './updates.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The browser's side: which version its worker serves, and what the page asked of it. */
class Workers extends EventTarget {
  controller: object | null = {};
  asked: string[] = [];
  updating: () => Promise<void> = () => Promise.resolve();
  registration = Object.assign(new EventTarget(), {
    installing: null as (EventTarget & { state: string }) | null,
    waiting: null,
    update: () => {
      this.asked.push('update');
      return this.updating();
    },
  });
  register = (url: string, options: object) => {
    this.asked.push(`register ${url} ${JSON.stringify(options)}`);
    return Promise.resolve(this.registration);
  };
  getRegistration = () => Promise.resolve(this.registration);
}

let workers: Workers;
/** The version whose page the worker in use answers with, and the one on the site. */
let served: string;
let onSite: string;
let stop: () => void = () => undefined;
const reload = vi.fn();
/** The updating screen: what it says of the version, and whether it was taken away. */
const screen = { shown: 0, name: '' as string | undefined, isThere: false };
const cover = () => {
  Object.assign(screen, { shown: screen.shown + 1, name: undefined, isThere: true });
  return {
    name: (name: string | undefined) => {
      screen.name = name;
    },
    end: () => {
      screen.isThere = false;
    },
  };
};
const nameOf = (version: string) => `${version.slice(1)} · 1 December 2026`;
const tagsOf = (version: string) => versionTag(version) + nameTag(nameOf(version));

const settle = () => vi.advanceTimersByTimeAsync(0);
/** A new version takes over as the page's worker. */
async function takesOver(version: string) {
  served = version;
  workers.dispatchEvent(new Event('controllerchange'));
  await settle();
}
/** A new version is on the site, and the browser finds it: it is on its way from now on. */
function deploy(version: string) {
  onSite = version;
  const worker = Object.assign(new EventTarget(), { state: 'installing' });
  const set = (state: string) => {
    worker.state = state;
    worker.dispatchEvent(new Event('statechange'));
  };
  workers.updating = () => {
    if (worker.state === 'installing') workers.registration.installing = worker;
    return Promise.resolve();
  };
  return {
    worker,
    /** Its copy is whole. */
    arrives: async () => {
      workers.registration.installing = null;
      await takesOver(version);
      set('activated');
      await settle();
    },
    fails: async () => {
      workers.registration.installing = null;
      set('redundant');
      await settle();
    },
  };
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
  stop = keepUpToDate({ loaded, hasUnsaved, cover, reload });
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers();
  workers = new Workers();
  served = 'v1';
  onSite = 'v1';
  Object.assign(screen, { shown: 0, name: undefined, isThere: false });
  Object.defineProperty(navigator, 'serviceWorker', { value: workers, configurable: true });
  document.head.innerHTML = tagsOf('v1');
  vi.stubGlobal('fetch', (address: string) =>
    Promise.resolve(
      new Response(
        address === '/sw.js'
          ? releaseLine({ version: onSite, name: nameOf(onSite), files: {} })
          : tagsOf(served),
      ),
    ),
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

describe('a new version, in an app that is open', () => {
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

describe('at the opening', () => {
  it('a new version shows the updating screen with its name, and opens as soon as it is here', async () => {
    const { arrives } = deploy('v2');
    await start({ loaded: new Promise(() => undefined) });
    expect(screen).toEqual({ shown: 1, name: '2 · 1 December 2026', isThere: true });
    await vi.advanceTimersByTimeAsync(3_000);
    expect(reload).not.toHaveBeenCalled();
    await arrives();
    expect(reload).toHaveBeenCalledOnce();
    // It stays until the new version is there.
    expect(screen.isThere).toBe(true);
  });

  it('without a new version there is no screen and no reload, also offline', async () => {
    await start();
    workers.updating = () => Promise.reject(new TypeError('no network'));
    await start();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(screen.shown).toBe(0);
    expect(reload).not.toHaveBeenCalled();
  });

  it('a first visit is no update, though its worker is on its way', async () => {
    workers.controller = null;
    const { arrives } = deploy('v1');
    await start();
    workers.controller = {};
    await arrives();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(screen.shown).toBe(0);
    expect(reload).not.toHaveBeenCalled();
  });

  it('a version that the browser has already fetched by itself opens under the same screen', async () => {
    served = 'v2';
    await start();
    expect(screen).toEqual({ shown: 1, name: '2 · 1 December 2026', isThere: true });
    expect(reload).not.toHaveBeenCalled();
    // Long enough to be read.
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a version that the browser is fetching by itself is seen before it is here', async () => {
    const { worker } = deploy('v2');
    // The page's own look waits for the browser's.
    workers.updating = () => new Promise(() => undefined);
    await start();
    expect(screen.shown).toBe(0);
    workers.registration.installing = worker;
    workers.registration.dispatchEvent(new Event('updatefound'));
    await settle();
    expect(screen.isThere).toBe(true);
  });

  it('a version that took over while the page was looking opens too', async () => {
    workers.updating = () => {
      served = 'v2';
      return Promise.resolve();
    };
    await start();
    expect(screen.isThere).toBe(true);
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a slow download holds nobody up for more than 10 seconds, and opens later between two screens', async () => {
    expect(WAITS).toBe(10_000);
    const { arrives } = deploy('v2');
    await start();
    await vi.advanceTimersByTimeAsync(WAITS - 1);
    expect(screen.isThere).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(screen.isThere).toBe(false);
    await arrives();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(reload).not.toHaveBeenCalled();
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a download that breaks takes the screen away again, without a reload', async () => {
    const { fails } = deploy('v2');
    await start();
    await fails();
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(screen).toMatchObject({ shown: 1, isThere: false });
    expect(reload).not.toHaveBeenCalled();
  });

  it('a version whose name does not come opens without it', async () => {
    const { arrives } = deploy('v2');
    const answer = fetch;
    vi.stubGlobal('fetch', (address: string) =>
      address === '/sw.js' ? Promise.reject(new TypeError('no network')) : answer(address),
    );
    await start();
    expect(screen).toEqual({ shown: 1, name: undefined, isThere: true });
    await arrives();
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each(['click', 'keydown', 'input', 'drop'])(
    'the screen never comes over what the learner has begun: %s',
    async (type) => {
      const { arrives } = deploy('v2');
      const found = workers.updating;
      workers.updating = async () => {
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        await found();
      };
      await start();
      // Even where the screen keeps it for itself.
      const field = document.body.appendChild(document.createElement('input'));
      field.addEventListener(type, (event) => {
        event.stopPropagation();
      });
      field.dispatchEvent(new Event(type, { bubbles: true }));
      field.remove();
      await vi.advanceTimersByTimeAsync(2_000);
      await arrives();
      await vi.advanceTimersByTimeAsync(WAITS);
      expect(screen.shown).toBe(0);
      expect(reload).not.toHaveBeenCalled();
      go('#/day', '#/today');
      expect(reload).toHaveBeenCalledOnce();
    },
  );

  it('the screen does not come once the app has been open for a while', async () => {
    const { arrives } = deploy('v2');
    const found = workers.updating;
    workers.updating = async () => {
      await new Promise((resolve) => setTimeout(resolve, WAITS + 1));
      await found();
    };
    await start();
    await vi.advanceTimersByTimeAsync(WAITS + 1);
    await arrives();
    expect(screen.shown).toBe(0);
    expect(reload).not.toHaveBeenCalled();
  });

  it('nothing reloads while something is not saved', async () => {
    let isUnsaved = false;
    const { arrives } = deploy('v2');
    await start({ hasUnsaved: () => isUnsaved });
    isUnsaved = true;
    await vi.advanceTimersByTimeAsync(SEEN);
    await arrives();
    expect(reload).not.toHaveBeenCalled();
    expect(screen.isThere).toBe(false);
  });

  it('a version that a reload did not bring is not tried again, and shows no screen', async () => {
    served = 'v2';
    await start();
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledOnce();
    // The page that comes is the old one.
    stop();
    await start();
    await vi.advanceTimersByTimeAsync(WAITS);
    go('#/today', '#/day');
    expect(screen.shown).toBe(1);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('two versions that come in turn, as while a deploy spreads, do not reload for ever', async () => {
    for (const [mine, other] of [
      ['v1', 'v2'],
      ['v2', 'v1'],
      ['v1', 'v2'],
    ] as const) {
      document.head.innerHTML = tagsOf(mine);
      served = other;
      await start();
      await vi.advanceTimersByTimeAsync(SEEN);
      go('#/today', '#/day');
      stop();
    }
    expect(reload).toHaveBeenCalledOnce();
    // The next release is a new one again, and after it the old ones are still known.
    served = 'v3';
    await start();
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledTimes(2);
    stop();
    document.head.innerHTML = tagsOf('v3');
    served = 'v2';
    await start();
    await vi.advanceTimersByTimeAsync(SEEN);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it.each(['click', 'keydown'])(
    'a %s on the updating screen begins nothing, and the new version opens',
    async (type) => {
      const { arrives } = deploy('v2');
      await start();
      expect(screen.isThere).toBe(true);
      document.body.dispatchEvent(new Event(type, { bubbles: true }));
      await vi.advanceTimersByTimeAsync(SEEN);
      await arrives();
      expect(reload).toHaveBeenCalledOnce();
    },
  );

  it('the screen does not come over something that is not saved', async () => {
    deploy('v2');
    await start({ hasUnsaved: () => true });
    expect(screen.shown).toBe(0);
  });

  it('a browser that remembers nothing for the tab is never reloaded, for it could go on for ever', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    served = 'v2';
    await start();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(screen.shown).toBe(0);
    expect(reload).not.toHaveBeenCalled();
  });
});

it('the version is called as the page says, and “dev” in the dev server', () => {
  expect(versionName()).toBe('1 · 1 December 2026');
  document.head.innerHTML = nameTag('dev');
  expect(versionName()).toBe('dev');
});

describe('an open app', () => {
  it('asks for its first worker once the course has loaded, or failed, past the browser’s cache', async () => {
    workers.controller = null;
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

  it('looks at once when it is brought back to the front, but not more than once a minute', async () => {
    await start();
    workers.asked = [];
    await see('visible');
    expect(updates()).toBe(0);
    await vi.advanceTimersByTimeAsync(MINUTE);
    await see('visible');
    await see('hidden');
    await see('visible');
    expect(updates()).toBe(1);
    // Also when the last look failed.
    workers.updating = () => Promise.reject(new TypeError('no network'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    await see('visible');
    await see('visible');
    expect(updates()).toBe(2);
  });

  it('that is brought back finds a new version, and opens it only at the next screen', async () => {
    await start();
    const { arrives } = deploy('v2');
    await vi.advanceTimersByTimeAsync(MINUTE);
    await see('visible');
    await arrives();
    await vi.advanceTimersByTimeAsync(WAITS);
    expect(screen.shown).toBe(0);
    expect(reload).not.toHaveBeenCalled();
    go('#/today', '#/day');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('leaves the network to the course on a first visit, while that loads', async () => {
    workers.controller = null;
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
      keepUpToDate({ loaded: Promise.resolve(), hasUnsaved: () => false, cover })();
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
