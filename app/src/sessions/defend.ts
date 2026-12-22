// Defend: the learner defends the choice they made on a fork or a messy case. Its prompt, its guide,
// and what its three scores are worth as an answer.
import type { Scenario } from '@tradeoff/content/schema';
import { type Library, decisionOf, optionOf } from '../cards/library.ts';
import type { Result } from '../schedule/history.ts';
import { type Expected, sumOf } from './code.ts';
import { HOLD_GROUND, codeSteps, gradingSteps, promptVersion } from './prompt.ts';

export type DefendCard = Extract<Scenario, { card: 'fork' | 'messy' }>;

export const canDefend = (scenario: Scenario): scenario is DefendCard =>
  scenario.card === 'fork' || scenario.card === 'messy';

/** The choice, with what went with it. */
export interface Choice {
  option: string;
  /** On a fork: the reason that was tapped, by its id. */
  reason?: string | undefined;
  /** On a messy case: the cost in the learner's own words. */
  cost?: string | undefined;
}

/** Raise it with any change to this file's words for the chat. */
const VERSION = 1;
export const DEFEND_VERSION = promptVersion(VERSION);

/** What each score looks like, the same on all three lines. */
const SCORES = [
  'not said',
  'said, but it would fit any system',
  'right, but not tied to this case',
  'right, and tied to a fact of this case',
  'and says how much it weighs here, or where it turns',
] as const;

/** The three lines, in the order of the code. */
export const DEFEND_GUIDE = [
  { dimension: 'The constraint you named', scores: SCORES },
  { dimension: 'The cost you admitted', scores: SCORES },
  { dimension: 'What would flip it', scores: SCORES },
] as const;

export const defendCode = (decision: number): Expected => ({
  kind: 'defend',
  number: decision,
  lines: DEFEND_GUIDE.length,
  decisions: [],
});

/** Good on every line is right; under half of the points is wrong; the rest is partly right. */
export function defendResult(scores: readonly number[]): Result {
  if (scores.every((score) => score >= 3)) return 'right';
  return sumOf(scores) < scores.length * 2 ? 'wrong' : 'partial';
}

/** What the guide's lines look for: the choice is judged by its own case where it holds. */
function lookFor(scenario: DefendCard, { option }: Choice, library: Library) {
  const { key } = scenario;
  const own = [key, ...key.accepted].find(({ answer }) => answer === option);
  const chosen = optionOf(decisionOf(scenario.decision, library), option);
  const facts = scenario.card === 'messy' ? scenario.constraints : scenario.key.decidedBy;
  return {
    constraint: facts.map((fact) => `“${fact}”`).join(', '),
    cost: own?.cost ?? chosen.costs,
    flip: own?.whatFlips ?? `it would be the better choice if this held: ${chosen.winsWhen}`,
    holds: own !== undefined,
  };
}

export function defendPrompt(scenario: DefendCard, choice: Choice, library: Library): string {
  const { key } = scenario;
  const decision = decisionOf(scenario.decision, library);
  const nameOf = (id: string) => optionOf(decision, id).name;
  const reason =
    scenario.card === 'fork' && scenario.reasons.find(({ id }) => id === choice.reason)?.text;
  const { constraint, cost, flip, holds } = lookFor(scenario, choice, library);
  return [
    'This is a two-minute exercise from Tradeoff, a course on choosing between system designs. I am the learner. I defend a choice, you push back once, then you grade me.',
    '# The case',
    scenario.text,
    `The question: ${decision.question}`,
    `The options: ${decision.options.map(({ name }) => name).join('; ')}.`,
    '# My choice',
    nameOf(choice.option),
    ...(reason ? [`My reason: ${reason}`] : []),
    ...(choice.cost ? [`The cost I accept, in my words: ${choice.cost}`] : []),
    '# How it goes',
    'Make the strongest argument against my choice that this case allows, in two or three sentences, for one other option. Then stop and let me answer, by voice or text, in about 60 seconds. One round only. Don’t say what you look for.',
    HOLD_GROUND,
    '# What you look for: keep this to yourself until the grading',
    `The facts that decide: ${constraint}`,
    `What my choice costs: ${cost}`,
    `What would flip it: ${flip}`,
    ...(holds ? [] : [`The course’s answer is another: ${nameOf(key.answer)}. ${key.why}`]),
    ...(key.contested ? [`Experts split on this one: ${key.contested.why}`] : []),
    ...gradingSteps('after my answer', [
      'Constraint: I named a fact of the case that decides.',
      'Cost: I admitted what my choice gives up.',
      'Flip: I said what change would make another option better.',
    ]),
    `The scores on each line. ${SCORES.map((text, score) => `${score}: ${text}`).join('; ')}.`,
    ...codeSteps(defendCode(scenario.decision)),
  ].join('\n');
}
