// Text as words that can be compared: however they are written, "caches", "Cache" and "cached" are
// one word. Pure, with no dictionary: it only takes endings off.

/** A word of a text: where it stands, and what it is compared by. */
export interface Word {
  stem: string;
  start: number;
  end: number;
}

/** A part of a text, by its first character and the one after its last. */
export interface Span {
  start: number;
  end: number;
}

/** The word without its ending. The same word always gives the same stem, even an odd one. */
export function stem(word: string): string {
  const lower = word.toLowerCase();
  const bare = lower
    .replace(/([^s])s$/, '$1')
    .replace(/(?:ing|ed)$/, '')
    .replace(/([bdgklmnprt])\1$/, '$1')
    .replace(/(?:ie|y|e)$/, '');
  return bare.length < 3 ? lower : bare;
}

/** The words of a text, sentence by sentence, so that nothing is matched across a full stop. */
export function sentences(text: string): Word[][] {
  const found: Word[][] = [[]];
  let end = 0;
  for (const match of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const [word] = match;
    const between = text.slice(end, match.index);
    if (/[.!?:;]\s/.test(between)) found.push([]);
    end = match.index + word.length;
    const isEnding = /^['’]$/.test(between) && /^(?:s|t|re|ve|ll|d|m)$/i.test(word);
    if (!isEnding && !/^(?:an?|the)$/i.test(word)) {
      found.at(-1)?.push({ stem: stem(word), start: match.index, end });
    }
  }
  return found;
}

/** Small words, and words any scenario uses: sharing them says nothing. */
const SMALL = new Set(
  (
    'about above after again all also always and another any anyone are around as at away back be because ' +
    'been before being below between both but by can cannot come could did do does done down each either ' +
    'else enough even ever every few first for from get give go goes had has have he her here him his how i if in into ' +
    'is it its itself just keep last less let like little lot made make many may me might more most much ' +
    'must my need never new next no nobody none nor not nothing now of off often on once one only or other ' +
    'others our out over own per put rather same see she should so some someone something still such take than that ' +
    'their them then there these they thing this those though through to today together too two under ' +
    'until up us use very want was way we well were what when where whether which while who whole whose ' +
    'why will with within without would yet you your three four five six ten ' +
    'day hour minute second week month year time ' +
    'service system team user people company customer data request work run'
  )
    .split(' ')
    .map(stem),
);

/** Whether a word carries meaning of its own. */
export const isTelling = (word: string) => !SMALL.has(word) && !/^\d+$/.test(word);
