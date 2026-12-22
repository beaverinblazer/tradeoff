// The saved log as a set of entries: reading it entry by entry, and joining two logs. Pure functions.
import type { z } from 'zod';
import { History, emptyHistory, inOrder } from '../schedule/history.ts';

/** The version of what is saved and exported. A change to an entry's shape raises it. */
export const VERSION = 1;

/** The lists of the log; each is a store in the database and a list in the file. */
export const LISTS = History.keyof().options;

/** Lists of entries by name, before anything in them is checked. */
export type RawLists = Record<string, readonly unknown[]>;

/** What an entry is known by: its content, whatever order its fields come in. */
export const keyOf = (entry: object): string =>
  JSON.stringify(Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : 1)));

const byKey = <E extends object>(entries: readonly E[]) =>
  new Map(entries.map((entry) => [keyOf(entry), entry]));

const joinLists = <E extends { at: string }>(one: readonly E[], other: readonly E[]): E[] =>
  inOrder([...byKey([...one, ...other]).values()]);

/** Both logs together, equal entries once: the same whichever comes first. */
export const join = (one: History, other: History): History => ({
  answers: joinLists(one.answers, other.answers),
  episodes: joinLists(one.episodes, other.episodes),
  sessions: joinLists(one.sessions, other.sessions),
});

/** The log with entries just recorded at its end: quick, however long the log is. */
export const append = (log: History, entries: History): History => ({
  answers: [...log.answers, ...entries.answers],
  episodes: [...log.episodes, ...entries.episodes],
  sessions: [...log.sessions, ...entries.sessions],
});

function newIn<E extends object>(entries: readonly E[], known: readonly E[]): E[] {
  const keys = byKey(known);
  return [...byKey(entries)].filter(([key]) => !keys.has(key)).map(([, entry]) => entry);
}

/** What `log` has that `known` has not. */
export const without = (log: History, known: History): History => ({
  answers: newIn(log.answers, known.answers),
  episodes: newIn(log.episodes, known.episodes),
  sessions: newIn(log.sessions, known.sessions),
});

export const sizeOf = ({ answers, episodes, sessions }: History): number =>
  answers.length + episodes.length + sessions.length;

/** The log in some raw lists, checked entry by entry, so that one bad entry costs only itself. */
export function readLog(lists: RawLists): { log: History; unreadable: number } {
  let unreadable = 0;
  const read = <E>(shape: z.ZodType<E>, entries: readonly unknown[] = []): E[] =>
    entries.flatMap((entry) => {
      const parsed = shape.safeParse(entry);
      if (parsed.success) return [parsed.data];
      unreadable += 1;
      return [];
    });
  const { answers, episodes, sessions } = History.shape;
  const log = {
    answers: read(answers.element, lists.answers),
    episodes: read(episodes.element, lists.episodes),
    sessions: read(sessions.element, lists.sessions),
  };
  return { log: join(log, emptyHistory()), unreadable };
}
