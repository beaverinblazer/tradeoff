// What a card asks, before any of its key is shown.
import type { CardKind, Direction, Scenario } from '@tradeoff/content/schema';
import type { Confidence } from '../schedule/history.ts';
import type { Given } from './grade.ts';
import { type Library, decisionOf, domainName, optionOf } from './library.ts';
import { hasOtherUnit, numberFrom } from './number.ts';
import { shuffled } from './shuffle.ts';

export interface Item {
  id: string;
  text: string;
}

export interface Question {
  /** The kind of card, and the domain it is set in. */
  about: string;
  /** What this kind of card wants, for who has not met it. */
  explains?: string;
  heading: string;
  /** The scenario: one text, or two cases with their domains. */
  scenes: readonly { title?: string; text: string }[];
  /** On a ladder: what was asked before this step, and what was best then. */
  soFar?: readonly { change: string; best: string }[];
  /** What stands apart from the scenario: the new fact, or the option that was chosen. */
  fact?: { label: string; text: string };
  label: string;
  /** None where the answer is a number, or a part of the diagram. */
  items: readonly Item[];
  /** Picked by letter, in this order; the rest by number. */
  lettered: boolean;
  picks: 1 | 2;
  /** Only on a fork. */
  reasons?: readonly Item[];
  /** Only on a messy case: the learner names the cost they accept. */
  asksCost: boolean;
  /** Only on an estimate: what the number counts. */
  asksNumber?: { unit: string };
}

export const KIND_NAMES: Readonly<Record<CardKind, string>> = {
  fork: 'Fork',
  messy: 'Messy case',
  shift: 'Shift',
  ask: 'Ask',
  price: 'Price',
  compare: 'Compare',
  note: 'Note',
};

/** Said once, over the first card of its kind. */
export const KIND_LINES: Readonly<Record<CardKind, string>> = {
  fork: 'Fork: a new case. Choose what fits it best, and why.',
  messy: 'Messy case: no choice is clean. Take the best one, and name what it costs.',
  shift: 'Shift: one fact changes. Say what that does to the choice.',
  ask: 'Ask: too little is known. Pick the questions worth asking first.',
  price: 'Price: the choice is made. Say what was given up for it.',
  compare: 'Compare: two cases look different. Find what they share.',
  note: 'Note: a fact you have read about. Say what it means here.',
};

export const DIRECTIONS: Readonly<Record<Direction, string>> = {
  'much-less': 'Much less suitable',
  less: 'Less suitable',
  same: 'Just as suitable',
  more: 'More suitable',
  'much-more': 'Much more suitable',
};

export const named = ({ id, name }: { id: string; name: string }) => ({ id, text: name });

export function questionOf(scenario: Scenario, library: Library): Question {
  const kind = KIND_NAMES[scenario.card];
  const mixed = (items: readonly Item[]): Item[] =>
    shuffled(items, scenario.id).map(({ id, text }) => ({ id, text }));
  const base = { lettered: false, picks: 1, asksCost: false } as const;

  if (scenario.card === 'compare') {
    return {
      ...base,
      about: kind,
      heading: 'What do these two cases have in common?',
      scenes: scenario.cases.map(({ domain, text }) => ({
        title: domainName(domain, library),
        text,
      })),
      label: 'The deep reason they share',
      items: mixed(scenario.choices),
    };
  }

  const set = {
    ...base,
    about: `${kind} · ${domainName(scenario.domain, library)}`,
    scenes: [{ text: scenario.text }],
  };
  if (scenario.card === 'note') {
    return {
      ...set,
      heading: 'What follows?',
      label: 'It follows that',
      items: mixed(scenario.choices),
    };
  }

  const decision = decisionOf(scenario.decision, library);
  switch (scenario.card) {
    case 'fork':
    case 'messy':
      return {
        ...set,
        heading: decision.question,
        label: 'Which fits best?',
        items: decision.options.map(named),
        lettered: true,
        ...(scenario.card === 'fork' ? { reasons: mixed(scenario.reasons) } : { asksCost: true }),
      };
    case 'shift': {
      const { name } = optionOf(decision, scenario.option);
      return {
        ...set,
        heading: `${name}: a better or a worse fit after the new fact?`,
        fact: { label: 'New fact', text: scenario.newFact },
        label: 'It is now',
        items: Object.entries(DIRECTIONS).map(([id, text]) => ({ id, text })),
      };
    }
    case 'ask':
      return {
        ...set,
        heading: 'Which 2 questions would you ask first?',
        label: 'The 2 whose answers would change the decision most',
        items: mixed(scenario.questions),
        picks: 2,
      };
    case 'price':
      return {
        ...set,
        heading: 'What did you give up?',
        fact: { label: 'You chose', text: optionOf(decision, scenario.option).name },
        label: 'You gave up',
        items: mixed(scenario.choices),
      };
  }
}

/** What still has to be given before the confidence tap, in words. */
export function missingFrom(question: Question, given: Given): string | undefined {
  const { asksNumber } = question;
  if (asksNumber && hasOtherUnit(given.number ?? '', asksNumber.unit)) {
    return `First give only the number, in ${asksNumber.unit}.`;
  }
  const left = asksNumber ? 0 : question.picks - given.picks.length;
  const missing = [
    ...(asksNumber && numberFrom(given.number ?? '', asksNumber.unit) === undefined
      ? ['a number, such as 1,200 or 3 million']
      : []),
    ...(left > 0
      ? [
          question.picks === 2
            ? `${left} more ${left === 1 ? 'question' : 'questions'}`
            : question.items.length === 0
              ? 'an answer: choose a part of the diagram'
              : 'an answer',
        ]
      : []),
    ...(question.reasons && given.reason === undefined ? ['a reason'] : []),
    ...(question.asksCost && !given.cost?.trim() ? ['the cost you accept'] : []),
  ];
  return missing.length === 0 ? undefined : `First give ${missing.join(' and ')}.`;
}

export const CONFIDENCE: readonly { id: Confidence; text: string; key: string }[] = [
  { id: 'low', text: 'Low', key: 'l' },
  { id: 'medium', text: 'Medium', key: 'm' },
  { id: 'high', text: 'High', key: 'h' },
];

/** The letters that lettered choices have, by their place. */
export const LETTERS = 'ABCDEF';

export type Shortcut = { pick: string } | { reason: string } | { confidence: Confidence };

/** What a key stands for on this card. */
export function shortcut(question: Question, key: string): Shortcut | undefined {
  const pressed = key.toLowerCase();
  if (pressed.length !== 1) return undefined;
  const confidence = CONFIDENCE.find((one) => one.key === pressed);
  if (confidence) return { confidence: confidence.id };
  const byNumber = question.lettered ? question.reasons : question.items;
  const item = /^[1-6]$/.test(pressed) ? byNumber?.[Number(pressed) - 1] : undefined;
  if (item) return question.lettered ? { reason: item.id } : { pick: item.id };
  const place = LETTERS.toLowerCase().indexOf(pressed);
  const option = question.lettered ? question.items[place] : undefined;
  return option ? { pick: option.id } : undefined;
}

/** The picks after one is tapped: one replaces another, but of two, one must be let go first. */
export function picked({ picks: count }: Question, picks: readonly string[], id: string) {
  if (count === 1) return [id];
  if (picks.includes(id)) return picks.filter((one) => one !== id);
  return picks.length < count ? [...picks, id] : picks;
}
