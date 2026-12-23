// The learner's day: what it holds, what of it is done, and what comes next. Worked out from the log
// every time, so that leaving and coming back needs nothing else.
import type { Episode, Session } from '@tradeoff/content/schema';
import { found } from '../cards/library.ts';
import type { Content } from '../content/content.ts';
import { episodeName } from '../episode/parts.ts';
import type { Begun } from '../episode/place.ts';
import { episodesDone } from '../schedule/boxes.ts';
import { type LocalDay, addDays, localDay } from '../schedule/days.ts';
import type { Deck } from '../schedule/deck.ts';
import {
  type Answer,
  type History,
  type SessionDone,
  believable,
  isTest,
  recordEpisode,
  sessionsOnce,
} from '../schedule/history.ts';
import { type Asked, type Plan, type PlannedCard, planDay, secondsOf } from '../schedule/plan.ts';
import { FIRST_DAY, PUT_OFF_DAYS } from '../schedule/rules.ts';
import { type PutOff, courseEnd, isMockReviewOver, sessionsLeft } from '../schedule/sessions.ts';

/** One thing to do. */
export type Step =
  | {
      part: 'reviews' | 'messy' | 'new';
      card: PlannedCard;
      /** It comes back, because the last answer on it today was wrong. */
      isAgain: boolean;
    }
  | { part: 'session'; session: Session }
  | { part: 'episode'; episode: Episode };

export interface DayPart {
  id: Step['part'];
  title: string;
  /** The same in two parts, for a list: what it is called, and what it is. */
  name: string;
  about?: string;
  /** Of an episode: the unit it is in. */
  unit?: number;
  /** Cards, or 1 for an episode or a session. Their sum doesn't grow with wrong answers. */
  done: number;
  left: number;
  /** Cards still to come once more after a wrong answer, in neither of the two. */
  again: number;
  secondsDone: number;
  secondsLeft: number;
}

export interface Day {
  day: LocalDay;
  /** In the order they come; only those with something in them. */
  parts: readonly DayPart[];
  next: Step | undefined;
  /** A mock review on offer, beside the day: in none of its parts or times. */
  mockReview:
    | {
        session: Session;
        seconds: number;
        /** Put off today, it is offered again in a week. */
        comesBack: boolean;
      }
    | undefined;
  /** After the course, the session of the month, beside the day too. */
  monthly:
    | {
        session: Session;
        seconds: number;
        /** The last time it was done, if it was. */
        last: SessionDone | undefined;
      }
    | undefined;
  /** How many Defends may still follow an answer today. */
  defends: number;
  /** So many reviews wait that there is no episode today. */
  isForReviews: boolean;
  /**
   * Reviews that the day began with have no room any more: cards that come once more, or a Defend,
   * took their time. How many would not add up: a shorter one can come in for a longer one.
   */
  isCutShort: boolean;
  /** The next episode is behind the final test. */
  waitsForTest: boolean;
  /** The first episode is done. */
  isCourseBegun: boolean;
  /** Every episode is done. */
  isCourseDone: boolean;
  /**
   * The course ended today, or on the last day with anything done: so who closed the page then, or
   * was at it past midnight, still finds it said.
   */
  isJustFinished: boolean;
  /** After the last episode: the AI sessions of the course that are still to come. */
  sessionsLeft: readonly Session[];
  /** Of the course's episodes. */
  episodes: { done: number; all: number };
  /** The day is done, and what is left or done since then was asked for on top. */
  isOnTop: boolean;
  /** Once nothing is left: what the learner may go on with, and how long it takes. */
  more: More | undefined;
}

export type More = Exclude<Step, { card: PlannedCard }> & { seconds: number };

/** The part of the day an answer was given in. A Defend is extra, and in none. */
function partOf({ card, part }: Answer): DayPart['id'] | undefined {
  if (card === 'defend') return undefined;
  if (card === 'messy') return 'messy';
  return part === 'new' ? 'new' : 'reviews';
}

/**
 * Of one part's cards of today, in order: which come once more, after a wrong answer. The day counts on
 * one review of a topic, and on its first day on as many cards as it opens with.
 */
function onceMore(id: DayPart['id'], cards: readonly Pick<Answer, 'topic'>[]): boolean[] {
  const had = new Map<Answer['topic'], number>();
  return cards.map(({ topic }) => {
    const before = had.get(topic) ?? 0;
    had.set(topic, before + 1);
    const planned = id === 'new' ? FIRST_DAY[typeof topic === 'number' ? 'decision' : 'note'] : 1;
    return before >= planned;
  });
}

