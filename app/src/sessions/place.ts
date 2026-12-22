// Where a session stands today, and what “Not now” does there.
import type { Session } from '@tradeoff/content/schema';
import { episodesDone } from '../schedule/boxes.ts';
import { type LocalDay, addDays } from '../schedule/days.ts';
import type { Deck } from '../schedule/deck.ts';
import type { History } from '../schedule/history.ts';
import { planDay } from '../schedule/plan.ts';
import { PUT_OFF_DAYS } from '../schedule/rules.ts';
import {
  type PutOff,
  courseEnd,
  isMockReviewOver,
  lastMockReview,
  monthlySession,
} from '../schedule/sessions.ts';
import { MONTHLY_PUT_OFF, whenPutOff } from './words.ts';

/** `day`: only cards, or nothing, are left today. */
export type Next = 'session' | 'final-test' | 'episode' | 'day';

export interface Place {
  /** Put off today, it comes up again in a week. */
  comesBack: boolean;
  /** The session of the month, which Today offers. */
  isMonthly: boolean;
  /** What the day goes on with once it is put off. */
  next: Next;
}

/** Asked of the plan itself, so that what is promised is what comes. */
function nextWithout(
  number: number,
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): Next {
  const plan = planDay(deck, history, today, { ...putOff, [number]: today });
  if (plan.session !== undefined) return 'session';
  if (plan.episode !== undefined) return 'episode';
  return plan.finalTest.length > 0 ? 'final-test' : 'day';
}

const NEXT: Readonly<Record<Next, string>> = {
  session: 'another AI session',
  'final-test': 'the final test',
  episode: 'the next episode',
  day: 'your day',
};

export const placeOf = (
  number: number,
  deck: Deck,
  history: History,
  today: LocalDay,
  putOff: PutOff,
): Place => {
  const end = courseEnd(deck, episodesDone(history));
  const isMock = deck.sessions.some((one) => one.number === number && one.isExtra);
  return {
    comesBack: isMock
      ? lastMockReview(deck, history)?.number === number &&
        !isMockReviewOver(deck, history, addDays(today, PUT_OFF_DAYS))
      : end === undefined || today <= end,
    isMonthly: monthlySession(deck, history, today, putOff)?.number === number,
    next: nextWithout(number, deck, history, today, putOff),
  };
};

export function putOffWords(session: Session, place: Place): string {
  if (session.kind === 'mock-review') {
    return `Your day goes on without it. ${whenPutOff(session, place.comesBack)}`;
  }
  if (place.isMonthly) return `Your day goes on without it. ${MONTHLY_PUT_OFF}`;
  const then = place.comesBack
    ? 'comes up again in a week'
    : 'once a month Today offers one of them';
  return `Put it off and go on with ${NEXT[place.next]}. It stays in the list of AI sessions, and ${then}.`;
}
