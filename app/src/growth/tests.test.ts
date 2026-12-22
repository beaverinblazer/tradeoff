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
const CANT_TELL = 'too small to tell from chance';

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