/** What an episode or a session is called. */
export const titleOf = (one: Exclude<Step, { card: PlannedCard }>): string =>
  one.part === 'session'
    ? `AI session: ${one.session.title}`
    : `${episodeName(one.episode)}: ${one.episode.title}`;

/** `putOff`: the AI sessions the learner has put off. `asked`: the episode asked for on top. */
export function dayOf(
  content: Content,
  deck: Deck,
  history: History,
  now: Date,
  putOff: PutOff = {},
  asked?: Asked,
): Day {
  const day = localDay(now);
  const plan = planDay(deck, history, day, putOff, asked);
  const near = believable(history, day);
  const done = episodesDone(near);
  const end = courseEnd(deck, done);
  const episodeOf = (id: string) =>
    found(
      content.episodes.find((episode) => episode.id === id),
      `episode "${id}"`,
    );

  const answers = history.answers.filter((answer) => answer.day === day && !isTest(answer));
  const episodes = deck.episodes.filter(({ id }) => done.get(id)?.day === day);
  const numbers = new Set(
    sessionsOnce(history.sessions).flatMap((one) => (one.day === day ? one.session : [])),
  );
  const sessions = content.sessions.filter(
    ({ number, kind }) => numbers.has(number) && kind !== 'mock-review',
  );
  const sessionOf = (number: number | undefined) =>
    content.sessions.find((one) => one.number === number);
  const session = sessionOf(plan.session);
  const mockReview = sessionOf(plan.mockReview);
  const monthly = sessionOf(plan.monthly);
  const episode = plan.episode === undefined ? undefined : episodeOf(plan.episode);
  // What the episode will open is part of the day before it is open.
  const openedBy = ({ id }: Episode) =>
    planDay(deck, recordEpisode(history, id, now), day, putOff).fresh;
  const fresh = episode ? openedBy(episode) : plan.fresh;

  const cards = (id: DayPart['id'], title: string, left: readonly PlannedCard[]): DayPart => {
    const given = answers.filter((answer) => partOf(answer) === id);
    // A messy case was its decision's review of today, so another review of it comes once more.
    const before = answers.filter(
      (answer) => partOf(answer) === id || (id === 'reviews' && partOf(answer) === 'messy'),
    );
    const flags = onceMore(id, [...before, ...left]);
    const cardsLeft = flags.slice(before.length);
    return {
      id,
      title,
      name: title,
      done: before.filter((answer, i) => partOf(answer) === id && flags[i] === false).length,
      left: cardsLeft.filter((isAgain) => !isAgain).length,
      again: cardsLeft.filter((isAgain) => isAgain).length,
      secondsDone: secondsOf(deck, given),
      secondsLeft: secondsOf(deck, left),
    };
  };
  const whole = (
    id: DayPart['id'],
    words: Pick<DayPart, 'title' | 'name' | 'about' | 'unit'>,
    seconds: number,
    isDone: boolean,
  ): DayPart => ({
    id,
    ...words,
    done: isDone ? 1 : 0,
    left: isDone ? 0 : 1,
    again: 0,
    secondsDone: isDone ? seconds : 0,
    secondsLeft: isDone ? 0 : seconds,
  });
  const secondsOfSession = (one: Session) =>
    deck.sessions.find(({ number }) => number === one.number)?.seconds ?? 0;
  const sessionPart = (one: Session, isDone: boolean) =>
    whole(
      'session',
      {
        title: titleOf({ part: 'session', session: one }),
        name: one.title,
        about: 'AI session',
      },
      secondsOfSession(one),
      isDone,
    );
  const episodePart = (one: Episode, isDone: boolean) =>
    whole(
      'episode',
      {
        title: titleOf({ part: 'episode', episode: one }),
        name: one.title,
        about: episodeName(one),
        unit: one.unit,
      },
      deck.times.episode(one.id),
      isDone,
    );

  const moreOf = (more: NonNullable<Plan['more']>): More | undefined => {
    if ('session' in more) {
      const one = sessionOf(more.session);
      return one && { part: 'session', session: one, seconds: secondsOfSession(one) };
    }
    const one = episodeOf(more.episode);
    return {
      part: 'episode',
      episode: one,
      seconds: deck.times.episode(one.id) + secondsOf(deck, openedBy(one)),
    };
  };

  const parts = [
    cards('reviews', 'Reviews', plan.reviews),
    cards('messy', 'Messy case', plan.messy ? [plan.messy] : []),
    ...sessions.map((one) => sessionPart(one, true)),
    ...(session ? [sessionPart(session, false)] : []),
    ...episodes.map(({ id }) => episodePart(episodeOf(id), true)),
    ...(episode ? [episodePart(episode, false)] : []),
    cards('new', 'New decisions', fresh),
  ].filter((part) => part.done + part.left + part.again > 0);

  const isBefore = (one: { day: string }) => one.day < day;
  const morning = planDay(
    deck,
    {
      answers: near.answers.filter(isBefore),
      episodes: near.episodes.filter(isBefore),
      sessions: near.sessions.filter(isBefore),
    },
    day,
    putOff,
  );
  const kept = new Set(
    [...answers, ...plan.reviews, ...(plan.messy ? [plan.messy] : [])].map(({ topic }) => topic),
  );

  const isAgain = (part: DayPart['id'], card: PlannedCard): boolean => {
    if (part === 'reviews') {
      return answers.findLast(({ topic }) => topic === card.topic)?.result === 'wrong';
    }
    const given = answers.filter((answer) => partOf(answer) === part);
    return onceMore(part, [...given, card]).at(-1) === true;
  };
  const step = (part: 'reviews' | 'messy' | 'new', card: PlannedCard | undefined) =>
    card && { part, card, isAgain: isAgain(part, card) };
  return {
    day,
    parts,
    next:
      step('reviews', plan.reviews[0]) ??
      step('messy', plan.messy) ??
      (session && { part: 'session', session }) ??
      (episode && { part: 'episode', episode }) ??
      step('new', plan.fresh[0]),
    mockReview: mockReview && {
      session: mockReview,
      seconds: secondsOfSession(mockReview),
      comesBack: !isMockReviewOver(deck, history, addDays(day, PUT_OFF_DAYS)),
    },
    monthly: monthly && {
      session: monthly,
      seconds: secondsOfSession(monthly),
      last: sessionsOnce(near.sessions).findLast((one) => one.session === monthly.number),
    },
    defends: plan.defends,
    isForReviews: plan.isForReviews,
    isCutShort: morning.reviews.some(({ topic }) => !kept.has(topic)),
    waitsForTest: plan.finalTest.length > 0,
    isCourseBegun: done.size > 0,
    isCourseDone: end !== undefined,
    isJustFinished:
      end !== undefined &&
      [...near.answers, ...near.episodes, ...near.sessions].every((one) => one.day <= end),
    sessionsLeft: sessionsLeft(deck, near, day, putOff).flatMap(
      ({ number }) => sessionOf(number) ?? [],
    ),
    episodes: {
      done: deck.episodes.filter(({ id }) => done.has(id)).length,
      all: deck.episodes.length,
    },
    isOnTop: asked?.day === day,
    more: plan.more && moreOf(plan.more),
  };
}

