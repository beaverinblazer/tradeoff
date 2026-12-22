// The exported file: the app's name, the version and the lists of the log, as JSON. Nothing in it
// says whose it is, or which device or browser it comes from.
import { z } from 'zod';
import type { History } from '../schedule/history.ts';
import type { LocalDay } from '../schedule/days.ts';
import { type RawLists, VERSION, readLog } from './log.ts';

const APP = 'tradeoff';

/** Far above any real log (some 80 years of it), and small enough for a phone to read. */
export const LARGEST_FILE = 50 * 1024 * 1024;

const Envelope = z.looseObject({ app: z.literal(APP), version: z.int().min(1) });
const Lists = z.object({
  answers: z.array(z.unknown()),
  episodes: z.array(z.unknown()),
  sessions: z.array(z.unknown()),
});

export const fileName = (today: LocalDay) => `tradeoff-progress-${today}.json`;

export const fileText = (version: number, lists: RawLists): string =>
  JSON.stringify({ ...lists, app: APP, version });

/** Why a file can't be imported. */
export type Refusal = 'too-large' | 'not-readable' | 'damaged' | 'not-ours' | 'newer';

export type FileContent = { log: History; unreadable: number } | { refused: Refusal };

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** What a file holds, checked; nothing is written. */
export async function readFile(file: Blob): Promise<FileContent> {
  if (file.size > LARGEST_FILE) return { refused: 'too-large' };
  const text = await file.text().catch(() => undefined);
  if (text === undefined) return { refused: 'not-readable' };
  const json = parse(text);
  if (json === undefined) return { refused: 'damaged' };
  const envelope = Envelope.safeParse(json);
  if (!envelope.success) return { refused: 'not-ours' };
  if (envelope.data.version > VERSION) return { refused: 'newer' };
  const lists = Lists.safeParse(json);
  return lists.success ? readLog(lists.data) : { refused: 'damaged' };
}
