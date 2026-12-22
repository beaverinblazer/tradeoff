import { IDBFactory, IDBObjectStore, IDBTransaction } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type History, emptyHistory } from '../schedule/history.ts';
import { DATABASE, OPENS_WITHIN, add, problemOf, readSaved } from './database.ts';
import { readFile } from './file.ts';
import { answer, answers, everyKind, fileOf } from './fixture.ts';
import { LISTS, VERSION, join, keyOf, sizeOf } from './log.ts';
import { ProgressStore, guardUnsaved } from './store.ts';

let tabs: ProgressStore[] = [];

/** A tab of the app, open and read. */
async function openTab(): Promise<ProgressStore> {
  const tab = new ProgressStore();
  tabs.push(tab);
  await tab.load();
  return tab;
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  for (const tab of tabs) tab.close();
  tabs = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** Opens the database as something other than the app would, and changes it. */
const tamper = (change: (db: IDBDatabase, transaction: IDBTransaction) => void, version?: number) =>
  new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, version);
    const run = (transaction: IDBTransaction) => {
      transaction.oncomplete = () => {
        request.result.close();
        resolve();
      };
      change(request.result, transaction);
    };
    request.onerror = () => {
      reject(new Error('could not open'));
    };
    if (version) {
      request.onupgradeneeded = () => {
        if (request.transaction) run(request.transaction);
      };
    } else {
      request.onsuccess = () => {
        run(request.result.transaction(LISTS, 'readwrite'));
      };
    }
  });

const damageOne = () =>
  tamper((_, transaction) => {
    transaction.objectStore('answers').put({ at: 'yesterday', note: 'FIXTURE' }, 'bad');
  });

/** The browser fails to add, with this error, from the `after`-th entry on. */
const fail = (name: string, after = 0) => {
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
  const real = IDBObjectStore.prototype.add;
  let calls = 0;
  return vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
    this: IDBObjectStore,
    ...args
  ) {
    calls += 1;
    if (calls <= after) return real.apply(this, args);
    // Only fake-indexeddb's own method can make a request that fails as in a browser.
    const transaction = this.transaction as unknown as {
      _execRequestAsync: (request: { source: IDBObjectStore; operation: () => void }) => IDBRequest;
    };
    return transaction._execRequestAsync({
      source: this,
      operation: () => {
        throw new DOMException('FIXTURE', name);
      },
    }) as never;
  });
};

/** What clearing the browser's data does. */
const wipe = () =>
  new Promise<void>((resolve) => {
    indexedDB.deleteDatabase(DATABASE).onsuccess = () => {
      resolve();
    };
  });

const exportedBy = async (tab: ProgressStore) => {
  const file = await tab.export();
  if (!file) throw new Error('nothing to export');
  return JSON.parse(file.text) as Record<string, unknown[]> & { version: number };
};

describe('saving', () => {
  it('everything recorded survives a reload', async () => {
    const tab = await openTab();
    for (const n of [0, 1, 2]) await tab.record(answer(n));
    await tab.record({ ...everyKind(), answers: [] });
    expect((await openTab()).state.history).toEqual(everyKind());
  });

  it('an answer is shown at once, and is saved when record is done', async () => {
    const tab = await openTab();
    const saving = tab.record(answer(0));
    expect(tab.state.history).toEqual(answer(0));
    expect(tab.hasUnsaved).toBe(true);
    await saving;
    expect(tab.hasUnsaved).toBe(false);
    expect((await readSaved()).lists.answers).toHaveLength(1);
  });

  it('saved means written to disk: the browser is asked for that', async () => {
    const prototype = Object.getPrototypeOf(await database()) as IDBDatabase;
    const open = vi.spyOn(prototype, 'transaction');
    await add(answer(0));
    expect(open).toHaveBeenCalledWith(LISTS, 'readwrite', { durability: 'strict' });
  });

  it('answers recorded without waiting are all saved', async () => {
    const tab = await openTab();
    await Promise.all(Array.from({ length: 20 }, (_, n) => tab.record(answer(n))));
    expect((await openTab()).state.history).toEqual(answers(0, 20));
  });

  /** Runs `act` once, in the middle of a database operation. */
  const during = (operation: 'add' | 'getAll', act: () => void) => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
    const real = IDBObjectStore.prototype[operation] as (...args: unknown[]) => IDBRequest;
    const spy = vi.spyOn(IDBObjectStore.prototype, operation);
    spy.mockImplementationOnce(function (this: IDBObjectStore, ...args: unknown[]) {
      act();
      return real.apply(this, args) as never;
    });
  };

  it('an answer recorded while another is being written is saved too', async () => {
    const tab = await openTab();
    let second: Promise<void> | undefined;
    during('add', () => {
      second = tab.record(answer(1));
    });
    await tab.record(answer(0));
    await second;
    expect((await openTab()).state.history).toEqual(answers(0, 2));
  });

  it('an answer recorded while the log is read again stays on the screen', async () => {
    const tab = await openTab();
    await tab.record(answer(0));
    let second: Promise<void> | undefined;
    during('getAll', () => {
      second = tab.record(answer(1));
    });
    await tab.load();
    await second;
    expect(tab.state.history).toEqual(answers(0, 2));
  });

  it('an answer given before the log is read is kept with it', async () => {
    await add(answers(0, 5));
    const tab = new ProgressStore();
    tabs.push(tab);
    await Promise.all([tab.record(answer(5)), tab.load()]);
    expect(tab.state.history).toEqual(answers(0, 6));
  });

  it('a day can be planned only once the log is read', async () => {
    const tab = new ProgressStore();
    tabs.push(tab);
    expect(tab.state.ready).toBe(false);
    await tab.load();
    expect(tab.state).toMatchObject({ ready: true, loaded: true });
  });
});

