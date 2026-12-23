// What this browser remembers, apart from the learner's log and never exported: the chat app, the
// sessions put off, the episode asked for on top of the day, how many episodes the course had when it
// was finished, the Defend whose result is still to come, and that the word on the new address was read.
import { CodeNumber, Day, OptionId, Slug } from '@tradeoff/content/schema';
import { useState } from 'preact/hooks';
import { z } from 'zod';
import type { LocalDay } from '../schedule/days.ts';
import { ChatApp, Confidence, Part } from '../schedule/history.ts';

/** A choice taken to the chat. It outlives a reload, which phones do behind the chat app. */
const WaitingDefend = z.object({
  /** When it was taken there. */
  at: z.iso.datetime({ precision: 3 }),
  topic: CodeNumber,
  scenario: Slug,
  part: Part,
  confidence: Confidence,
  option: OptionId,
  /** The reason that was tapped, on a fork. */
  reason: Slug.optional(),
  /** The cost the learner named, on a messy case. */
  cost: z.string().max(140).optional(),
});
export type WaitingDefend = z.output<typeof WaitingDefend>;

/** A part that can't be read costs only itself. */
const Memo = z.object({
  chat: ChatApp.optional().catch(undefined),
  /** The day each session was put off, by its number. */
  putOff: z.record(z.string(), Day).default({}).catch({}),
  /** One more episode, and the day it was asked for on. */
  asked: z.object({ day: Day, episode: Slug }).optional().catch(undefined),
  /** How many episodes the course had when the learner had done them all. */
  finished: z.int().positive().optional().catch(undefined),
  defend: WaitingDefend.optional().catch(undefined),
  /** The learner put away what says that Tradeoff has a new address. */
  knowsHome: z.boolean().optional().catch(undefined),
});
export type Memo = z.output<typeof Memo>;

const KEY = 'tradeoff-sessions';

/** Used where the browser refuses to store anything: it lasts as long as the tab. */
let held: Memo = { putOff: {} };

export function readMemo(): Memo {
  try {
    return Memo.parse(JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(held)));
  } catch {
    return held;
  }
}

/** Changes a part of the memo; undefined takes it out. */
export function changeMemo(change: { [K in keyof Memo]?: Memo[K] | undefined }): Memo {
  const memo = Memo.parse({ ...readMemo(), ...change });
  held = memo;
  try {
    localStorage.setItem(KEY, JSON.stringify(memo));
  } catch {
    // Full or blocked: what was held above is used, unless an older one is still readable.
  }
  return memo;
}

/** The learner said “Not now” to a session. */
export const putOffToday = (session: number, today: LocalDay) =>
  changeMemo({ putOff: { ...readMemo().putOff, [session]: today } });

/** The chat app the learner picked, and a way to change it. */
export function useChat(): [ChatApp | undefined, (chat: ChatApp | undefined) => void] {
  const [chat, setChat] = useState(() => readMemo().chat);
  return [
    chat,
    (next) => {
      changeMemo({ chat: next });
      setChat(next);
    },
  ];
}
