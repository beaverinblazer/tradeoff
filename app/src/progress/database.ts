// The log in the browser's IndexedDB. Each entry is a record under a key made from its content, and
// entries are only ever added, so two tabs can't write over each other. A connection is opened for
// each operation: phones drop idle ones, and an open one would hold up a newer version.
import type { History } from '../schedule/history.ts';
import { LISTS, type RawLists, VERSION, keyOf } from './log.ts';

export const DATABASE = 'tradeoff-progress';

/** Why the browser can't open or keep the log. */
export type Problem = 'blocked' | 'full' | 'newer' | 'broken';

/** Local storage refuses by name what Chrome's database refuses as an unknown error. */
function isSiteDataBlocked(): boolean {
  try {
    return localStorage.length < 0;
  } catch (error) {
    return error instanceof DOMException && error.name === 'SecurityError';
  }
}

export function problemOf(error: unknown): Problem {
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  if (name === 'QuotaExceededError') return 'full';
  if (name === 'VersionError') return 'newer';
  return name === 'SecurityError' || isSiteDataBlocked() ? 'blocked' : 'broken';
}

const failure = (error: DOMException | null) => error ?? new DOMException('stopped', 'AbortError');

const resultOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(failure(request.error));
    };
  });

/** How long the browser has to open the log before the learner is told that it can't. */
export const OPENS_WITHIN = 10_000;

interface Opened {
  db: IDBDatabase;
  /** There was no log, so it was made just now. */
  isNew: boolean;
}

/** Opens the log, making it if there is none; without a version, whichever version is there. */
async function open(version?: number): Promise<Opened> {
  const { indexedDB } = globalThis as { indexedDB?: IDBFactory | null };
  if (!indexedDB) throw new DOMException('no IndexedDB', 'SecurityError');
  const request = version ? indexedDB.open(DATABASE, version) : indexedDB.open(DATABASE);
  let isNew = false;
  request.onupgradeneeded = ({ oldVersion }) => {
    isNew = oldVersion === 0;
    const { result: db } = request;
    // An older log has its lists already, with everything in them.
    for (const list of LISTS) if (!db.objectStoreNames.contains(list)) db.createObjectStore(list);
  };
  const opening = resultOf(request);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      // Should it still open, nobody is waiting for it.
      opening.then(
        (db) => {
          db.close();
        },
        () => undefined,
      );
      reject(new DOMException('no answer', 'TimeoutError'));
    }, OPENS_WITHIN);
  });
  try {
    return { db: await Promise.race([opening, tooLate]), isNew };
  } finally {
    clearTimeout(timer);
  }
}

/** What is saved, unchecked. */
interface Saved {
  version: number;
  lists: RawLists;
  isNew: boolean;
}

async function allIn({ db, isNew }: Opened): Promise<Saved> {
  try {
    const names = [...db.objectStoreNames];
    const stores = db.transaction(names);
    const lists = names.map(
      async (name) => [name, await resultOf(stores.objectStore(name).getAll())] as const,
    );
    return { version: db.version, lists: Object.fromEntries(await Promise.all(lists)), isNew };
  } finally {
    db.close();
  }
}

/** Everything saved, unchecked. Fails if a newer version saved it. */
export const readSaved = async (): Promise<Saved> => allIn(await open(VERSION));

/** Everything saved, unchecked, whichever version saved it. */
export async function readSavedByAny(): Promise<Saved> {
  const opened = await open(VERSION).catch((error: unknown) => {
    if (problemOf(error) === 'newer') return open();
    throw error;
  });
  return allIn(opened);
}

/**
 * Adds the entries that are not there yet, all or none, and says how many that was, and whether
 * there was no log before. It ends only when the browser has written them to disk.
 */
export async function add(log: History): Promise<{ added: number; isNew: boolean }> {
  const { db, isNew } = await open(VERSION);
  try {
    let added = 0;
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(LISTS, 'readwrite', { durability: 'strict' });
      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onabort = () => {
        reject(failure(transaction.error));
      };
      for (const list of LISTS) {
        for (const entry of log[list]) {
          const request = transaction.objectStore(list).add(entry, keyOf(entry));
          request.onsuccess = () => {
            added += 1;
          };
          request.onerror = (event) => {
            // An equal entry is there already: that must not undo the others.
            if (request.error?.name === 'ConstraintError') event.preventDefault();
          };
        }
      }
    });
    return { added, isNew };
  } finally {
    db.close();
  }
}
