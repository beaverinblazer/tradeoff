// What the figures of the plan say about this learner, in plain sentences. The numbers themselves
// come from the scheduler's figures.ts; here is which days they cover and what they mean.
import { type LocalDay, addDays } from '../schedule/days.ts';
import { type Tally, calibration, reviewAccuracy, seenAgainstUnseen } from '../schedule/figures.ts';
import type { Confidence, History } from '../schedule/history.ts';

/** With fewer answers, a single one moves the figure by more than 5 points. */
export const ENOUGH = 20;

/** How many days each figure looks back, today included. */
export const REVIEW_DAYS = 14;
export const SEEN_DAYS = 7;
export const CONFIDENCE_DAYS = 28;

/** The bar for memory, and below which new decisions come too fast. In percent. */
export const GOAL = 85;
export const TOO_LOW = 80;
/** Points by which seen scenarios may go better before it means remembered answers. */
export const GAP_LIMIT = 15;
/** A difference of fewer points is no difference. */
const SAME = 5;
/** Points between the surest and the least sure answers that are more than chance. */
const TELLS = 10;

const HALF = 'A partly right answer counts as half.';

export interface Bar {
  label: string;
  /** In whole percent; undefined with too few answers to say. */
  percent: number | undefined;
  answers: number;
}

export interface Figure {
  title: string;
  /** What was counted, and since when. */
  about: string;
  bars: readonly Bar[];
  /** What it means, or that it is too early to say. */
  meaning: string;
}

const barOf = (label: string, { answers, accuracy }: Tally): Bar => ({
  label,
  answers,
  percent: accuracy === undefined || answers < ENOUGH ? undefined : Math.round(accuracy * 100),
});

const since = (today: LocalDay, days: number) => ({ from: addDays(today, 1 - days) });

function reviewsRight(history: History, today: LocalDay, isFinished: boolean): Figure {
  const bar = barOf('Right', reviewAccuracy(history, since(today, REVIEW_DAYS)));
  const meaningOf = (percent: number) => {
    if (percent >= GOAL) return `You reach the goal of ${GOAL}%: what you learn stays with you.`;
    if (percent >= TOO_LOW) return `That is a little under the goal of ${GOAL}%.`;
    if (isFinished) {
      return `The goal is ${GOAL}%. Under ${TOO_LOW}%, a part of the course has not settled yet. What you get wrong starts again at short intervals, so going on with the reviews is what helps.`;
    }
    return `The goal is ${GOAL}%. Under ${TOO_LOW}%, new decisions are coming faster than they settle: it helps to leave new episodes for a few days and do only the reviews.`;
  };
  return {
    title: 'Do you keep what you learn?',
    about: `Your reviews of the last ${REVIEW_DAYS} days. ${HALF}`,
    bars: [bar],
    meaning:
      bar.percent === undefined
        ? `Too early to say: it takes ${ENOUGH} reviews, and there ${isOrAre(bar.answers)}.`
        : meaningOf(bar.percent),
  };
}

const isOrAre = (count: number) =>
  count === 0 ? 'are none yet' : `${count === 1 ? 'is' : 'are'} ${count} so far`;

function memorisation(history: History, today: LocalDay): Figure {
  const { seen, unseen } = seenAgainstUnseen(history, since(today, SEEN_DAYS));
  const bars = [barOf('Never seen before', unseen), barOf('Seen before', seen)] as const;
  const [fresh, again] = bars.map(({ percent }) => percent);
  const meaningOf = (gap: number) => {
    if (gap > GAP_LIMIT) {
      return `You do ${gap} points better on scenarios you had seen. That is a sign of remembering answers instead of working them out: when a scenario looks familiar, find the words that decide it before you choose.`;
    }
    if (gap > SAME) {
      return `You do ${gap} points better on scenarios you had seen. Up to ${GAP_LIMIT} is normal; more would mean that you remember answers.`;
    }
    return gap < -SAME
      ? 'You do better on scenarios you had never seen, so you are not living on remembered answers.'
      : 'You do about as well on scenarios you had never seen, so you are not living on remembered answers.';
  };
  return {
    title: 'Do you judge, or remember?',
    about: `Scenarios that came back in the last ${SEEN_DAYS} days, against new ones of the same decisions, whenever you first met them. A few points more on the ones you had seen are to be expected, and no sign of remembering. ${HALF}`,
    bars,
    meaning:
      fresh === undefined || again === undefined
        ? `Too early to say: it takes ${ENOUGH} of each. A scenario comes back only when its decision has no new one left for you.`
        : meaningOf(again - fresh),
  };
}

/** The taps, as the cards name them. */
const TAPS: readonly { id: Confidence; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

interface Known {
  label: string;
  percent: number;
}

const FLIP = 'ask yourself what would flip your choice.';

/** Says only what holds for every tap named: the ends are compared, and the middle must fit too. */
function confidenceMeans(surest: Known, middle: Known | undefined, least: Known): string {
  const difference = surest.percent - least.percent;
  if (difference <= -TELLS) {
    return `You are right less often when you tap ${surest.label} than when you tap ${least.label}. Before you tap ${surest.label}, ${FLIP}`;
  }
  const all = [surest, ...(middle ? [middle] : []), least].map(({ percent }) => percent);
  const isFlat = Math.max(...all) - Math.min(...all) < TELLS;
  const isMiddleOut =
    middle !== undefined &&
    (middle.percent > surest.percent + SAME || middle.percent < least.percent - SAME);
  if (middle && !isFlat && (isMiddleOut || difference < TELLS)) {
    return `Your confidence does not follow your results yet: ${surest.label} was right ${surest.percent}% of the time, ${middle.label} ${middle.percent}% and ${least.label} ${least.percent}%. Before you tap, ${FLIP}`;
  }
  const main = isFlat
    ? `You are right about as often whether you are sure or not, so being sure does not tell you much yet. Before you tap, ${FLIP}`
    : `You are right more often when you tap ${surest.label} than when you tap ${least.label}: your confidence means something, which is a part of judgment.`;
  return surest.label === 'High' && surest.percent < TOO_LOW
    ? `${main} High was right only ${surest.percent}% of the time, though: keep it for when you would bet on it.`
    : main;
}

function confidence(history: History, today: LocalDay): Figure {
  const tallies = calibration(history, since(today, CONFIDENCE_DAYS));
  const bars = TAPS.map(({ id, label }) => barOf(label, tallies[id]));
  const known = bars.flatMap(({ label, percent }): Known[] =>
    percent === undefined ? [] : [{ label, percent }],
  );
  const [surest, least] = [known[0], known.at(-1)];
  return {
    title: 'Do you know when you are right?',
    about: `How often you were right in the last ${CONFIDENCE_DAYS} days, by how sure you said you were. ${HALF}`,
    bars,
    meaning:
      !surest || !least || surest === least
        ? `Too early to say: it takes ${ENOUGH} answers at two of the three.`
        : confidenceMeans(surest, known.length === 3 ? known[1] : undefined, least),
  };
}

/** `isFinished`: no episode is left, so none can be put off. */
export const figuresOf = (history: History, today: LocalDay, isFinished: boolean): Figure[] => [
  reviewsRight(history, today, isFinished),
  memorisation(history, today),
  confidence(history, today),
];
