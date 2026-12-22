// Every number the scheduler uses, in one place.
import type { CardKind, SessionKind } from '@tradeoff/content/schema';

/**
 * Days until a decision's next review, by box; box 0 is due the same day. Boxes are worked out from the
 * log each time, so a change here holds for answers given before it too.
 */
export const INTERVAL_DAYS = [0, 1, 4, 16, 45, 120] as const;
export const LAST_BOX = INTERVAL_DAYS.length - 1;
/** The same for a concept note, which is one fact with a few cards: fewer steps. */
export const NOTE_INTERVAL_DAYS = [0, 1, 7, 35, 150] as const;

/** How early a review may come, in days: a fifth of its interval, so 3 days of 16 and none of 4. */
export const earlyBy = (interval: number) => Math.floor(interval / 5);

/** From this box on (16 days) a decision is mastered: it also comes as messy cases. */
export const MASTERED_BOX = 3;

/** What a learner answers: a card of the content, or the AI pushing back on a choice. */
export type AnswerKind = CardKind | 'defend';

/**
 * How long a card or an episode takes is worked out from its words (cards/reading.ts) with these three.
 * They are estimates: no learner was timed.
 */
export const WORDS_A_MINUTE = 220;
/** For each thing a question asks for: an answer, a reason, a cost. */
export const THINK_SECONDS = 10;
/** For a number that has to be worked out. */
export const RECKON_SECONDS = 30;
/** For a look at an episode's diagram. */
export const DIAGRAM_SECONDS = 15;
/** What a card or an episode takes, about, where its own words can't be asked: it has left the course. */
export const TYPICAL: Readonly<Record<AnswerKind | 'episode', number>> = {
  fork: 95,
  shift: 60,
  ask: 75,
  price: 60,
  compare: 70,
  note: 50,
  messy: 95,
  defend: 90,
  episode: 6 * 60,
};

/** A day at its longest, in seconds: the reviews get what its other parts leave. */
export const DAY_SECONDS = 20 * 60;
/** The first cards of what an episode opens. */
export const NEW_SECONDS = 4 * 60;
/** When the reviews that wait would take longer than this, the day is theirs, without an episode. */
export const HOLD_SECONDS = 15 * 60;
/** But no more than so many days learned in a row. */
export const REVIEW_DAYS_IN_A_ROW = 1;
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
/** After the course: reviews and the messy case together, at most. */
export const AFTER_COURSE_SECONDS = 10 * 60;

/** A messy case and a Defend are slow, and a day has at most so many. */
export const isSlow = (kind: AnswerKind) => kind === 'messy' || kind === 'defend';
export const SLOW_A_DAY = 3;

/** A topic answered wrong comes back after this many other cards. */
export const AGAIN_GAP = 3;

/** A question of the two tests: longer than a card of its kind, for nothing prepares for it. */
export const TEST_QUESTION_SECONDS = 60;
/** The first test and the first mock review are open for so many days from the first episode. */
export const BASELINE_DAYS = 7;

/** Fresh scenarios on a topic's first day. */
export const FIRST_DAY = { decision: 3, note: 1 } as const;