const database = () =>
  new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      for (const list of LISTS) request.result.createObjectStore(list);
    };
    request.onsuccess = () => {
      resolve(request.result);
      request.result.close();
    };
  });

describe('two open tabs', () => {
  it('never write over each other', async () => {
    const [one, other] = [await openTab(), await openTab()];
    await Promise.all([one.record(answer(0)), other.record(answer(1))]);
    await Promise.all([other.record(answer(2)), one.record(answer(3))]);
    expect((await openTab()).state.history).toEqual(answers(0, 4));
  });

  it('show each other’s answers', async () => {
    const [one, other] = [await openTab(), await openTab()];
    await one.record(answer(0));
    await vi.waitFor(() => {
      expect(other.state.history).toEqual(answer(0));
    });
  });

  it('show each other’s imports', async () => {
    const [one, other] = [await openTab(), await openTab()];
    await one.import(answers(0, 3));
    await vi.waitFor(() => {
      expect(other.state.history).toEqual(answers(0, 3));
    });
  });

  it('share that an import was made, whose file is a copy', async () => {
    const [one, other] = [await openTab(), await openTab()];
    await one.record(answer(0));
    await one.import(answers(0, 3));
    expect(one.isExportDue()).toBe(false);
    await vi.waitFor(() => {
      expect(other.state.memo.imported?.entries).toBe(3);
    });
  });

  it('share that an export was made', async () => {
    const [one, other] = [await openTab(), await openTab()];
    await one.record(answer(0));
    one.exported();
    await vi.waitFor(() => {
      expect(other.state.memo.exported?.entries).toBe(1);
    });
  });
});

describe('a damaged entry', () => {
  it('stays where it is, is counted, and the rest works', async () => {
    await add(answers(0, 3));
    await damageOne();
    const tab = await openTab();
    expect(tab.state).toMatchObject({ unreadable: 1, problem: undefined, ready: true });
    expect(tab.state.history).toEqual(answers(0, 3));
    await tab.record(answer(3));
    await tab.import(answers(3, 6));
    expect((await readSaved()).lists.answers).toContainEqual({ at: 'yesterday', note: 'FIXTURE' });
    expect((await openTab()).state.history).toEqual(answers(0, 6));
  });

  it('goes into the export as it is', async () => {
    await add(answers(0, 3));
    await damageOne();
    const { answers: exported } = await exportedBy(await openTab());
    expect(exported).toHaveLength(4);
    expect(exported).toContainEqual({ at: 'yesterday', note: 'FIXTURE' });
  });
});

