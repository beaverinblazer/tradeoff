// Where a session stands today, and what “Not now” does there.
import type { Session } from '@tradeoff/content/schema';
import { episodesDone } from '../schedule/boxes.ts';
import { type LocalDay, addDays } from '../schedule/days.ts';
import type { Deck } from '../schedule/deck.ts';
import type { History } from '../schedule/history.ts';
import { PUT_OFF_DAYS } from '../schedule/rules.ts';
import {
  type PutOff,
  courseEnd,
  isMockReviewOver,
  lastMockReview,
  monthlySession,
} from '../schedule/sessions.ts';
import { MONTHLY_PUT_OFF, whenPutOff } from './words.ts';

export interface Place {
  /** Put off today, it comes up again in a week. */
  comesBack: boolean;
  /** The session of the month, which Today offers. */
  isMonthly: boolean;
  isAfterCourse: boolean;
}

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
    isAfterCourse: end !== undefined,
  };
};

export function putOffWords(session: Session, place: Place): string {
  if (session.kind === 'mock-review') {
    return `Your day goes on without it. ${whenPutOff(session, place.comesBack)}`;
  }
  if (place.isMonthly) return `Your day goes on without it. ${MONTHLY_PUT_OFF}`;
  const goOn = place.isAfterCourse ? 'your day' : 'the next episode';
  const then = place.comesBack
    ? 'comes up again in a week'
    : 'once a month Today offers one of them';
  return `Put it off and go on with ${goOn}. It stays in the list of AI sessions, and ${then}.`;
}
