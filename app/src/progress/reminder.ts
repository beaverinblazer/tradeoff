// When to ask: for an export, and for the browser's word that it keeps the data. The few dates this
// needs are in local storage, apart from the log: losing them costs one reminder too many.
import { Day } from '@tradeoff/content/schema';
import { z } from 'zod';
import { type LocalDay, addDays } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';
import { sizeOf } from './log.ts';

/** Without any copy, where the browser has not agreed to keep the data: Safari may clear it after a week. */
export const REMIND_FIRST_AFTER = 4;
/** With an older copy. */
export const REMIND_AFTER = 14;
/** The browser has agreed to keep the data, so only a lost device or a cleared browser is left. */
export const REMIND_AFTER_IF_KEPT = 30;
export const QUIET_FOR = 7;
export const ASK_AGAIN_AFTER = 7;

const Copy = z.object({ on: Day, entries: z.int() });

const Memo = z.object({
  /** The last export, and how many entries the log had. */
  exported: Copy.optional(),
  /** The last import: its file is a copy too, of the entries in it. */
  imported: Copy.optional(),
  /** "Not now" was pressed. */
  putOffOn: Day.optional(),
  /** The browser was asked to keep the data. */
  askedOn: Day.optional(),
  /** How many unreadable entries the learner has been told of. */
  toldUnreadable: z.int().optional(),
});
export type Memo = z.output<typeof Memo>;

const KEY = 'tradeoff-reminders';

export function readMemo(): Memo {
  try {
    return Memo.parse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    return {};
  }
}

export function writeMemo(memo: Memo): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(memo));
  } catch {
    // Storage is full or blocked: the memo then lasts as long as the tab.
  }
}

/** Fewer than `days` days ago. A date ahead comes from a clock that was wrong, and counts as none. */
const isWithin = (days: number, day: LocalDay | undefined, today: LocalDay) =>
  day !== undefined && day <= addDays(today, 1) && today < addDays(day, days);

/** The newest copy the learner has. */
export const lastCopy = ({ exported, imported }: Memo) =>
  imported && (!exported || imported.on >= exported.on) ? imported : exported;

/** Whether to remind the learner to export: something is new, and the last copy is old. */
export function isExportDue(
  history: History,
  memo: Memo,
  isKept: boolean,
  today: LocalDay,
): boolean {
  const copy = lastCopy(memo);
  if (sizeOf(history) <= (copy?.entries ?? 0)) return false;
  const first = [history.answers[0], history.episodes[0], history.sessions[0]]
    .flatMap((entry) => (entry ? [entry.day] : []))
    .sort()[0];
  const days = isKept ? REMIND_AFTER_IF_KEPT : copy ? REMIND_AFTER : REMIND_FIRST_AFTER;
  return !isWithin(days, copy?.on ?? first, today) && !isWithin(QUIET_FOR, memo.putOffOn, today);
}

export const mayAskToKeep = ({ askedOn }: Memo, today: LocalDay): boolean =>
  !isWithin(ASK_AGAIN_AFTER, askedOn, today);
