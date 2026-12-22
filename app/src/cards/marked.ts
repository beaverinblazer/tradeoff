// The scenario's text in pieces, with the words that decide it marked.
export interface Piece {
  text: string;
  isMarked: boolean;
}

/** Each quote is marked where it first stands; quotes that overlap or touch become one mark. */
export function piecesOf(text: string, quotes: readonly string[]): Piece[] {
  const spans = quotes
    .map((quote) => ({ from: text.indexOf(quote), length: quote.length }))
    .filter(({ from }) => from >= 0)
    .map(({ from, length }) => ({ from, to: from + length }))
    .sort((a, b) => a.from - b.from);
  const pieces: Piece[] = [];
  let done = 0;
  for (const { from, to } of spans) {
    if (to <= done) continue;
    if (from > done) pieces.push({ text: text.slice(done, from), isMarked: false });
    const last = pieces.at(-1);
    const more = text.slice(Math.max(from, done), to);
    if (last?.isMarked) last.text += more;
    else pieces.push({ text: more, isMarked: true });
    done = to;
  }
  if (done < text.length) pieces.push({ text: text.slice(done), isMarked: false });
  return pieces;
}
