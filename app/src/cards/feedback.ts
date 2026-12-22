// What a card says once it is answered, in the order it is read.
import { Direction, type Scenario, type Source } from '@tradeoff/content/schema';
import type { Result } from '../schedule/history.ts';
import { type Case, type Given, type PickCard, type PickKey, creditOf, grade } from './grade.ts';
import {
  type Library,
  checkedOn,
  decisionOf,
  optionNames,
  optionOf,
  sourcesOf,
} from './library.ts';
import { DIRECTIONS, type Item } from './question.ts';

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
  /** What the sources are, where they are more than that. */
  sourcesTitle?: string;
  checked: string | undefined;
}

export const RESULT_WORDS: Readonly<Record<Result, string>> = {
  right: 'Right',
  partial: 'Partly right',
  wrong: 'Not right',
};

/** What changing the decision by 0 to 3 is called. */
const WORTH = ['Changes nothing', 'Changes little', 'Changes a lot', 'Decides it'] as const;

/** The case an answer makes for itself, with the learner's own cost next to its cost. */
const caseRows = (one: Case, reason?: string, named?: string): Row[] => [
  ...(reason === undefined ? [] : [{ label: 'The reason that decides it', text: reason }]),
  { label: 'Why', text: one.why },
  ...(named === undefined ? [] : [{ label: 'The cost you named', text: named }]),
  ...(one.cost === undefined ? [] : [{ label: 'What it costs', text: one.cost }]),
  ...(one.whatFlips === undefined ? [] : [{ label: 'What would flip it', text: one.whatFlips }]),
];

/** What was asked, for the words after an answer that is one of a list. */
export interface Asked {
  key: PickKey;
  nameOf: (id: string) => string;
  reasons?: readonly Item[];
  /** What the learner's answer is called: "You chose". */
  said: string;
  /** What there is to say about an answer that earns nothing. */
  aboutWrong?: (pick: string) => Row[];
}

/** The answer given, the best one's case, and the learner's own answer's, where it has one. */
export function pickGroups(asked: Asked, given: Given): Group[] {
  const { key, nameOf, reasons = [], said, aboutWrong = () => [] } = asked;
  const [pick = ''] = given.picks;
  const reasonOf = (id: string | undefined) => reasons.find((reason) => reason.id === id)?.text;
  /** A case's own reason, unless the learner has given it already. */
  const otherReason = (one: Case) =>
    one.reason !== given.reason ? reasonOf(one.reason) : undefined;

  const credit = creditOf(key, pick);
  const own = credit === 'right' ? key : key.accepted.find(({ answer }) => answer === pick);
  const others = key.accepted.filter((one) => one !== own).map(({ answer }) => nameOf(answer));
  const yourReason = reasonOf(given.reason);
  const answers: Row[] = [
    { label: said, text: nameOf(pick), sign: credit },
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
  const rows = own ? caseRows(own, otherReason(own), given.cost) : aboutWrong(pick);
  return [{ rows: answers }, best, ...(rows.length === 0 ? [] : [{ title: 'Your answer', rows }])];
}

function askedOn(scenario: PickCard, given: Given, library: Library): Asked {
  const { key } = scenario;
  if ('choices' in scenario) {
    const names = new Map(scenario.choices.map(({ id, text }) => [id, text]));
    return { key, nameOf: (id) => names.get(id) ?? '', said: 'You said' };
  }
  const decision = decisionOf(scenario.decision, library);
  return {
    key,
    said: 'You chose',
    nameOf: optionNames(decision),
    ...(scenario.card === 'fork' ? { reasons: scenario.reasons } : {}),
    aboutWrong: (pick) => {
      const option = optionOf(decision, pick);
      return [
        ...(given.cost === undefined
          ? []
          : [
              { label: 'The cost you named', text: given.cost },
              { label: 'What it costs', text: option.costs },
            ]),
        { label: 'When it would win', text: option.winsWhen },
      ];
    },
  };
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

/** The best answer alone, for a card whose own answer is not known. */
function bestGroups(scenario: Scenario, library: Library): Group[] {
  if (scenario.card === 'ask') return askGroups(scenario, []);
  if (scenario.card === 'shift') {
    const { answer, why } = scenario.key;
    return [
      { title: `The best answer: ${DIRECTIONS[answer]}`, rows: [{ label: 'Why', text: why }] },
    ];
  }
  const { key, nameOf, reasons = [] } = askedOn(scenario, { picks: [] }, library);
  const others = key.accepted.map(({ answer }) => nameOf(answer));
  return [
    {
      title: `The best answer: ${nameOf(key.answer)}`,
      rows: [
        ...caseRows(key, reasons.find(({ id }) => id === key.reason)?.text),
        ...(others.length === 0 ? [] : [{ label: 'Also holds', text: others.join('; ') }]),
      ],
    },
  ];
}

/** What a card says when it is read again, with the learner's answer where that is known. */
export function readAgain(
  scenario: Scenario,
  given: Given | undefined,
  library: Library,
): Omit<Feedback, 'result'> {
  if (given) return feedbackOf(scenario, given, library);
  return {
    contested: scenario.key.contested?.why,
    groups: bestGroups(scenario, library),
    marks: marksOf(scenario, { picks: [] }),
    sources: sourcesOf(scenario.key.sources, library),
    checked: checkedOn(scenario, library),
  };
}

export function feedbackOf(scenario: Scenario, given: Given, library: Library): Feedback {
  const result = grade(scenario, given);
  const groups =
    scenario.card === 'ask'
      ? askGroups(scenario, given.picks)
      : scenario.card === 'shift'
        ? shiftGroups(scenario, given, result)
        : pickGroups(askedOn(scenario, given, library), given);
  return {
    result,
    contested: scenario.key.contested?.why,
    groups,
    marks: marksOf(scenario, given),
    sources: sourcesOf(scenario.key.sources, library),
    checked: checkedOn(scenario, library),
  };
}
