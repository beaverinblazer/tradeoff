// What the learner did: a log, and all that is saved for the scheduler. When a topic is next due is
// worked out from it (boxes.ts), so two devices' logs are joined by putting them together.
import { CodeNumber, Day, Slug } from '@tradeoff/content/schema';
import { z } from 'zod';
import { type LocalDay, addDays, localDay } from './days.ts';
import type { AnswerKind } from './rules.ts';

/** What is scheduled: a decision, by its number, or a concept note with practice, by its id. */
export const TopicId = z.union([CodeNumber, Slug]);
export type TopicId = z.output<typeof TopicId>;

/** Partial: another answer that earns credit, or the next answer over. */
export const Result = z.enum(['right', 'partial', 'wrong']);
export type Result = z.output<typeof Result>;

/** The confidence tap. */
export const Confidence = z.enum(['low', 'medium', 'high']);
export type Confidence = z.output<typeof Confidence>;

/** The part of the day a card belongs to, or the test it is in. */
export const Part = z.enum(['review', 'new', 'messy', 'week-zero-test', 'final-test']);
export type Part = z.output<typeof Part>;

const when = {
  /** The instant, always in UTC with milliseconds, so that instants compare as text. */
  at: z.iso.datetime({ precision: 3 }),
  /** The day it was where the learner was: the instant alone can't tell after a journey. */
  day: Day,
};

const KINDS = [
  'fork',
  'shift',
  'ask',
  'price',
  'compare',
  'note',
  'messy',
  'defend',
] as const satisfies readonly AnswerKind[];

export const Answer = z.strictObject({
  ...when,
  topic: TopicId,
  scenario: Slug,
  card: z.enum(KINDS),
  part: Part,
  result: Result,
  confidence: Confidence,
});
export type Answer = z.output<typeof Answer>;

export const History = z.strictObject({
  answers: z.array(Answer),
  episodes: z.array(z.strictObject({ ...when, episode: Slug })),
  /** AI sessions done, with the decisions each found weak. */
  sessions: z.array(z.strictObject({ ...when, session: CodeNumber, weak: z.array(CodeNumber) })),
});
export type History = z.output<typeof History>;

export const emptyHistory = (): History => ({ answers: [], episodes: [], sessions: [] });

const stamp = (now: Date): { at: string; day: LocalDay } => ({
  at: now.toISOString(),
  day: localDay(now),
});

export const recordAnswer = (
  history: History,
  answer: Omit<Answer, 'at' | 'day'>,
  now: Date,
): History => ({ ...history, answers: [...history.answers, { ...stamp(now), ...answer }] });

export const recordEpisode = (history: History, episode: string, now: Date): History => ({
  ...history,
  episodes: [...history.episodes, { ...stamp(now), episode }],
});

export const recordSession = (
  history: History,
  session: number,
  weak: readonly number[],
  now: Date,
): History => ({
  ...history,
  sessions: [...history.sessions, { ...stamp(now), session, weak: [...weak] }],
});

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** In the order things happened, the same whichever device's log came first. */
export const inOrder = <T extends { at: string }>(log: readonly T[]): T[] =>
  [...log].sort(
    (a, b) => compareText(a.at, b.at) || compareText(JSON.stringify(a), JSON.stringify(b)),
  );

/**
 * The log without what is dated more than a day ahead. A journey explains one day; more is a clock
 * that was wrong, and would keep topics away until its date. It counts again once that day is near.
 */
export function believable({ answers, episodes, sessions }: History, today: LocalDay): History {
  const tomorrow = addDays(today, 1);
  const isNear = ({ day }: { day: LocalDay }) => day <= tomorrow;
  return {
    answers: answers.filter(isNear),
    episodes: episodes.filter(isNear),
    sessions: sessions.filter(isNear),
  };
}

export const isTest = ({ part }: Pick<Answer, 'part'>) =>
  part === 'week-zero-test' || part === 'final-test';
