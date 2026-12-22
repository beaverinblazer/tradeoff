// Every number the scheduler uses, in one place.
import type { CardKind, SessionKind } from '@tradeoff/content/schema';

/** Days until the next review, by box. Box 0 is due the same day. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35, 75, 150] as const;
export const LAST_BOX = INTERVAL_DAYS.length - 1;

/** How early a review may come, in days: a fifth of its interval, so 1 day of 7 and none of 3. */
export const earlyBy = (interval: number) => Math.floor(interval / 5);

/** From this box on (16 days) a decision is mastered: it also comes as messy cases. */
export const MASTERED_BOX = 4;

/** What a learner answers: a card of the content, or the AI pushing back on a choice. */
export type AnswerKind = CardKind | 'defend';

/** About how long each card takes, in seconds. */
export const SECONDS: Record<AnswerKind, number> = {
  fork: 30,
  shift: 20,
  ask: 30,
  price: 15,
  compare: 30,
  note: 15,
  messy: 60,
  defend: 90,
};

/** The day's parts, in seconds. */
export const REVIEW_SECONDS = 9 * 60;
export const NEW_SECONDS = 3 * 60;
export const EPISODE_SECONDS = 6 * 60;
/** About how long each kind of AI session takes, from opening the chat to the code. */
export const SESSION_SECONDS: Record<SessionKind, number> = {
  'boss-fight': 15 * 60,
  'your-design': 15 * 60,
  'teach-back': 10 * 60,
  'challenge-drill': 10 * 60,
  'field-mission': 10 * 60,
  'mock-review': 30 * 60,
};
/** A session put off does not take an episode's place again for so many days. */
export const PUT_OFF_DAYS = 7;
/** After the course: an AI session is offered so many days after the last one, or after the last episode. */
export const MONTH_DAYS = 30;
/** After the course: reviews and the messy case together. */
export const AFTER_COURSE_SECONDS = 5 * 60;

/** A card of a minute or more is slow, and a day has at most so many. */
export const isSlow = (kind: AnswerKind) => SECONDS[kind] >= 60;
export const SLOW_A_DAY = 3;

/** A topic answered wrong comes back after this many other cards. */
export const AGAIN_GAP = 3;

/** A question of the two tests: longer than a card of its kind, for nothing prepares for it. */
export const TEST_QUESTION_SECONDS = 60;
/** The first test and the first mock review are open for so many days from the first episode. */
export const BASELINE_DAYS = 7;

/** Fresh scenarios on a topic's first day. */
export const FIRST_DAY = { decision: 3, note: 1 } as const;
