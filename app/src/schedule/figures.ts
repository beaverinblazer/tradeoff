// The figures that show whether it works. Partial credit counts as half a right answer.
import { episodesDone } from './boxes.ts';
import type { LocalDay } from './days.ts';
import type { Deck } from './deck.ts';
import {
  type Answer,
  Confidence,
  type History,
  type Part,
  type TopicId,
  inOrder,
  isTest,
} from './history.ts';

export interface Tally {
  answers: number;
  /** From 0 to 1; undefined with no answers. */
  accuracy: number | undefined;
}

/** From a day to a day, both included; open where one is left out. */
export interface Period {
  from?: LocalDay | undefined;
  to?: LocalDay | undefined;
}

const CREDIT = { right: 1, partial: 0.5, wrong: 0 } as const;

const tally = (answers: readonly Answer[]): Tally => ({
  answers: answers.length,
  accuracy:
    answers.length === 0
      ? undefined
      : answers.reduce((sum, { result }) => sum + CREDIT[result], 0) / answers.length,
});

const isIn =
  ({ from, to }: Period) =>
  ({ day }: Answer) =>
    (from === undefined || day >= from) && (to === undefined || day <= to);

/**
 * The reviews, in order, each with whether its scenario had been seen: a topic's first answer of the
 * day, when that is a review. A later one follows the explanation, as first-day cards follow the
 * lesson, so it says nothing about memory.
 */
function reviewsOf(history: History) {
  const met = new Set<string>();
  const answeredThatDay = new Set<string>();
  const reviews: { answer: Answer; seen: boolean }[] = [];
  for (const answer of inOrder(history.answers)) {
    if (isTest(answer) || answer.card === 'defend') continue;
    const topicAndDay = `${answer.day} ${answer.topic}`;
    if (answer.part === 'review' && !answeredThatDay.has(topicAndDay)) {
      reviews.push({ answer, seen: met.has(answer.scenario) });
    }
    answeredThatDay.add(topicAndDay);
    met.add(answer.scenario);
  }
  return reviews;
}

/** How many reviews were right, of all topics or of some, such as unit 1's. */
export const reviewAccuracy = (
  history: History,
  period: Period = {},
  topics?: ReadonlySet<TopicId>,
): Tally =>
  tally(
    reviewsOf(history)
      .map(({ answer }) => answer)
      .filter(
        (answer) => isIn(period)(answer) && (topics === undefined || topics.has(answer.topic)),
      ),
  );

/**
 * The memorisation check: the period's reviews on scenarios seen before, against the same topics'
 * reviews on scenarios never seen. Those come from the whole log up to the period's end, since a
 * topic uses up its unseen scenarios before any comes back.
 */
export function seenAgainstUnseen(history: History, { from, to }: Period = {}) {
  const reviews = reviewsOf(history);
  const side = (isSeen: boolean, period: Period) =>
    reviews
      .filter(({ answer, seen }) => seen === isSeen && isIn(period)(answer))
      .map(({ answer }) => answer);
  const seen = side(true, { from, to });
  const unseen = side(false, { to });
  const both = (own: readonly Answer[], other: readonly Answer[]) => {
    const topics = new Set(other.map(({ topic }) => topic));
    return tally(own.filter(({ topic }) => topics.has(topic)));
  };
  return { seen: both(seen, unseen), unseen: both(unseen, seen) };
}

/**
 * Whether confidence follows accuracy: how often each tap was right, over all practice. A Defend has
 * no tap of its own: it carries that of the card it follows.
 */
export function calibration({ answers }: History, period: Period = {}): Record<Confidence, Tally> {
  const practice = answers.filter(
    (answer) => !isTest(answer) && answer.card !== 'defend' && isIn(period)(answer),
  );
  const at = (confidence: Confidence) =>
    tally(practice.filter((answer) => answer.confidence === confidence));
  return { low: at('low'), medium: at('medium'), high: at('high') };
}

/** The decisions the course taught, and the controls. */
export interface Sides {
  taught: Tally;
  controls: Tally;
}

export interface TestResults {
  /** The whole final test. */
  final: Sides;
  /** Only the questions with an answer in both tests, so that both are about the same ones. */
  both: { first: Sides; final: Sides };
}

/** Each question of a test with its first answer, which is the one that counts. */
export function answersIn({ answers }: History, part: Part): Map<string, Answer> {
  const once = new Map<string, Answer>();
  for (const answer of inOrder(answers)) {
    if (answer.part === part && !once.has(answer.scenario)) once.set(answer.scenario, answer);
  }
  return once;
}

/**
 * The two tests, the controls apart from the decisions the course taught. A question's first answer
 * counts, and in the first test only one given before any episode had taught what it is about.
 */
export function testResults({ controls, taughtBy }: Deck, history: History): TestResults {
  const done = episodesDone(history);
  const wasTaught = ({ topic, at }: Answer) =>
    (taughtBy.get(topic) ?? []).some((id) => (done.get(id)?.at ?? at) < at);
  const test = (part: Part) => [...answersIn(history, part).values()];
  const first = test('week-zero-test').filter((answer) => !wasTaught(answer));
  const final = test('final-test');
  const sides = (answers: readonly Answer[]): Sides => ({
    taught: tally(answers.filter(({ topic }) => !controls.has(topic))),
    controls: tally(answers.filter(({ topic }) => controls.has(topic))),
  });
  const alsoIn = (other: readonly Answer[]) => {
    const scenarios = new Set(other.map(({ scenario }) => scenario));
    return ({ scenario }: Answer) => scenarios.has(scenario);
  };
  return {
    final: sides(final),
    both: { first: sides(first.filter(alsoIn(final))), final: sides(final.filter(alsoIn(first))) },
  };
}
