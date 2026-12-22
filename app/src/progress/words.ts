// What the learner is told about their progress, in plain words.
import type { LocalDay } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';
import type { Problem } from './database.ts';
import type { Refusal } from './file.ts';

const number = new Intl.NumberFormat('en-GB');

export const counted = (count: number, one: string, many = `${one}s`) =>
  `${number.format(count)} ${count === 1 ? one : many}`;

/** "120 answers, 8 episodes and 1 AI session"; what there is none of is left out. */
export function whatIsIn({ answers, episodes, sessions }: History): string {
  const parts = [
    answers.length > 0 ? [counted(answers.length, 'answer')] : [],
    episodes.length > 0 ? [counted(episodes.length, 'episode')] : [],
    sessions.length > 0 ? [counted(sessions.length, 'AI session')] : [],
  ].flat();
  const last = parts.pop();
  if (last === undefined) return 'nothing';
  return parts.length > 0 ? `${parts.join(', ')} and ${last}` : last;
}

export const dayInWords = (day: LocalDay) =>
  new Date(`${day}T00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const PROBLEMS: Record<Problem, string> = {
  blocked:
    'This window does not let Tradeoff save anything, so what you do here is lost when you close it. It may be a private window, or a browser setting that blocks site data.',
  full: 'Your browser has no room left to save. Free some space on this device, then try again.',
  newer:
    'Your progress was saved by a newer version of Tradeoff than this one. It is safe. Reload the page to get the newer version.',
  broken:
    'Your browser can’t open your saved progress just now. Nothing was written over it. Try again, or close the browser and open it again.',
};

/** In place of the problem's own words when reloading would lose something. */
export const NEWER_AND_UNSAVED =
  'A newer version of Tradeoff has taken over your progress, so this tab can’t save to it any more. Before you reload, export to a file. Then reload the page and import that file.';

export const REFUSALS: Record<Refusal, string> = {
  'too-large': 'This file is too large to be from Tradeoff.',
  'not-readable': 'The browser could not read this file. Choose it again.',
  damaged:
    'This file is damaged or cut off, so it can’t be read. Export it again on the other device.',
  'not-ours': 'This is not a file exported from Tradeoff.',
  newer:
    'This file is from a newer version of Tradeoff than this one. Reload the page to get the newer version, then import it again.',
};
