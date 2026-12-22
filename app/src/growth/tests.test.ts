// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Sides, TestResults } from '../schedule/figures.ts';
import { testsFigure } from './tests.ts';

/** Points out of five, or of another number. */
const tally = (points: number, answers = 5) => ({
  answers,
  accuracy: answers === 0 ? undefined : points / answers,
});
const sides = (taught: number, controls: number, answers = 5): Sides => ({
  taught: tally(taught, answers),
  controls: tally(controls, answers),
});
const results = (first: Sides, final: Sides, whole = final): TestResults => ({
  final: whole,
  both: { first, final },
});
const wordsOf = (one: TestResults) => testsFigure(one).meaning.join(' ');

const TO_THE_COURSE = 'points to the course';
const CANT_TELL = 'these tests can’t tell what the course added';

describe('what both tests say', () => {
  it('tells how each side moved, in answers and not in percent', () => {
    const one = results(sides(1.5, 2), sides(4.5, 2.5));
    expect(wordsOf(one)).toContain(
      'On the decisions the course taught, you went from 1.5 to 4.5 of 5. On those it had not mentioned, you went from 2 to 2.5 of 5.',
    );
    expect(wordsOf(results(sides(1, 2), sides(1, 3)))).toContain('you stayed at 1 of 5');
    expect(wordsOf(one)).not.toContain('%');
    expect(testsFigure(one).sides.map(({ bars }) => bars)).toEqual([
      [
        { label: 'First test', points: 1.5, of: 5 },
        { label: 'Final test', points: 4.5, of: 5 },
      ],
      [
        { label: 'First test', points: 2, of: 5 },
        { label: 'Final test', points: 2.5, of: 5 },
      ],
    ]);
  });

  it('only what the taught side gained beyond the controls points to the course', () => {
    expect(wordsOf(results(sides(1, 1), sides(4, 2)))).toContain(TO_THE_COURSE);
    expect(wordsOf(results(sides(1, 1), sides(4, 4)))).toContain(CANT_TELL);
  });

  it('takes two whole answers of five, of the smaller side, and is still called a hint', () => {
    const two = wordsOf(results(sides(1, 1), sides(3, 1)));
    expect(two).toContain(TO_THE_COURSE);
    expect(two).toContain('a hint, not as proof');
    expect(wordsOf(results(sides(1, 1), sides(2.5, 1)))).toContain(CANT_TELL);
    const uneven = (taught: number): Sides => ({ taught: tally(taught, 10), controls: tally(1) });
    expect(wordsOf(results(uneven(2), uneven(5)))).toContain(CANT_TELL);
    expect(wordsOf(results(uneven(2), uneven(6)))).toContain(TO_THE_COURSE);
  });

  it('a difference of just two answers counts, whatever fractions make of it', () => {
    for (let answers = 3; answers <= 5; answers++) {
      for (let from = 0; from + 2 <= answers; from += 0.5) {
        const text = wordsOf(results(sides(from, 1, answers), sides(from + 2, 1, answers)));
        expect(text, `${from} of ${answers}`).toContain(TO_THE_COURSE);
      }
    }
  });

  it('fewer than five questions a side don’t lower the bar under two answers', () => {
    expect(wordsOf(results(sides(0, 1, 2), sides(1.5, 1, 2)))).toContain(CANT_TELL);
    expect(wordsOf(results(sides(0, 1, 1), sides(1, 1, 1)))).toContain(CANT_TELL);
  });

  it('more questions make it wrong no more often: how likely it credits a course that adds nothing', () => {
    /** How likely `right` of `n` answers are right, each with the chance `p`. */
    const chance = (right: number, n: number, p: number) => {
      let ways = 1;
      for (let i = 1; i <= right; i++) ways = (ways * (n - right + i)) / i;
      return ways * p ** right * (1 - p) ** (n - right);
    };
    /** 40% right at first and 50% at the end, on both sides. */
    const wrongly = (n: number) => {
      const counts = Array.from({ length: n + 1 }, (_, i) => i);
      let sum = 0;
      for (const taught of counts) {
        for (const controls of counts) {
          for (const lastTaught of counts) {
            for (const lastControls of counts) {
              const one = results(sides(taught, controls, n), sides(lastTaught, lastControls, n));
              if (!wordsOf(one).includes(TO_THE_COURSE)) continue;
              sum +=
                chance(taught, n, 0.4) *
                chance(controls, n, 0.4) *
                chance(lastTaught, n, 0.5) *
                chance(lastControls, n, 0.5);
            }
          }
        }
      }
      return sum;
    };
    const five = wrongly(5);
    expect(five).toBeCloseTo(0.25, 1);
    for (const more of [6, 8, 10]) expect(wrongly(more), `${more} a side`).toBeLessThan(five);
  });

  it('the note under it claims no more than the sentence over it', () => {
    const { about } = testsFigure(results(sides(1, 1), sides(1, 1)));
    expect(about).toContain('can come from the course, or from chance');
  });

  it('does not credit the course with a gain that was none', () => {
    const text = wordsOf(results(sides(3, 4), sides(3, 1)));
    expect(text).toContain('held better than the rest');
    expect(text).not.toContain('You gained');
  });

  it('does not credit the course when the controls were nearly all right before it', () => {
    const gained = wordsOf(results(sides(5, 9, 10), sides(9, 10, 10)));
    expect(gained).toContain('they can’t show what you would have gained without it');
    expect(gained).not.toContain(TO_THE_COURSE);
    const held = wordsOf(results(sides(5, 9, 10), sides(5, 5, 10)));
    expect(held).toContain('nearly all of the others right before the course');
    expect(held).not.toContain(TO_THE_COURSE);
    expect(wordsOf(results(sides(5, 8.5, 10), sides(9, 8.5, 10)))).toContain(TO_THE_COURSE);
  });

  it('does not credit the course when the controls were nearly all right at the end', () => {
    const top = wordsOf(results(sides(3, 7, 10), sides(10, 10, 10)));
    expect(top).toContain('little room to gain as much');
    expect(top).not.toContain(TO_THE_COURSE);
    const ninth = wordsOf(results(sides(3, 7, 10), sides(9, 9, 10)));
    expect(ninth).toContain('little room to gain as much');
    expect(wordsOf(results(sides(3, 7, 10), sides(9, 7, 10)))).toContain(TO_THE_COURSE);
  });

  it('does not say that nothing was gained when the taught ones were nearly all right before', () => {
    const text = wordsOf(results(sides(9, 3, 10), sides(9, 8, 10)));
    expect(text).toContain('little left');
    expect(text).not.toContain('did not gain more');
    expect(wordsOf(results(sides(9, 3, 10), sides(7, 6, 10)))).toContain('did not gain more');
  });

  it('says so when the controls gained more', () => {
    expect(wordsOf(results(sides(2, 1), sides(2, 4)))).toContain('do not show that it helped');
  });

  it('says so when there was little left to gain', () => {
    expect(wordsOf(results(sides(4.5, 2), sides(5, 2)))).toContain('little left');
  });
});

