// What the two tests say together, in plain sentences. The numbers come from the scheduler's
// figures.ts. With so few questions, chance can do a lot, so the words claim little.
import type { TestResults, Sides, Tally } from '../schedule/figures.ts';

/**
 * By how many answers one side must move more than the other before it means anything: two of five,
 * and more of more questions, for chance swings wider with them, by the square root.
 */
const tells = (questions: number) => 2 * Math.sqrt(Math.max(questions, 5) / 5);
/** From this share on, there was little left to gain. */
const NEARLY_ALL = 0.9;

export interface TestBar {
  label: string;
  /** Partial credit is half a point. */
  points: number;
  of: number;
}

export interface TestSide {
  title: string;
  bars: readonly TestBar[];
}

export interface TestsFigure {
  sides: readonly TestSide[];
  meaning: readonly string[];
  about: string;
}

const pointsOf = ({ answers, accuracy }: Tally) => Math.round((accuracy ?? 0) * answers * 2) / 2;
const barOf = (label: string, tally: Tally): TestBar => ({
  label,
  points: pointsOf(tally),
  of: tally.answers,
});

const HINT =
  'With so few questions, chance alone can make such a difference: take it as a hint, not as proof.';

/** What the taught decisions gained beyond the controls, as far as so few answers can say. */
function verdict(first: Sides, final: Sides): string {
  const share = ({ accuracy }: Tally) => accuracy ?? 0;
  const gain = share(final.taught) - share(first.taught);
  const beyond = gain - (share(final.controls) - share(first.controls));
  const questions = Math.min(first.taught.answers, first.controls.answers);
  const inAnswers = beyond * questions;
  // Shares are fractions, so a difference of just two answers may come out a hair less.
  const reaches = (answers: number) => answers >= tells(questions) - 1e-9;
  if (reaches(inAnswers)) {
    // Controls that were nearly all right could not gain, so they are no measure of the course.
    if (share(first.controls) >= NEARLY_ALL) {
      return gain > 0
        ? 'You gained more on what the course taught. But you had nearly all of the others right before the course, so they can’t show what you would have gained without it.'
        : 'You held what the course taught better than the others. But you had nearly all of the others right before the course, and from so high a score chance alone can take you down.';
    }
    // Controls that ended nearly all right have gained, but had little room to gain as much.
    if (share(final.controls) >= NEARLY_ALL) {
      return 'You gained more on what the course taught. But at the end you had nearly all of the others right too, so they had little room to gain as much.';
    }
    return gain > 0
      ? `You gained more on what the course taught, and that difference points to the course. ${HINT}`
      : `What the course taught you held better than the rest, which points to the course. ${HINT}`;
  }
  const LITTLE_LEFT =
    'You had nearly all of the taught ones right before the course, so there was little left for these tests to show.';
  if (reaches(-inAnswers)) {
    // From nearly all right one can hardly gain more, so only a fall says anything.
    if (share(first.taught) >= NEARLY_ALL && gain >= 0) return LITTLE_LEFT;
    return `You did not gain more on what the course taught, so these tests do not show that it helped. ${HINT}`;
  }
  return share(first.taught) >= NEARLY_ALL
    ? LITTLE_LEFT
    : 'The difference between the two is too small to tell from chance.';
}

const moved = (first: Tally, final: Tally) =>
  pointsOf(first) === pointsOf(final)
    ? `you stayed at ${pointsOf(final)} of ${final.answers}`
    : `you went from ${pointsOf(first)} to ${pointsOf(final)} of ${final.answers}`;

function meaningOf({ final: whole, both: { first, final } }: TestResults): string[] {
  const { taught, controls } = first;
  if (taught.answers + controls.answers === 0) {
    return [
      'There is no first test to compare this with. So it shows where you are now, but not how far you have come, nor what the course added.',
    ];
  }
  const left = whole.taught.answers + whole.controls.answers - taught.answers - controls.answers;
  const some =
    left > 0
      ? [
          `Only the ${taught.answers + controls.answers} questions with an answer in both tests are compared.`,
        ]
      : [];
  if (controls.answers === 0) {
    return [
      `On the decisions the course taught, ${moved(taught, final.taught)}. How much of that is the course’s can’t be said: the first test has no answer of yours on the decisions it did not teach.`,
      ...some,
    ];
  }
  if (taught.answers === 0) {
    return [
      'What the course added can’t be said: the first test has no answer of yours on the decisions it taught.',
      ...some,
    ];
  }
  return [
    `On the decisions the course taught, ${moved(taught, final.taught)}. On those it had not mentioned, ${moved(controls, final.controls)}.`,
    verdict(first, final),
    ...some,
  ];
}

export function testsFigure(results: TestResults): TestsFigure {
  const { final, both } = results;
  const side = (title: string, of: keyof Sides): TestSide => ({
    title,
    // Without a first answer to compare, all of the final test is shown.
    bars:
      both.first[of].answers > 0
        ? [barOf('First test', both.first[of]), barOf('Final test', both.final[of])]
        : [barOf('Final test', final[of])],
  });
  return {
    sides: [
      side('Decisions the course taught', 'taught'),
      side('Decisions it had not mentioned', 'controls'),
    ].filter(({ bars }) => bars.some(({ of }) => of > 0)),
    meaning: meaningOf(results),
    about:
      'Some of the questions were about decisions that the course leaves to its last unit. What you gain on those comes from elsewhere: from your work, from practice in general, or from meeting a question twice. What you gain on the taught ones beyond that can come from the course, or from chance. A partly right answer counts as half.',
  };
}