export const partsDone = ({ done, all }: Begun) => `${done} of ${all} parts done`;

/** The day as Today tells it: what is behind the learner in an episode they have begun is done. */
export function withBegun(day: Day, begun: Begun): Day {
  const title = titleOf({ part: 'episode', episode: begun.episode });
  const share = begun.done / begun.all;
  const parts = day.parts.map((part) =>
    part.title === title
      ? {
          ...part,
          about: `${episodeName(begun.episode)}, ${partsDone(begun)}`,
          secondsDone: share * part.secondsLeft,
          secondsLeft: (1 - share) * part.secondsLeft,
        }
      : part,
  );
  return { ...day, parts };
}

/** Whether that is the episode. */
export const isEpisode = (step: Step | More | undefined, { episode }: Begun) =>
  step?.part === 'episode' && step.episode.id === episode.id;

/**
 * How many episodes have come since the learner finished the course, until they do one of them.
 * `finished`: how many there were then. The log can't tell: it looks the same for who never got further.
 */
export const newSince = ({ episodes: { done, all } }: Pick<Day, 'episodes'>, finished?: number) =>
  done === finished ? all - done : 0;

const sum = (parts: readonly DayPart[], of: (part: DayPart) => number) =>
  parts.reduce((total, part) => total + of(part), 0);

export const totals = ({ parts }: Pick<Day, 'parts'>) => ({
  done: sum(parts, ({ done }) => done),
  left: sum(parts, ({ left }) => left),
  secondsDone: sum(parts, ({ secondsDone }) => secondsDone),
  secondsLeft: sum(parts, ({ secondsLeft }) => secondsLeft),
});

/** Never none, for there is still something. */
export const minutesIn = (seconds: number) => Math.max(Math.round(seconds / 60), 1);

/** "about 9 minutes". */
export function aboutMinutes(seconds: number): string {
  const minutes = minutesIn(seconds);
  return `about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}
