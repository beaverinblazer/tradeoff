// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { type Expected, FORMAT, checkDigit, readCode, writeCode } from './code.ts';
import { codeSteps } from './prompt.ts';
import { refusalText } from './words.ts';

const seven: Expected = { kind: 'session', number: 7, lines: 4, decisions: [12, 19] };
const defend: Expected = { kind: 'defend', number: 13, lines: 3, decisions: [] };
const CODE = 'TR1-S07-4.3.2.4-W12.19-K4';
const good = { scores: [4, 3, 2, 4], weak: [12, 19] };

/** A code with its right check digit, however wrong the rest is. */
const signed = (body: string) => `${body}-K${checkDigit(body)}`;
const why = (pasted: unknown, expected = seven) => {
  const read = readCode(pasted, expected);
  return 'refused' in read ? read.refused : undefined;
};

describe('the check digit', () => {
  it('is the last digit of the sum of every digit before it', () => {
    expect(checkDigit('TR1-S07-4.3.2.4-W12.19')).toBe(4);
    expect(writeCode(seven, good)).toBe(CODE);
  });
});

describe('a good code', () => {
  it('is read alone, with nothing weak too', () => {
    expect(readCode(CODE, seven)).toEqual(good);
    expect(readCode(signed('TR1-S07-4.3.2.4-W0'), seven)).toEqual({ ...good, weak: [] });
  });

  it('is found in a whole message, whatever is around it', () => {
    for (const message of [
      `Well done!\n\n\`\`\`\n${CODE}\n\`\`\`\nSee you next time.`,
      `Your result is **${CODE}**.`,
      `Your result is ${CODE}.`,
      `result:${CODE.toLowerCase()}`,
    ]) {
      expect(readCode(message, seven), message).toEqual(good);
    }
  });

  it('is read though its hyphens became dashes, or something unseen got in', () => {
    for (const dash of ['‑', '–', '—', '−']) {
      expect(readCode(CODE.replaceAll('-', dash), seven), dash).toEqual(good);
    }
    expect(readCode(CODE.replace('.', '\u200B.\u2060'), seven)).toEqual(good);
  });

  it('is read with spaces beside its hyphens and dots, and with words right against it', () => {
    for (const text of [
      'TR1 - S07 - 4.3.2.4 - W12.19 - K4',
      'TR1-S07-4. 3. 2. 4-W12. 19-K4',
      `plaintext${CODE}`,
      `${CODE}. 3 things to read next`,
      `${CODE} - 2 weak decisions`,
      `${CODE}.Next time`,
    ]) {
      expect(readCode(text, seven), text).toEqual(good);
    }
  });

  it('is the last whole one: a chat may correct itself', () => {
    const later = signed('TR1-S07-1.1.1.1-W0');
    expect(readCode(`${CODE} then ${later}`, seven)).toEqual({ scores: [1, 1, 1, 1], weak: [] });
  });

  it('gives no older scores when the correction after it is wrong', () => {
    expect(why(`${CODE} no: ${CODE.replace('K4', 'K5')}`)).toEqual({ why: 'check-digit' });
  });

  it('counts though something cut off or of another session stands after it', () => {
    for (const other of ['TR1-S07-4.3', signed('TR1-S08-1.1.1.1-W0'), signed('TR2-S07-1-W0')]) {
      expect(readCode(`${CODE} and ${other}`, seven), other).toEqual(good);
    }
  });

  it('of a Defend has three scores and no weak decisions', () => {
    expect(readCode(signed('TR1-D13-4.3.2'), defend)).toEqual({ scores: [4, 3, 2], weak: [] });
    expect(why(signed('TR1-D13-4.3.2-W0'), defend)).toEqual({ why: 'cut-off' });
  });

  it('names a weak decision once', () => {
    expect(readCode(signed('TR1-S07-4.3.2.4-W12.12'), seven)).toEqual({ ...good, weak: [12] });
  });
});

describe('a code is refused, and why is said in plain words', () => {
  it.each([
    ['text without one', 'Thanks, that was fun.', { why: 'no-code' }],
    ['a cut-off one', 'TR1-S07-4.3.2.4-W12', { why: 'cut-off' }],
    ['a session’s without its weak decisions', signed('TR1-S07-4.3.2.4'), { why: 'cut-off' }],
    ['a wrong check digit', 'TR1-S07-4.3.2.4-W12.19-K5', { why: 'check-digit' }],
    ['a changed score', 'TR1-S07-4.4.2.4-W12.19-K4', { why: 'check-digit' }],
    ['another session’s', signed('TR1-S08-4.3.2.4-W12.19'), { why: 'other-session' }],
    ['a Defend’s, for a session', signed('TR1-D07-4.3.2'), { why: 'other-session' }],
    ['too few scores', signed('TR1-S07-4.3.2-W12'), { why: 'count', found: 3 }],
    ['too many scores', signed('TR1-S07-4.3.2.4.1-W12'), { why: 'count', found: 5 }],
    ['a score above 4', signed('TR1-S07-5.3.2.4-W12'), { why: 'range' }],
    ['another decision', signed('TR1-S07-4.3.2.4-W12.20'), { why: 'weak', decision: 20 }],
    ['another version of the format', signed('TR2-S07-4.3.2.4-W12'), { why: 'other-version' }],
  ] as const)('%s', (_, pasted, refused) => {
    expect(why(pasted)).toEqual(refused);
    const text = refusalText(refused, seven);
    expect(text.length).toBeGreaterThan(20);
    expect(text).not.toContain(pasted);
  });

  it('a whole one is explained before one that is cut off', () => {
    const cut = 'TR1-S07-4.3';
    expect(why(`${signed('TR1-S07-4.3.2-W12')} ${cut}`)).toEqual({ why: 'count', found: 3 });
    expect(why(`${signed('TR1-S08-4.3.2.4-W12')} ${cut}`)).toEqual({ why: 'other-session' });
  });

  it('what is not text is no code', () => {
    for (const thing of [undefined, null, 7, { text: CODE }, [CODE]]) {
      expect(why(thing)).toEqual({ why: 'no-code' });
    }
  });

  it('a huge or a hostile text is answered quickly, and nothing of it comes out', () => {
    const start = performance.now();
    for (const text of [
      'TR1-'.repeat(200_000),
      `TR1-S07-${'1.'.repeat(300_000)}`,
      'TR1-S07-' + ' '.repeat(190_000),
    ]) {
      expect(why(text)).toBeDefined();
    }
    expect(performance.now() - start).toBeLessThan(2000);
    expect(readCode(`<img src=x onerror=alert(1)>${CODE}<script>`, seven)).toEqual(good);
  });
});

it('the example and the blank in the prompt are not taken for a result', () => {
  for (const about of [seven, defend]) {
    const text = codeSteps(about).join('\n');
    expect(text).toContain(`TR${FORMAT}-`);
    expect(why(text, about)).toBeDefined();
    // Not for that of the session the example is about either.
    expect(why(text, { ...about, number: 98, lines: 2, decisions: [12] })).toBeDefined();
  }
});

it('the sum worked out in the prompt is right', () => {
  for (const about of [seven, defend]) {
    const text = codeSteps(about).join('\n');
    const [, example = '', sum = '', total, digit] =
      /For example (\S+): ([\d+]+) = (\d+), so K(\d)\./.exec(text) ?? [];
    expect(sum.split('+')).toEqual(example.match(/\d/g));
    expect(sum.split('+').reduce((all, one) => all + Number(one), 0)).toBe(Number(total));
    expect(checkDigit(example)).toBe(Number(digit));
  }
});
