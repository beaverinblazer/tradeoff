// How wide text is, without a browser to measure it: guesses a little on the wide side.

/** A character's width as a share of the font size, in the semi-bold system fonts. */
const share = (char: string): number => {
  if (!/[ -~]/.test(char)) return 1;
  if (/[ijlI.,:;'|!]/.test(char)) return 0.3;
  if (/[frt()[\]/ -]/.test(char)) return 0.38;
  if (/[a-eksvxyzJL]/.test(char)) return 0.59;
  if (/[wCDGHNOQU&@%]/.test(char)) return 0.78;
  if (/[mMW]/.test(char)) return 0.94;
  return 0.66;
};

export const widthOf = (text: string, size: number): number =>
  Array.from(text).reduce((sum, char) => sum + share(char) * size, 0);

/** The pieces a line can break between: words, and the parts of a word after its hyphens. */
const piecesOf = (text: string) =>
  text.split(/\s+/).flatMap((word) =>
    (word.match(/-*[^-]+-*/g) ?? [word]).map((piece, i) => ({
      piece,
      space: i === 0 ? ' ' : '',
    })),
  );

/** The widest piece of a text that no line can break. */
export const longestWord = (text: string, size: number): number =>
  Math.max(...piecesOf(text).map(({ piece }) => widthOf(piece, size)));

/** The text in lines no wider than `width`, unless one word is wider: a word is never cut. */
export function wrap(text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const { piece, space } of piecesOf(text)) {
    const longer = line === '' ? piece : line + space + piece;
    if (line !== '' && widthOf(longer, size) > width) {
      lines.push(line);
      line = piece;
    } else {
      line = longer;
    }
  }
  return [...lines, line];
}
