// What the learner is told about a pasted code and a session put off, in plain words.
import type { Session } from '@tradeoff/content/schema';
import { counted } from '../progress/words.ts';
import type { Expected, Refusal } from './code.ts';

const AGAIN = 'Copy the code block again, or tap the scores in below.';

export function refusalText(refused: Refusal, { kind, lines }: Expected): string {
  const other = kind === 'session' ? 'another session' : 'something else';
  switch (refused.why) {
    case 'no-code':
      return 'There is no result code in this text. It starts with TR1 and is in a block of its own at the end of the chat. If the chat has not written one, ask it for the result code.';
    case 'cut-off':
      return `The code is not whole: something is missing or changed. ${AGAIN}`;
    case 'check-digit':
      return `The code’s last digit does not fit the rest, so something in it is wrong. ${AGAIN} Chats sometimes add up wrong: you can ask it to work out the check digit again.`;
    case 'other-version':
      return 'This code is from another version of Tradeoff, so this one can’t read it. Reload the page, or tap the scores in below.';
    case 'other-session':
      return `This code is from ${other}, not from this one. Look for the code in this one’s chat.`;
    case 'count':
      return `This code has ${counted(refused.found, 'score')}, and this one needs ${lines}. Ask the chat for a code with one score for each line of the guide, or tap them in below.`;
    case 'range':
      return 'A score in this code is above 4, and scores go from 0 to 4. Ask the chat to correct it, or tap the scores in below.';
    case 'weak':
      return `This code names decision ${refused.decision} as weak, and this session is not about it. Ask the chat to correct it, or tap the result in below.`;
  }
}

/**
 * Where a mock review is after “Not now”. Only the last one the learner has come to is offered again,
 * and that of week 0 has no second week to come back in.
 */
export function whenPutOff({ after }: Pick<Session, 'after'>, isLast: boolean): string {
  const place = 'You find it in the list of AI sessions';
  if (after === undefined) {
    return `${place}. It shows where you started only if you do it in your first week.`;
  }
  return isLast ? `${place}, and Today offers it again in a week.` : `${place}.`;
}

/** Said wherever scores are shown. */
export const COACHING =
  'The scores are coaching notes, not measurements: the chat gave them, and it can be wrong.';
