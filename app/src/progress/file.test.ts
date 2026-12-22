// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { emptyHistory } from '../schedule/history.ts';
import { LARGEST_FILE, fileText, readFile } from './file.ts';
import { answers, everyKind, fileOf } from './fixture.ts';
import { VERSION, sizeOf } from './log.ts';

const textFile = (text: string) => new File([text], 'fixture.json');

it('an exported log comes back whole', async () => {
  expect(await readFile(fileOf(everyKind()))).toEqual({ log: everyKind(), unreadable: 0 });
});

it('the file holds the app, the version and the log, and nothing else', () => {
  const json = JSON.parse(fileText(VERSION, { ...everyKind() })) as Record<string, unknown>;
  expect(json).toEqual({ app: 'tradeoff', version: VERSION, ...everyKind() });
});

describe('a file is refused, with the reason, when it', () => {
  it('is cut off anywhere', async () => {
    const text = fileText(VERSION, { ...everyKind() });
    for (const end of [0, 1, Math.floor(text.length / 2), text.length - 1]) {
      expect(await readFile(textFile(text.slice(0, end)))).toEqual({ refused: 'damaged' });
    }
  });

  it('is not from Tradeoff', async () => {
    const others = ['{}', '[]', 'null', '7', '{"app":"redel","version":1}', '{"app":"tradeoff"}'];
    for (const text of others) {
      expect(await readFile(textFile(text)), text).toEqual({ refused: 'not-ours' });
    }
  });

  it('is from a newer version, whatever is in it', async () => {
    expect(await readFile(fileOf(everyKind(), VERSION + 1))).toEqual({ refused: 'newer' });
    const other = textFile(`{"app":"tradeoff","version":${VERSION + 1},"log":{}}`);
    expect(await readFile(other)).toEqual({ refused: 'newer' });
  });

  it('has a list missing, or something else in its place', async () => {
    for (const answers of [undefined, {}, 'none']) {
      const text = JSON.stringify({ app: 'tradeoff', version: VERSION, ...everyKind(), answers });
      expect(await readFile(textFile(text))).toEqual({ refused: 'damaged' });
    }
  });

  it('is too large, without reading it', async () => {
    const huge = {
      size: LARGEST_FILE + 1,
      text: () => Promise.reject(new Error('it was read')),
    } as unknown as Blob;
    expect(await readFile(huge)).toEqual({ refused: 'too-large' });
  });

  it('can’t be read from the disk', async () => {
    const gone = { size: 1, text: () => Promise.reject(new Error('gone')) } as unknown as Blob;
    expect(await readFile(gone)).toEqual({ refused: 'not-readable' });
  });
});

it('an entry in the file that can’t be read is left out and counted, and the rest is taken', async () => {
  const log = everyKind();
  const text = fileText(VERSION, { ...log, answers: [...log.answers, { at: 'yesterday' }] });
  expect(await readFile(textFile(text))).toEqual({ log, unreadable: 1 });
});

it('ten years of log is far below the largest file, and is read whole', async () => {
  const file = fileOf({ ...emptyHistory(), ...answers(0, 30_000) });
  expect(file.size).toBeGreaterThan(4_000_000);
  expect(file.size * 5).toBeLessThan(LARGEST_FILE);
  const content = await readFile(file);
  expect('log' in content && sizeOf(content.log)).toBe(30_000);
});
