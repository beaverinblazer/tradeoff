// What a browser has saved for a learner, and whether an update left it alone.

/** Read in the page: the keys of the log's entries, which are their contents, and local storage. */
export const savedBy = `new Promise((resolve, reject) => {
  const opening = indexedDB.open('tradeoff-progress');
  opening.onerror = () => reject(opening.error);
  opening.onsuccess = async () => {
    const db = opening.result;
    const log = {};
    for (const list of db.objectStoreNames) {
      log[list] = await new Promise((resolve) => {
        const asked = db.transaction(list).objectStore(list).getAllKeys();
        asked.onsuccess = () => resolve(asked.result);
      });
    }
    db.close();
    resolve({ log, small: { ...localStorage } });
  };
})`;

/** What of `before` is gone or another in `after`, as lines; what has come since is no matter. */
export function changedIn(before, after) {
  const lost = Object.entries(before.log).flatMap(([list, keys]) =>
    keys.filter((key) => !after.log[list]?.includes(key)).map((key) => `gone from ${list}: ${key}`),
  );
  const small = Object.entries(before.small)
    .filter(([name, text]) => after.small[name] !== text)
    .map(([name]) => `${name} is not what it was`);
  return [...lost, ...small];
}
