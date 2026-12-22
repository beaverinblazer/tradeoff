// The log in the browser's IndexedDB. Each entry is a record under a key made from its content, and
// entries are only ever added, so two tabs can't write over each other. A connection is opened for
// each operation: phones drop idle ones, and an open one would hold up a newer version.
import type { History } from '../schedule/history.ts';
import { LISTS, type RawLists, VERSION, keyOf } from './log.ts';

export const DATABASE = 'tradeoff-progress';

/** Why the browser can't open or keep the log. */
export type Problem = 'blocked' | 'full' | 'newer' | 'broken';

export function problemOf(error: unknown): Problem {
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  if (name === 'QuotaExceededError') return 'full';
  if (name === 'VersionError') return 'newer';
  if (name === 'SecurityError') return 'blocked';
  return 'broken';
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

/** Opens the log, making it if there is none; without a version, whichever version is there. */
async function open(version?: number): Promise<IDBDatabase> {
  const { indexedDB } = globalThis as { indexedDB?: IDBFactory | null };
  if (!indexedDB) throw new DOMException('no IndexedDB', 'SecurityError');
  const request = version ? indexedDB.open(DATABASE, version) : indexedDB.open(DATABASE);
  request.onupgradeneeded = () => {
    for (const list of LISTS) request.result.createObjectStore(list);
  };
  return resultOf(request);
}

async function allIn(db: IDBDatabase): Promise<{ version: number; lists: RawLists }> {
  try {
    const names = [...db.objectStoreNames];
    const stores = db.transaction(names);
    const lists = names.map(
      async (name) => [name, await resultOf(stores.objectStore(name).getAll())] as const,
    );
    return { version: db.version, lists: Object.fromEntries(await Promise.all(lists)) };
  } finally {
    db.close();
  }
}

/** Everything saved, unchecked. Fails if a newer version saved it. */
export const readSaved = async (): Promise<RawLists> => (await allIn(await open(VERSION))).lists;

/** Everything saved, unchecked, whichever version saved it. */
export async function readSavedByAny() {
  const db = await open(VERSION).catch((error: unknown) => {
    if (problemOf(error) === 'newer') return open();
    throw error;
  });
  return allIn(db);
}

/**
 * Adds the entries that are not there yet, all or none, and says how many that was. It ends only
 * when the browser has written them to disk.
 */
export async function add(log: History): Promise<number> {
  const db = await open(VERSION);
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
    return added;
  } finally {
    db.close();
  }
}