describe('a log from a newer version', () => {
  const upgrade = () =>
    tamper((db, transaction) => {
      db.createObjectStore('drawings');
      transaction.objectStore('drawings').put({ newer: true }, 'one');
    }, VERSION + 1);

  it('is not read and not written, and the learner is told', async () => {
    await add(answers(0, 3));
    await upgrade();
    const tab = await openTab();
    expect(tab.state).toMatchObject({ problem: 'newer', ready: false, loaded: false });
    await tab.record(answer(3));
    expect(tab.state.unsaved).toEqual(answer(3));
    await expect(tab.import(answer(4))).rejects.toThrow();
    expect((await exportedBy(await openTab())).answers).toHaveLength(3);
  });

  it('can be exported raw, with its own version', async () => {
    await add(answers(0, 3));
    await upgrade();
    const file = await exportedBy(await openTab());
    expect(file.version).toBe(VERSION + 1);
    expect(file.drawings).toEqual([{ newer: true }]);
    expect(file.answers).toEqual(answers(0, 3).answers);
  });

  it('that arrives while a tab is open leaves that tab’s new answers in its export', async () => {
    await add(answers(0, 3));
    const tab = await openTab();
    await upgrade();
    await tab.record(answer(3));
    const file = await exportedBy(tab);
    expect(file.version).toBe(VERSION);
    expect(file.answers).toEqual(answers(0, 4).answers);
  });
});

describe('a log from an older version', () => {
  afterEach(() => {
    vi.doUnmock('./log.ts');
    vi.resetModules();
  });

  it('opens whole when the version is raised, and so does its file', async () => {
    await add(answers(0, 3));
    await damageOne();
    vi.resetModules();
    vi.doMock('./log.ts', async (original) => ({
      ...(await original<typeof import('./log.ts')>()),
      VERSION: VERSION + 1,
    }));
    const [later, laterFile] = [await import('./store.ts'), await import('./file.ts')];
    const tab = new later.ProgressStore();
    tabs.push(tab);
    await tab.load();
    expect(tab.state).toMatchObject({ problem: undefined, ready: true, unreadable: 1 });
    await tab.record(answer(3));
    expect(tab.state.history).toEqual(answers(0, 4));
    const file = await exportedBy(tab);
    expect(file.version).toBe(VERSION + 1);
    expect(file.answers).toHaveLength(5);
    expect(await laterFile.readFile(fileOf(everyKind()))).toEqual({
      log: everyKind(),
      unreadable: 0,
    });
  });
});

describe('when the saved log goes while a tab is open', () => {
  it('an export has everything the tab holds', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    expect((await exportedBy(tab)).answers).toEqual(answers(0, 5).answers);
  });

  it('the next answer brings all of it back', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    await tab.record(answer(5));
    expect(tab.hasUnsaved).toBe(false);
    expect((await openTab()).state.history).toEqual(answers(0, 6));
  });

  it.each([
    ['an export', (tab: ProgressStore) => tab.export()],
    ['an import', (tab: ProgressStore) => tab.import(answers(0, 2))],
  ])('%s brings all of it back too', async (_, act) => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    await act(tab);
    await tab.record(answer(5));
    expect(tab.hasUnsaved).toBe(false);
    expect((await readSaved()).lists.answers).toHaveLength(6);
  });

  it('an import alone brings all of it back', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    await tab.import(answers(0, 2));
    expect((await readSaved()).lists.answers).toHaveLength(5);
  });

  it('an open tab brings all of it back when another tab is opened first', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    const later = await openTab();
    await vi.waitFor(() => {
      expect(later.state.history).toEqual(answers(0, 5));
    });
    expect((await readSaved()).lists.answers).toHaveLength(5);
  });

  it('what a tab holds and a read lacks is saved again', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 5));
    await wipe();
    await tab.load();
    expect((await openTab()).state.history).toEqual(answers(0, 5));
  });
});

