// What the learner did: a log, and all that is saved for the scheduler. When a topic is next due is
// worked out from it (boxes.ts), so two devices' logs are joined by putting them together.
import { CodeNumber, Day, OptionId, Slug } from '@tradeoff/content/schema';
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

export const isTest = ({ part }: { part: Part }) =>
  part === 'week-zero-test' || part === 'final-test';

/** What a line of a scoring guide was worth. */
export const Score = z.int().min(0).max(4);

/** The chat apps an AI session can run in. */
export const ChatApp = z.enum(['claude', 'chatgpt']);
export type ChatApp = z.output<typeof ChatApp>;

/** The scores a chat gave, with what is needed to compare them months apart. */
const scoring = {
  /** In the order of the guide's lines. */
  scores: z.array(Score).min(1).max(5),
  chat: ChatApp,
  /** The prompt's version: the content's, a dot, and that of the app's own part. */
  prompt: z.string().regex(/^\d+\.\d+$/),
  /** From the chat's result code, or tapped in by the learner. */
  source: z.enum(['code', 'self']),
};
const Scoring = z.strictObject(scoring);
export type Scoring = z.output<typeof Scoring>;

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

export const Answer = z
  .strictObject({
    ...when,
    topic: TopicId,
    scenario: Slug,
    card: z.enum(KINDS),
    part: Part,
    result: Result,
    confidence: Confidence,
    /** In a test, what was chosen, to be read again at the end; version 2 saved none. */
    picks: z
      .array(z.union([OptionId, Slug]))
      .min(1)
      .max(2)
      .optional(),
    reason: Slug.optional(),
    ...Scoring.partial().shape,
  })
  .refine(
    ({ card, scores, chat, prompt, source }) => {
      const given = [scores, chat, prompt, source].filter((one) => one !== undefined).length;
      return given === 0 || (given === 4 && card === 'defend');
    },
    { error: 'only a Defend has scores, and then with all that goes with them' },
  )
  .refine(({ part, picks }) => picks === undefined || isTest({ part }), {
    error: 'only a test keeps what was chosen',
  })
  .refine(({ picks, reason }) => reason === undefined || picks !== undefined, {
    error: 'a reason goes with a choice',
  });
export type Answer = z.output<typeof Answer>;

const session = { ...when, session: CodeNumber, weak: z.array(CodeNumber) };

/** An AI session done, with the decisions it found weak; those saved by version 1 have no scores. */
const SessionDone = z.union([z.strictObject(session), z.strictObject({ ...session, ...scoring })]);
export type SessionDone = z.output<typeof SessionDone>;

export const History = z.strictObject({
  answers: z.array(Answer),
  episodes: z.array(z.strictObject({ ...when, episode: Slug })),
  sessions: z.array(SessionDone),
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
  scoring?: Scoring,
): History => ({
  ...history,
  sessions: [...history.sessions, { ...stamp(now), session, weak: [...weak], ...scoring }],
});

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** In the order things happened, the same whichever device's log came first. */
export const inOrder = <T extends { at: string }>(log: readonly T[]): T[] =>
  [...log].sort(
    (a, b) => compareText(a.at, b.at) || compareText(JSON.stringify(a), JSON.stringify(b)),
  );

/** What a result code says, however its weak decisions are ordered; undefined without a code. */
function codeOf(done: SessionDone): string | undefined {
  if (!('source' in done) || done.source !== 'code') return undefined;
  const weak = [...done.weak].sort((a, b) => a - b);
  return JSON.stringify([done.session, done.scores, weak]);
}

/** Sessions in the order they were done. A code pasted on two devices counts once, the first time. */
export function sessionsOnce(sessions: History['sessions']): SessionDone[] {
  const seen = new Set<string>();
  return inOrder(sessions).filter((done) => {
    const code = codeOf(done);
    if (code === undefined) return true;
    if (seen.has(code)) return false;
    seen.add(code);
    return true;
  });
}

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
