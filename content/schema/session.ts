// What an AI session's prompt is made of. The app adds how it goes, the grading step and the format
// of the result code (app/src/sessions/prompt.ts), and the content check measures the whole.
import { z } from 'zod';
import { CodeNumber, Slug, Text, UnitNumber } from './common.ts';

/** How many designs a challenge drill pitches, one after the other. */
export const PITCHES = 3;

/** One line of the scoring guide, with what each score from 0 to 4 looks like. */
const GuideLine = z.strictObject({
  dimension: Text,
  scores: z.tuple([Text, Text, Text, Text, Text]),
});

/** A whole prompt longer than this may not fit a chat app's link. */
export const MAX_PROMPT = 6000;

export const SessionKind = z.enum([
  'boss-fight',
  'your-design',
  'teach-back',
  'challenge-drill',
  'field-mission',
  'mock-review',
]);
export type SessionKind = z.output<typeof SessionKind>;

/** How many dimensions a kind is scored on, where that is fixed. */
const DIMENSIONS: Partial<Record<SessionKind, number>> = { 'boss-fight': 4, 'mock-review': 5 };

export const Session = z
  .strictObject({
    id: Slug,
    /** The S07 of the result code. */
    number: CodeNumber,
    kind: SessionKind,
    title: Text,
    /** Stored with each score, so scores months apart can be compared; raise it on any change. */
    version: z.int().min(1),
    unit: UnitNumber.optional(),
    /** The episode it follows. The mock review of week 0 comes before the first and has none. */
    after: Slug.optional(),
    /** Mock reviews only: 0 is week 0, then the three checkpoints. */
    checkpoint: z.int().min(0).max(3).optional(),
    /** The decisions it can find weak: the learner has done their ladders by then. */
    decisions: z.array(CodeNumber).default([]),
    /** Who the AI is: written to the AI, not to the learner. */
    persona: Text,
    /**
     * The design or task; a drill has its pitches instead. The learner reads it before the start of a
     * session they prepare for: your own design, a teach-back or a field mission.
     */
    case: Text.optional(),
    /** Drills only: the designs, in the order they are pitched. */
    pitches: z.array(Text).default([]),
    /** Flaws the AI keeps to itself until the grading. In a drill one for each pitch, in their order. */
    hiddenFlaws: z.array(Text).default([]),
    /** The result code carries one score per line, in this order. */
    guide: z.array(GuideLine).min(1).max(5),
  })
  .superRefine((session, ctx) => {
    const problem = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    const { kind } = session;
    const isDrill = kind === 'challenge-drill';
    if (isDrill !== (session.case === undefined)) {
      problem('case', 'every session but a drill, which has pitches, has a case');
    }
    const pitches = isDrill ? PITCHES : 0;
    if (session.pitches.length !== pitches) {
      problem('pitches', `a ${kind} has ${pitches} pitches, not ${session.pitches.length}`);
    }
    if (isDrill && session.hiddenFlaws.length !== PITCHES) {
      problem('hiddenFlaws', 'a drill has one hidden flaw for each pitch');
    }
    if (kind === 'boss-fight' && session.unit === undefined) {
      problem('unit', 'a boss fight closes a unit');
    }
    if (kind === 'boss-fight' && session.hiddenFlaws.length === 0) {
      problem('hiddenFlaws', 'a boss fight needs a flaw to find');
    }
    if ((kind === 'mock-review') !== (session.checkpoint !== undefined)) {
      problem('checkpoint', 'a mock review, and nothing else, has a checkpoint');
    }
    if ((kind === 'mock-review' && session.checkpoint === 0) !== (session.after === undefined)) {
      problem('after', 'every session but the mock review of week 0 names the episode it follows');
    }
    const lines = DIMENSIONS[kind];
    if (lines !== undefined && session.guide.length !== lines) {
      problem('guide', `must have ${lines} dimensions, not ${session.guide.length}`);
    }
  });
export type Session = z.output<typeof Session>;
