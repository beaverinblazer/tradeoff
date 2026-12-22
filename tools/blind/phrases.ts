// Which words of an item several runs quoted as giving its answer away.

const wordsIn = (text: string): string[] =>
  text.match(/[\p{L}\p{N}€%]+(?:[’'.,-][\p{L}\p{N}]+)*/gu) ?? [];
const plain = (word: string) => word.toLowerCase().replaceAll('’', "'");

/** Where a quote stands in the words of a text; undefined if it isn't there word for word. */
function placeOf(words: readonly string[], quote: string): number[] | undefined {
  const sought = wordsIn(quote).map(plain);
  if (sought.length === 0) return undefined;
  const start = words.findIndex((_, i) =>
    sought.every((word, k) => plain(words[i + k] ?? '') === word),
  );
  return start === -1 ? undefined : sought.map((_, k) => start + k);
}

/** Whether a text has these words, in this order. */
export const isQuotedFrom = (text: string, quote: string): boolean =>
  placeOf(wordsIn(text), quote) !== undefined;

/** A shared "in the" says nothing: at least one word must be longer than that. */
const saysSomething = (phrase: readonly string[]) => phrase.some((word) => word.length > 3);

/**
 * The phrases every list of quotes has in common. Two runs rarely cut a phrase at the same words, so
 * what counts is the part that all of them quoted.
 */
export function quotedByAll(text: string, quotes: readonly (readonly string[])[]): string[] {
  const words = wordsIn(text);
  const places = quotes.map(
    (list) => new Set(list.flatMap((quote) => placeOf(words, quote) ?? [])),
  );
  const phrases: string[][] = [];
  let last = -2;
  words.forEach((word, i) => {
    if (places.length === 0 || !places.every((place) => place.has(i))) return;
    if (i === last + 1) phrases.at(-1)?.push(word);
    else phrases.push([word]);
    last = i;
  });
  return phrases.filter(saysSomething).map((phrase) => phrase.join(' '));
}