describe('every combination of up, down and level', () => {
  /** What each sentence claims of how the two sides moved. */
  const CLAIMS: Record<string, (t: number, c: number, beyond: number) => boolean> = {
    'You stayed where you were on both,': (t, c) => t === 0 && c === 0,
    'You gained as much on both,': (t, c, beyond) => t > 0 && c > 0 && beyond === 0,
    'You did worse on both, by as much,': (t, c, beyond) => t < 0 && c < 0 && beyond === 0,
    'You gained on both.': (t, c) => t > 0 && c > 0,
    'You did worse on both.': (t, c) => t < 0 && c < 0,
    'You gained on both, and more on the rest.': (t, c, beyond) => t > 0 && c > 0 && beyond < 0,
    'You gained more on what the course taught': (t, c, beyond) => t > 0 && c > 0 && beyond > 0,
    'You gained on what the course taught and not on the rest': (t, c) => t > 0 && c <= 0,
    'You gained on the rest and not on what the course taught.': (t, c) => c > 0 && t <= 0,
    'You held what the course taught, and not the rest.': (t, c) => t === 0 && c < 0,
    'You held the rest, and not what the course taught.': (t, c) => c === 0 && t < 0,
    'You held what the course taught better than the others.': (t, c, beyond) =>
      t <= 0 && beyond > 0,
    'What the course taught you held better than the rest,': (t, c, beyond) => t <= 0 && beyond > 0,
    'You did not gain more on what the course taught,': (t, c, beyond) => beyond < 0,
    'of the taught ones right before the course, so there was little left': (t) => t >= 0,
  };
  const SIZES = [
    { taught: 1, controls: 1, step: 0.5 },
    { taught: 2, controls: 3, step: 0.5 },
    { taught: 5, controls: 5, step: 0.5 },
    { taught: 10, controls: 5, step: 1 },
    { taught: 10, controls: 10, step: 1 },
  ];
  const range = (to: number, step: number) =>
    Array.from({ length: to / step + 1 }, (_, i) => i * step);

  /** Each way both tests can go, with its words but the first sentence, which only counts. */
  function* everyWay() {
    for (const { taught, controls, step } of SIZES) {
      for (const t1 of range(taught, step)) {
        for (const t2 of range(taught, step)) {
          for (const c1 of range(controls, step)) {
            for (const c2 of range(controls, step)) {
              const one = results(
                { taught: tally(t1, taught), controls: tally(c1, controls) },
                { taught: tally(t2, taught), controls: tally(c2, controls) },
              );
              // In whole numbers, for fractions would make two equal gains differ.
              const beyond = (t2 - t1) * controls - (c2 - c1) * taught;
              const way = `${t1} to ${t2} of ${taught}, ${c1} to ${c2} of ${controls}`;
              const words = testsFigure(one).meaning.slice(1).join(' ');
              yield {
                t: t2 - t1,
                c: c2 - c1,
                beyond,
                words,
                way,
                t1,
                t2,
                c1,
                c2,
                taught,
                controls,
              };
            }
          }
        }
      }
    }
  }

  it('says one thing of how both sides moved, and it is true', () => {
    const said = new Set<string>();
    for (const { t, c, beyond, words, way } of everyWay()) {
      const claims = Object.entries(CLAIMS).filter(([claim]) => words.includes(claim));
      if (claims.length !== 1) expect.fail(`${way}: ${claims.length} claims in “${words}”`);
      for (const [claim, holds] of claims) {
        said.add(claim);
        if (!holds(t, c, beyond)) expect.fail(`${way}: “${words}”`);
      }
    }
    expect([...said].sort()).toEqual(Object.keys(CLAIMS).sort());
  });

  it('never calls a gain chance where it does not credit the course', () => {
    for (const { t, words, way } of everyWay()) {
      const isBlamed = words.includes('chance') && !words.includes(TO_THE_COURSE);
      if (t > 0 && isBlamed && !words.includes('did not gain more')) {
        expect.fail(`${way}: “${words}”`);
      }
    }
  });

  it('says “all” only of all, and “nearly all” only of nine in ten or more', () => {
    for (const one of everyWay()) {
      const { words, way } = one;
      const match = /(nearly all|all) of the (others|taught ones) right( before)?/.exec(words);
      if (!match) continue;
      const [, much, side, before] = match;
      const [points, of] =
        side === 'others'
          ? [before ? one.c1 : one.c2, one.controls]
          : [before ? one.t1 : one.t2, one.taught];
      const isTrue = much === 'all' ? points === of : points < of && points >= 0.9 * of;
      if (!isTrue) expect.fail(`${way}: “${words}”`);
    }
  });
});