describe('when the browser can’t save', () => {
  it('a full disk loses nothing: the answers are counted, exported and saved later', async () => {
    const tab = await openTab();
    await tab.record(answer(0));
    const full = fail('QuotaExceededError');
    await tab.record(answer(1));
    await tab.record(answer(2));
    expect(tab.state).toMatchObject({ problem: 'full', unsaved: answers(1, 3), ready: true });
    expect(tab.state.history).toEqual(answers(0, 3));
    expect(tab.hasUnsaved).toBe(true);
    expect((await exportedBy(tab)).answers).toEqual(answers(0, 3).answers);

    full.mockRestore();
    await tab.record(answer(3));
    expect(tab.state).toMatchObject({ problem: undefined, unsaved: emptyHistory() });
    expect((await openTab()).state.history).toEqual(answers(0, 4));
  });

  it('the browser asks before a tab with something unsaved is closed, and only then', async () => {
    const tab = await openTab();
    const stop = guardUnsaved(tab);
    const closing = () => !dispatchEvent(new Event('beforeunload', { cancelable: true }));
    expect(closing()).toBe(false);
    fail('QuotaExceededError');
    await tab.record(answer(0));
    expect(closing()).toBe(true);
    vi.restoreAllMocks();
    await tab.load();
    expect(closing()).toBe(false);
    stop();
  });

  it('an error of any other kind also counts as not saved', async () => {
    const tab = await openTab();
    const failing = fail('DataError');
    await tab.record(answer(0));
    expect(tab.state).toMatchObject({ problem: 'broken', unsaved: answer(0) });
    failing.mockRestore();
    expect((await readSaved()).lists.answers).toEqual([]);
  });

  it('an import that works saves what was not saved before', async () => {
    const tab = await openTab();
    const full = fail('QuotaExceededError');
    await tab.record(answer(0));
    full.mockRestore();
    await tab.import(answers(1, 3));
    expect(tab.state).toMatchObject({ problem: undefined, unsaved: emptyHistory() });
    expect((await openTab()).state.history).toEqual(answers(0, 3));
  });

  it('a browser that never answers is told as a log that can’t be opened', async () => {
    const tab = await openTab();
    vi.stubGlobal('indexedDB', { open: () => ({}) });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const saving = tab.record(answer(0));
    await vi.advanceTimersByTimeAsync(OPENS_WITHIN);
    await saving;
    vi.useRealTimers();
    expect(tab.state).toMatchObject({ problem: 'broken', unsaved: answer(0) });
  });

  it('a screen that fails does not stop the saving', async () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    const tab = await openTab();
    tab.subscribe(() => {
      throw new Error('FIXTURE');
    });
    await tab.record(answer(0));
    await tab.record(answer(1));
    expect(report).toHaveBeenCalled();
    expect(tab.state.problem).toBeUndefined();
    expect((await openTab()).state.history).toEqual(answers(0, 2));
  });

  it('trying again saves them', async () => {
    const tab = await openTab();
    const full = fail('QuotaExceededError');
    await tab.record(answer(0));
    full.mockRestore();
    await tab.load();
    expect(tab.state).toMatchObject({ problem: undefined, unsaved: emptyHistory() });
    expect(tab.hasUnsaved).toBe(false);
  });

  it.each([
    ['no database at all', undefined],
    [
      'site data turned off',
      {
        open: () => {
          throw new DOMException('denied', 'SecurityError');
        },
      },
    ],
  ])('blocked storage (%s) still lets the app be used, and is told', async (_, blocked) => {
    vi.stubGlobal('indexedDB', blocked);
    const tab = await openTab();
    expect(tab.state).toMatchObject({ problem: 'blocked', ready: true, unsaved: emptyHistory() });
    await tab.record(answer(0));
    expect(tab.state).toMatchObject({ problem: 'blocked', unsaved: answer(0) });
    expect((await exportedBy(tab)).answers).toEqual(answer(0).answers);
  });

  it('site data turned off in Chrome, which calls it an unknown error, is told as blocked', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new DOMException('denied', 'UnknownError');
      },
    });
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect((await openTab()).state).toMatchObject({ problem: 'blocked', ready: true });
  });

  it('a log that can’t be opened is told, and an export has only what the tab holds', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new DOMException('damaged', 'UnknownError');
      },
    });
    const tab = await openTab();
    expect(tab.state).toMatchObject({ problem: 'broken', ready: false });
    expect(await tab.export()).toBeUndefined();
  });

  it('a log that opens at the second try is joined with what was recorded meanwhile', async () => {
    await add(answers(0, 3));
    const { indexedDB: real } = globalThis;
    vi.stubGlobal('indexedDB', undefined);
    const tab = await openTab();
    await tab.record(answer(3));
    vi.stubGlobal('indexedDB', real);
    await tab.record(answer(4));
    expect(tab.state).toMatchObject({ loaded: true, problem: undefined });
    expect(tab.state.history).toEqual(answers(0, 5));
  });

  it('each error is known by its name', () => {
    expect(problemOf(new DOMException('', 'QuotaExceededError'))).toBe('full');
    expect(problemOf(new DOMException('', 'VersionError'))).toBe('newer');
    expect(problemOf(new DOMException('', 'SecurityError'))).toBe('blocked');
    for (const name of ['UnknownError', 'InvalidStateError', 'AbortError']) {
      expect(problemOf(new DOMException('', name)), name).toBe('broken');
    }
    expect(problemOf(undefined)).toBe('broken');
  });
});

