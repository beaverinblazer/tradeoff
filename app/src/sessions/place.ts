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
  /** A mock review that Today offers again a week after it is put off. */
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
): Place => ({
  comesBack:
    lastMockReview(deck, history)?.number === number &&
    !isMockReviewOver(deck, history, addDays(today, PUT_OFF_DAYS)),
  isMonthly: monthlySession(deck, history, today, putOff)?.number === number,
  isAfterCourse: courseEnd(deck, episodesDone(history)) !== undefined,
});

export function putOffWords(session: Session, place: Place): string {
  if (session.kind === 'mock-review') {
    return `Your day goes on without it. ${whenPutOff(session, place.comesBack)}`;
  }
  if (place.isMonthly) return `Your day goes on without it. ${MONTHLY_PUT_OFF}`;
  return place.isAfterCourse
    ? 'Put it off and go on with your day. It stays in the list of AI sessions, and once a month Today offers one of them.'
    : 'Put it off and go on with the next episode. It stays in the list of AI sessions, and comes up again in a week.';
}