describe('what can’t be compared', () => {
  const none = sides(0, 0, 0);

  it('without a first test it says what the final one can and can’t show, and shows all of it', () => {
    const one = results(none, none, sides(4, 2));
    expect(wordsOf(one)).toContain('There is no first test to compare this with');
    expect(wordsOf(one)).not.toMatch(/from \d|points to/);
    expect(testsFigure(one).sides.map(({ bars }) => bars)).toEqual([
      [{ label: 'Final test', points: 4, of: 5 }],
      [{ label: 'Final test', points: 2, of: 5 }],
    ]);
  });

  it('a first test left halfway is compared as far as it goes, and that is said', () => {
    const one = results(sides(1, 1, 3), sides(3, 1, 3), sides(4, 2));
    expect(wordsOf(one)).toContain('Only the 6 questions with an answer in both tests');
    expect(wordsOf(results(sides(1, 1), sides(3, 1)))).not.toContain('Only the');
  });

  it('who had fewer questions in the first test also sees the whole final test', () => {
    const one = results(sides(1, 1, 3), sides(3, 1, 3), sides(4, 2));
    const whole =
      'In the whole final test you had right: 4 of 5 on the decisions the course taught, and 2 of 5 on those it had not mentioned.';
    expect(wordsOf(one)).toContain(whole);
    expect(wordsOf(results(sides(1, 1), sides(3, 1)))).not.toContain('whole final test');
  });

  it('one question is one, with the word that goes with it', () => {
    const first = { taught: tally(1, 1), controls: tally(0, 0) };
    const text = wordsOf(results(first, first, sides(4, 2)));
    expect(text).toContain('Only the 1 question with an answer in both tests is compared.');
  });

  it('the heading names a first test only where there was one', () => {
    expect(testsFigure(results(none, none, sides(4, 2))).title).toBe('The final test');
    expect(testsFigure(results(sides(1, 1), sides(3, 1))).title).toBe(
      'The first test and the final test',
    );
  });

  it('with one side missing in the first test it draws no conclusion about the course', () => {
    const onlyTaught = { taught: tally(1, 3), controls: tally(0, 0) };
    const text = wordsOf(
      results(onlyTaught, { taught: tally(3, 3), controls: tally(0, 0) }, sides(4, 2)),
    );
    expect(text).toContain('from 1 to 3 of 3');
    expect(text).toContain('can’t be said');
    expect(text).not.toContain(TO_THE_COURSE);
    const onlyControls = { taught: tally(0, 0), controls: tally(1, 3) };
    const other = wordsOf(results(onlyControls, onlyControls, sides(4, 2)));
    expect(other).toContain('can’t be said');
    expect(other).not.toContain(TO_THE_COURSE);
  });
});