describe('export and import', () => {
  const contentOf = async (tab: ProgressStore): Promise<History> => {
    const content = await readFile(new File([(await tab.export())?.text ?? ''], 'fixture.json'));
    if ('refused' in content) throw new Error(content.refused);
    return content.log;
  };

  it('bring everything to another browser', async () => {
    const tab = await openTab();
    await tab.record(everyKind());
    const log = await contentOf(tab);
    vi.stubGlobal('indexedDB', new IDBFactory());
    const other = await openTab();
    expect(other.state.history).toEqual(emptyHistory());
    expect(await other.import(log)).toBe(sizeOf(everyKind()));
    expect(other.state.history).toEqual(everyKind());
    expect((await openTab()).state.history).toEqual(everyKind());
  });

  it('import adds only what is new, says how many, and adds nothing the second time', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 10));
    expect(await tab.import(answers(5, 15))).toBe(5);
    expect(await tab.import(answers(5, 15))).toBe(0);
    expect(tab.state.history).toEqual(join(answers(0, 10), answers(5, 15)));
    expect((await openTab()).state.history).toEqual(answers(0, 15));
  });

  it('import adds all or nothing, and what was there stays', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 3));
    const full = fail('QuotaExceededError', 5);
    await expect(tab.import(answers(3, 20))).rejects.toMatchObject({ name: 'QuotaExceededError' });
    full.mockRestore();
    expect(tab.state.history).toEqual(answers(0, 3));
    expect((await openTab()).state.history).toEqual(answers(0, 3));
  });

  // Ten years of it are read in the file's test; the stand-in database is too slow for that here.
  it('a year of log is imported whole', async () => {
    const tab = await openTab();
    await tab.record(answers(0, 10));
    expect(await tab.import(answers(0, 3_000))).toBe(2_990);
    expect(sizeOf((await openTab()).state.history)).toBe(3_000);
  });

  it('there is no file when there is nothing to export', async () => {
    expect(await (await openTab()).export()).toBeUndefined();
  });

  it('the file is named by the day', async () => {
    const tab = await openTab();
    await tab.record(answer(0));
    expect((await tab.export())?.name).toMatch(/^tradeoff-progress-\d{4}-\d{2}-\d{2}\.json$/);
  });
});

describe('asking the browser to keep the data', () => {
  const browserSays = (isKept: boolean) => {
    const storage = {
      persisted: vi.fn(() => Promise.resolve(false)),
      persist: vi.fn(() => Promise.resolve(isKept)),
    };
    vi.stubGlobal('navigator', { storage });
    return storage;
  };

  it('happens once an answer is saved, and not again the same week when refused', async () => {
    const { persist } = browserSays(false);
    const tab = await openTab();
    expect(persist).not.toHaveBeenCalled();
    await tab.record(answer(0));
    await tab.record(answer(1));
    const later = await openTab();
    await later.record(answer(2));
    expect(persist).toHaveBeenCalledTimes(1);
    expect(tab.state.isKept).toBe(false);
  });

  it('is remembered when the browser agrees', async () => {
    browserSays(true);
    const tab = await openTab();
    await tab.record(answer(0));
    await vi.waitFor(() => {
      expect(tab.state.isKept).toBe(true);
    });
  });

  it('is left out where the browser has no say', async () => {
    vi.stubGlobal('navigator', {});
    const tab = await openTab();
    await tab.record(answer(0));
    expect(tab.state.isKept).toBeUndefined();
  });

  it('is not done when the answer could not be saved', async () => {
    const { persist } = browserSays(true);
    const tab = await openTab();
    fail('QuotaExceededError');
    await tab.record(answer(0));
    expect(persist).not.toHaveBeenCalled();
  });
});

it('an entry is saved under its content, so an equal one is the same record', async () => {
  const [entry] = answer(0).answers;
  if (!entry) throw new Error('no entry');
  const turned = Object.fromEntries(Object.entries(entry).reverse()) as typeof entry;
  expect(keyOf(turned)).toBe(keyOf(entry));
  expect(await add(answer(0))).toMatchObject({ added: 1 });
  expect(await add({ ...emptyHistory(), answers: [turned] })).toMatchObject({ added: 0 });
  expect((await readSaved()).lists.answers).toHaveLength(1);
});
