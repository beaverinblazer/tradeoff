// How wide text is, without a browser to measure it: guesses a little on the wide side.

/** A character's width as a share of the font size, in the semi-bold system fonts. */
const share = (char: string): number => {
  if (/[ijlI.,:;'|!]/.test(char)) return 0.3;
  if (/[frt()[\]/ -]/.test(char)) return 0.38;
  if (/[a-eksvxyzJL]/.test(char)) return 0.59;
  if (/[wCDGHNOQU&@%]/.test(char)) return 0.78;
  if (/[mMW]/.test(char)) return 0.94;
  return 0.66;
};

export const widthOf = (text: string, size: number): number =>
  Array.from(text).reduce((sum, char) => sum + share(char) * size, 0);

export const longestWord = (text: string, size: number): number =>
  Math.max(...text.split(/\s+/).map((word) => widthOf(word, size)));

/** The text in lines no wider than `width`; a word is never cut, so a wider one overflows. */
export function wrap(text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const longer = line === '' ? word : `${line} ${word}`;
    if (line !== '' && widthOf(longer, size) > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  return [...lines, line];
}
