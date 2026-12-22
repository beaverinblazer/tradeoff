// How wide text is, without a browser to measure it: what a phone draws, or a little more.

/**
 * What a browser draws for each character from space to ~, in hundredths of the font size, with
 * kerning off: the widest of iPhone's font (SF, semi-bold) and Android's (Roboto, semi-bold and
 * bold), rounded up.
 */
// prettier-ignore
const ASCII = [
  26, 34, 54, 66, 66, 100, 73, 33, 41, 41, 48, 66, 33, 48, 33, 38, //  !"#$%&'()*+,-./
  67, 58, 63, 65, 67, 65, 67, 59, 67, 67, 33, 33, 66, 66, 66, 54, // 0123456789:;<=>?
  92, 71, 68, 73, 74, 61, 59, 75, 77, 30, 58, 69, 58, 89, 76, 78, // @ABCDEFGHIJKLMNO
  66, 78, 68, 66, 65, 75, 70, 99, 71, 69, 67, 41, 43, 41, 66, 61, // PQRSTUVWXYZ[\]^_
  50, 58, 64, 58, 64, 59, 39, 63, 62, 27, 27, 58, 28, 91, 61, 61, // `abcdefghijklmno
  63, 63, 42, 55, 39, 61, 57, 82, 56, 58, 56, 41, 28, 41, 66, // pqrstuvwxyz{|}~
];

/** The same, for the marks and accented letters that writing in English brings along. */
// prettier-ignore
const OTHERS: Readonly<Record<string, number>> = {
  '‘': 33, '’': 33, '“': 52, '”': 52, '–': 64, '—': 90, '…': 90, '→': 100, '←': 100, '×': 66,
  '€': 68, '−': 66, '≈': 66, '≤': 66, '≥': 66, é: 59, ó: 61, õ: 61, ä: 58, ö: 61, ü: 61,
};

/** A character's width as a share of the font size; one not measured counts as a whole one. */
const share = (char: string): number =>
  (ASCII[char.charCodeAt(0) - 32] ?? OTHERS[char] ?? 100) / 100;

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
