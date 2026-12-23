// What a message is, and how it reads for whoever gets it. Pure functions.

export const KINDS = ['problem', 'idea', 'question'] as const;
export type Kind = (typeof KINDS)[number];

/** What a message is about: only what the course calls it, never anything about the learner. */
export interface About {
  kind: 'card' | 'test card' | 'defended card' | 'episode' | 'decision' | 'note' | 'AI session';
  /** Left out where it could name an answer that is not shown. */
  id?: string | number;
  /** Where in it, such as one step of a ladder. */
  at?: string;
  title?: string;
}

/** A file that was checked and can go out. The learner's name for it stays here. */
export interface Sendable {
  content: Blob;
  /** What the name it goes out with ends in. */
  ending: string;
}

export interface Message {
  kind: Kind;
  words: string;
  files: readonly Sendable[];
  /** Undefined when it is about the app. */
  about: About | undefined;
}

/** An issue holds 65,536 characters, and escaping makes ours at most six times as long. */
export const MOST_WORDS = 5000;
const LONGEST_TITLE = 140;
const LONGEST_HEADLINE = 70;

/** By whole characters: half of one is no text. */
function shortened(text: string, most: number): string {
  const letters = Array.from(text);
  return letters.length > most ? `${letters.slice(0, most).join('').trimEnd()}…` : text;
}

/** What a message is about, in one line. */
export function lineOn(about: About | undefined): string {
  if (!about) return 'the app';
  const { kind, id, at, title } = about;
  return [
    [kind, id].filter((one) => one !== undefined).join(' '),
    ...(at === undefined ? [] : [at]),
    ...(title === undefined ? [] : [`“${shortened(title, LONGEST_TITLE)}”`]),
  ].join(', ');
}

/** The first words, for a list of messages. */
export const headlineOf = (words: string) =>
  shortened(words.trim().replaceAll(/\s+/g, ' '), LONGEST_HEADLINE);

/**
 * Words as Markdown that shows them as they were typed: a "List<Order>" would lose its end, and a
 * "# 3" would become a heading. Web addresses stay whole, so they can be followed. An
 * "@Transactional" would call the person of that name at GitHub, and "#3" or "GH-3" lead to issue
 * 3, even after a backslash: an empty comment in them, which nobody sees, keeps them words.
 */
export const asTyped = (words: string) =>
  words.replaceAll(
    /(https?:\/\/[^\s<>]+)|([@#](?=\w)|\bGH-(?=\d))|[\\`*_[\]<>#|~&$]/gi,
    (sign: string, address?: string, calls?: string) =>
      address ?? (calls === undefined ? `\\${sign}` : `${calls}<!-- -->`),
  );
