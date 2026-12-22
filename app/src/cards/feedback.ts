// What a card says once it is answered, in the order it is read.
import { Direction, type Scenario, type Source } from '@tradeoff/content/schema';
import type { Result } from '../schedule/history.ts';
import { type Given, type PickCard, creditOf, grade } from './grade.ts';
import { type Library, checkedOn, decisionOf, optionOf, sourcesOf } from './library.ts';
import { DIRECTIONS } from './question.ts';

export interface Row {
  label: string;
  text: string;
  /** How good this one was. */
  sign?: Result;
  detail?: string;
  /** One of the learner's own picks, where the row does not say so. */
  isYours?: boolean;
}

export interface Group {
  title?: string;
  rows: readonly Row[];
  /** Opened by the learner if they want it. */
  isFolded?: boolean;
}

export interface Feedback {
  result: Result;
  /** Why experts split, where they do. */
  contested: string | undefined;
  groups: readonly Group[];
  /** Words of the scenario to mark in it, and what they are. */
  marks: { quotes: readonly string[]; caption: string } | undefined;
  sources: readonly Source[];
  checked: string | undefined;
}

export const RESULT_WORDS: Readonly<Record<Result, string>> = {
  right: 'Right',
  partial: 'Partly right',
  wrong: 'Not right',
};

/** What changing the decision by 0 to 3 is called. */
const WORTH = ['Changes nothing', 'Changes little', 'Changes a lot', 'Decides it'] as const;

type Case = PickCard['key'] | PickCard['key']['accepted'][number];

/** The case an answer makes for itself, with the learner's own cost next to its cost. */
const caseRows = (one: Case, reason?: string, named?: string): Row[] => [
  ...(reason === undefined ? [] : [{ label: 'The reason that decides it', text: reason }]),
  { label: 'Why', text: one.why },
  ...(named === undefined ? [] : [{ label: 'The cost you named', text: named }]),
  ...('cost' in one
    ? [
        { label: 'What it costs', text: one.cost },
        { label: 'What would flip it', text: one.whatFlips },
      ]
    : []),
];

function pickGroups(scenario: PickCard, given: Given, library: Library): Group[] {
  const { key } = scenario;
  const [pick = ''] = given.picks;
  const decision = 'choices' in scenario ? undefined : decisionOf(scenario.decision, library);
  const names = new Map<string, string>(
    'choices' in scenario
      ? scenario.choices.map(({ id, text }) => [id, text])
      : decision?.options.map(({ id, name }) => [id, `${id}. ${name}`]),
  );
  const nameOf = (id: string) => names.get(id) ?? '';
  const reasons = scenario.card === 'fork' ? scenario.reasons : [];
  const reasonOf = (id: string | undefined) => reasons.find((reason) => reason.id === id)?.text;
  /** A case's own reason, unless the learner has given it already. */
  const otherReason = (one: Case) =>
    'reason' in one && one.reason !== given.reason ? reasonOf(one.reason) : undefined;

  const credit = creditOf(scenario, pick);
  const accepted: readonly Case[] = key.accepted;
  const own = credit === 'right' ? key : accepted.find(({ answer }) => answer === pick);
  const others = accepted.filter((one) => one !== own).map(({ answer }) => nameOf(answer));
  const yourReason = reasonOf(given.reason);
  const answers: Row[] = [
    { label: decision ? 'You chose' : 'You said', text: nameOf(pick), sign: credit },
    ...(yourReason === undefined
      ? []
      : [
          {
            label: 'Your reason',
            text: yourReason,
            sign: otherReason(own ?? key) === undefined ? ('right' as const) : ('wrong' as const),
          },
        ]),
    ...(others.length === 0 ? [] : [{ label: 'Also holds', text: others.join('; ') }]),
  ];
  if (own === key)
    return [{ rows: answers }, { rows: caseRows(key, otherReason(key), given.cost) }];

  const best = {
    title: `The best answer: ${nameOf(key.answer)}`,
    rows: caseRows(key, otherReason(key)),
  };
  const title = 'Your answer';
  if (own) {
    const rows = caseRows(own, otherReason(own), given.cost);
    return [{ rows: answers }, best, { title, rows }];
  }
  if (!decision) return [{ rows: answers }, best];
  const option = optionOf(decision, pick);
  const rows: Row[] = [
    ...(given.cost === undefined
      ? []
      : [
          { label: 'The cost you named', text: given.cost },
          { label: 'What it costs', text: option.costs },
        ]),
    { label: 'When it would win', text: option.winsWhen },
  ];
  return [{ rows: answers }, best, { title, rows }];
}

type AskCard = Extract<Scenario, { card: 'ask' }>;

/** The best and the chosen questions are open; what the others were worth is folded. */
function askGroups({ questions, key }: AskCard, picks: readonly string[]): Group[] {
  const byWorth = [...questions].sort((a, b) => b.worth - a.worth);
  const enough = byWorth[1]?.worth ?? 0;
  const isOpen = (question: AskCard['questions'][number]) =>
    question.worth >= enough || picks.includes(question.id);
  const rowOf = ({ id, text, worth, why }: AskCard['questions'][number]): Row => ({
    label: WORTH[worth] ?? '',
    text,
    detail: why,
    isYours: picks.includes(id),
  });
  const rest = byWorth.filter((question) => !isOpen(question));
  return [
    { rows: byWorth.filter(isOpen).map(rowOf) },
    { rows: [{ label: 'Why', text: key.why }] },
    ...(rest.length === 0
      ? []
      : [{ title: 'The other questions', rows: rest.map(rowOf), isFolded: true }]),
  ];
}

type ShiftCard = Extract<Scenario, { card: 'shift' }>;

const shiftGroups = ({ key }: ShiftCard, given: Given, result: Result): Group[] => {
  const pick = Direction.options.find((one) => one === given.picks[0]);
  const why = { rows: [{ label: 'Why', text: key.why }] };
  return [
    { rows: [{ label: 'You said', text: pick ? DIRECTIONS[pick] : '', sign: result }] },
    result === 'right' ? why : { title: `The best answer: ${DIRECTIONS[key.answer]}`, ...why },
  ];
};

/** In a fork the deciding words: the best answer's, and those of the learner's if it holds too. */
function marksOf(scenario: Scenario, { picks }: Given): Feedback['marks'] {
  if (scenario.card === 'messy') {
    return { quotes: scenario.constraints, caption: 'Marked: the constraints in conflict.' };
  }
  if (scenario.card !== 'fork') return undefined;
  const own = scenario.key.accepted.find(({ answer }) => answer === picks[0]);
  return {
    quotes: [...scenario.key.decidedBy, ...(own?.decidedBy ?? [])],
    caption: own
      ? 'Marked: the words that decide between the two.'
      : 'Marked: the words that decide it.',
  };
}

export function feedbackOf(scenario: Scenario, given: Given, library: Library): Feedback {
  const result = grade(scenario, given);
  const groups =
    scenario.card === 'ask'
      ? askGroups(scenario, given.picks)
      : scenario.card === 'shift'
        ? shiftGroups(scenario, given, result)
        : pickGroups(scenario, given, library);
  return {
    result,
    contested: scenario.key.contested?.why,
    groups,
    marks: marksOf(scenario, given),
    sources: sourcesOf(scenario.key.sources, library),
    checked: checkedOn(scenario, library),
  };
}
