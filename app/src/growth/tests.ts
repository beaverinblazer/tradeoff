// What the two tests say together, in plain sentences. The numbers come from the scheduler's
// figures.ts. With so few questions, chance can do a lot, so the words claim little.
import { counted } from '../progress/words.ts';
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
  title: string;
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

const share = ({ accuracy }: Tally) => accuracy ?? 0;
/** "All" or "nearly all", for a side that had little left to gain. */
const nearlyAll = (tally: Tally) => (share(tally) === 1 ? 'all' : 'nearly all');

const CANT_TELL = 'so these tests can’t tell what the course added.';

/** Both sides moved about alike: what each did, and that it says nothing about the course. */
function alike(taught: number, controls: number, isSame: boolean): string {
  if (isSame) {
    if (taught === 0) return `You stayed where you were on both, ${CANT_TELL}`;
    return `${taught > 0 ? 'You gained as much on both' : 'You did worse on both, by as much'}, ${CANT_TELL}`;
  }
  const what = () => {
    if (taught > 0 && controls > 0) return 'You gained on both.';
    if (taught < 0 && controls < 0) return 'You did worse on both.';
    if (taught > 0) return 'You gained on what the course taught and not on the rest.';
    if (controls > 0) return 'You gained on the rest and not on what the course taught.';
    return taught === 0
      ? 'You held what the course taught, and not the rest.'
      : 'You held the rest, and not what the course taught.';
  };
  return `${what()} But the difference between the two is too small for so few questions, ${CANT_TELL}`;
}

/** What the taught decisions gained beyond the controls, as far as so few answers can say. */
function verdict(first: Sides, final: Sides): string {
  const gain = (side: keyof Sides) => share(final[side]) - share(first[side]);
  /** Up, down or level: above, below or at 0. */
  const way = (side: keyof Sides) => pointsOf(final[side]) - pointsOf(first[side]);
  const [taught, controls] = [way('taught'), way('controls')];
  const beyond = gain('taught') - gain('controls');
  const questions = Math.min(first.taught.answers, first.controls.answers);
  const inAnswers = beyond * questions;
  // Shares are fractions, so a difference of just two answers may come out a hair less.
  const reaches = (answers: number) => answers >= tells(questions) - 1e-9;
  if (reaches(inAnswers)) {
    const ahead =
      controls > 0
        ? 'You gained more on what the course taught'
        : 'You gained on what the course taught and not on the rest';
    // Controls that were nearly all right could not gain, so they are no measure of the course.
    if (share(first.controls) >= NEARLY_ALL) {
      const before = `But you had ${nearlyAll(first.controls)} of the others right before the course`;
      return taught > 0
        ? `${ahead}. ${before}, so they can’t show what you would have gained without it.`
        : `You held what the course taught better than the others. ${before}, and from so high a score chance alone can take you down.`;
    }
    // Controls that ended nearly all right have gained, but had little room to gain as much.
    if (share(final.controls) >= NEARLY_ALL) {
      return `${ahead}. But at the end you had ${nearlyAll(final.controls)} of the others right, so they had little room to gain as much.`;
    }
    return taught > 0
      ? `${ahead}, and that difference points to the course. ${HINT}`
      : `What the course taught you held better than the rest, which points to the course. ${HINT}`;
  }
  // From nearly all right one can hardly gain more, so only a fall says anything.
  if (share(first.taught) >= NEARLY_ALL && taught >= 0) {
    return `You had ${nearlyAll(first.taught)} of the taught ones right before the course, so there was little left for these tests to show.`;
  }
  if (reaches(-inAnswers)) {
    // The same as for the controls: no room is no sign against the course.
    if (taught > 0 && share(final.taught) >= NEARLY_ALL) {
      return `You gained on both, and more on the rest. But at the end you had ${nearlyAll(final.taught)} of the taught ones right, so they had little room to gain as much.`;
    }
    return `You did not gain more on what the course taught, so these tests do not show that it helped. ${HINT}`;
  }
  return alike(taught, controls, Math.abs(beyond) < 1e-9);
}

const moved = (first: Tally, final: Tally) =>
  pointsOf(first) === pointsOf(final)
    ? `you stayed at ${pointsOf(final)} of ${final.answers}`
    : `you went from ${pointsOf(first)} to ${pointsOf(final)} of ${final.answers}`;

/** The final test by itself, for who had fewer questions in the first. */
function wholeTest({ taught, controls }: Sides): string {
  const right = (tally: Tally, on: string) =>
    tally.answers > 0 ? [`${pointsOf(tally)} of ${tally.answers} ${on}`] : [];
  const parts = [
    ...right(taught, 'on the decisions the course taught'),
    ...right(controls, 'on those it had not mentioned'),
  ];
  return `In the whole final test you had right: ${parts.join(', and ')}.`;
}

const hasFirst = ({ both: { first } }: TestResults) =>
  first.taught.answers + first.controls.answers > 0;

function meaningOf(results: TestResults): string[] {
  const {
    final: whole,
    both: { first, final },
  } = results;
  const { taught, controls } = first;
  if (!hasFirst(results)) {
    return [
      'There is no first test to compare this with. So it shows where you are now, but not how far you have come, nor what the course added.',
    ];
  }
  const compared = taught.answers + controls.answers;
  const left = whole.taught.answers + whole.controls.answers - compared;
  const some =
    left > 0
      ? [
          `Only the ${counted(compared, 'question')} with an answer in both tests ${compared === 1 ? 'is' : 'are'} compared.`,
          wholeTest(whole),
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
    title: hasFirst(results) ? 'The first test and the final test' : 'The final test',
    sides: [
      side('Decisions the course taught', 'taught'),
      side('Decisions it had not mentioned', 'controls'),
    ].filter(({ bars }) => bars.some(({ of }) => of > 0)),
    meaning: meaningOf(results),
    about:
      'Some of the questions were about decisions that the course leaves to its last unit. What you gain on those comes from elsewhere: from your work, from practice in general, or from meeting a question twice. What you gain on the taught ones beyond that can come from the course, or from chance. A partly right answer counts as half.',
  };
}
