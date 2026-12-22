// The result code: TR1-S07-4.3.2.4-W12.19-K4 from a session, TR1-D13-4.3.2-K4 from a Defend. What is
// pasted is a stranger's text: it is only searched, and only checked numbers leave this file.
import { CodeNumber } from '@tradeoff/content/schema';
import { z } from 'zod';
import { Score } from '../schedule/history.ts';

/** The version of the format. */
export const FORMAT = 1;

/** What the code must be about. */
export interface Expected {
  kind: 'session' | 'defend';
  /** The session's number, or the decision's for a Defend. */
  number: number;
  /** How many lines its scoring guide has. */
  lines: number;
  /** The decisions that can be found weak; none for a Defend. */
  decisions: readonly number[];
}

export interface CodeResult {
  scores: number[];
  weak: number[];
}

export type Refusal =
  | { why: 'no-code' | 'cut-off' | 'check-digit' | 'other-version' | 'other-session' | 'range' }
  | { why: 'count'; found: number }
  | { why: 'weak'; decision: number };

const two = (number: number) => String(number).padStart(2, '0');

/** The start of the code: the format, and what it is about. */
export const startOf = ({ kind, number }: Pick<Expected, 'kind' | 'number'>) =>
  `TR${FORMAT}-${kind === 'session' ? 'S' : 'D'}${two(number)}-`;

export const digitsOf = (text: string): number[] => (text.match(/\d/g) ?? []).map(Number);
export const sumOf = (digits: readonly number[]) => digits.reduce((sum, digit) => sum + digit, 0);

/** The last digit of the sum of every digit: simple enough for a chat to work out. */
export const checkDigit = (body: string): number => sumOf(digitsOf(body)) % 10;

/** A whole code, as the chat should write it. */
export function writeCode(about: Pick<Expected, 'kind' | 'number'>, result: CodeResult): string {
  const weak = result.weak.length === 0 ? '0' : result.weak.join('.');
  const body = `${startOf(about)}${result.scores.join('.')}${about.kind === 'session' ? `-W${weak}` : ''}`;
  return `${body}-K${checkDigit(body)}`;
}

/** Longer than any chat message; more is not read. */
const LONGEST = 200_000;
const Pasted = z.string().transform((text) =>
  text
    .slice(-LONGEST)
    // Some keyboards and chats turn a hyphen into a dash, or put characters without width in between.
    .replaceAll(/\p{Dash}/gu, '-')
    .replaceAll(/\p{Default_Ignorable_Code_Point}/gu, '')
    // Spaces beside a hyphen or a dot; few, so that a long row of them takes no time.
    .replaceAll(/[^\S\r\n]{0,3}([-.])[^\S\r\n]{0,3}(?=[SDWK]?\d)/gi, '$1')
    .toUpperCase(),
);

/** Anything that starts like a code, in whatever format, up to its check digit if it has one. */
const LIKE_A_CODE = /TR\d+-(?:[A-Z0-9.-]*?-K\d+|[A-Z0-9.-]*)/g;
const FORMAT_OF = /^TR(\d+)-/;
const NUMBERS = String.raw`\d+(?:\.\d+)*`;
const SHAPE = new RegExp(
  String.raw`^(?<body>TR\d+-(?<kind>[SD])(?<number>\d+)-(?<scores>${NUMBERS})(?:-W(?<weak>${NUMBERS}))?)-K(?<check>\d+)$`,
);

const Numbers = z
  .string()
  .max(200)
  .transform((text) => text.split('.').map(Number));
const Parts = z.object({
  body: z.string(),
  kind: z.enum(['S', 'D']).transform((letter) => (letter === 'S' ? 'session' : 'defend')),
  number: z.coerce.number(),
  scores: Numbers,
  weak: Numbers.optional(),
  check: z.string(),
});

const Result = z.strictObject({ scores: z.array(Score), weak: z.array(CodeNumber) });

type Read = CodeResult | { refused: Refusal };

function readOne(code: string, expected: Expected): Read {
  const refuse = (refused: Refusal) => ({ refused });
  if (Number(FORMAT_OF.exec(code)?.[1]) !== FORMAT) return refuse({ why: 'other-version' });
  const parts = Parts.safeParse(SHAPE.exec(code)?.groups);
  if (!parts.success) return refuse({ why: 'cut-off' });
  const { body, kind, number, scores, weak, check } = parts.data;
  // A session's code always has a W, a Defend's never.
  if ((kind === 'session') !== (weak !== undefined)) return refuse({ why: 'cut-off' });
  if (check !== String(checkDigit(body))) return refuse({ why: 'check-digit' });
  if (kind !== expected.kind || number !== expected.number) return refuse({ why: 'other-session' });
  if (scores.length !== expected.lines) return refuse({ why: 'count', found: scores.length });
  const found = weak === undefined || weak.join() === '0' ? [] : [...new Set(weak)];
  const stranger = found.find((decision) => !expected.decisions.includes(decision));
  const result = Result.safeParse({ scores, weak: found });
  if (!scores.every((score) => Score.safeParse(score).success)) return refuse({ why: 'range' });
  if (stranger !== undefined) return refuse({ why: 'weak', decision: stranger });
  return result.success ? result.data : refuse({ why: 'cut-off' });
}

/** Not whole, or about something else: it says nothing about the code that is looked for. */
const isAside = ({ why }: Refusal) =>
  why === 'cut-off' || why === 'other-session' || why === 'other-version';

/**
 * Finds the code in what was pasted, a whole message or only the code. The last whole one counts,
 * good or not: a chat may correct itself, and then the older scores are the wrong ones. With none,
 * it says what is wrong with the last that looked like one.
 */
export function readCode(pasted: unknown, expected: Expected): Read {
  const text = Pasted.safeParse(pasted);
  const codes = text.success ? (text.data.match(LIKE_A_CODE) ?? []) : [];
  const read = codes.map((code) => readOne(code, expected));
  return (
    read.findLast((one) => !('refused' in one && isAside(one.refused))) ??
    read.findLast((one) => 'refused' in one && one.refused.why !== 'cut-off') ??
    read.at(-1) ?? { refused: { why: 'no-code' } }
  );
}
