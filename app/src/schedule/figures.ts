// The figures that show whether it works. Partial credit counts as half a right answer.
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
  from?: LocalDay;
  to?: LocalDay;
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

const isReview = ({ part, card }: Answer) => part === 'review' && card !== 'defend';

/** How many reviews were right, of all topics or of some, such as unit 1's. */
export const reviewAccuracy = (
  { answers }: History,
  period: Period = {},
  topics?: ReadonlySet<TopicId>,
): Tally =>
  tally(
    answers.filter(
      (answer) =>
        isReview(answer) &&
        isIn(period)(answer) &&
        (topics === undefined || topics.has(answer.topic)),
    ),
  );

/**
 * The memorisation check: reviews on scenarios seen before against ones never seen, for the topics
 * that had both in the period. First-day cards are left out, since they follow the lesson.
 */
export function seenAgainstUnseen(history: History, period: Period = {}) {
  const met = new Set<string>();
  const reviews: { answer: Answer; seen: boolean }[] = [];
  for (const answer of inOrder(history.answers)) {
    if (isReview(answer) && isIn(period)(answer)) {
      reviews.push({ answer, seen: met.has(answer.scenario) });
    }
    met.add(answer.scenario);
  }
  const topicsWith = (seen: boolean) =>
    new Set(reviews.filter((one) => one.seen === seen).map(({ answer }) => answer.topic));
  const [withSeen, withUnseen] = [topicsWith(true), topicsWith(false)];
  const side = (seen: boolean) =>
    tally(
      reviews
        .filter((one) => one.seen === seen)
        .map(({ answer }) => answer)
        .filter(({ topic }) => withSeen.has(topic) && withUnseen.has(topic)),
    );
  return { seen: side(true), unseen: side(false) };
}

/** Whether confidence follows accuracy: how often each tap was right, over all practice. */
export function calibration({ answers }: History, period: Period = {}): Record<Confidence, Tally> {
  const practice = answers.filter((answer) => !isTest(answer) && isIn(period)(answer));
  const at = (confidence: Confidence) =>
    tally(practice.filter((answer) => answer.confidence === confidence));
  return { low: at('low'), medium: at('medium'), high: at('high') };
}

/** The two tests, the controls apart from the decisions the course taught. */
export function testAccuracy({ controls }: Deck, { answers }: History) {
  const test = (part: Part) => {
    const own = answers.filter((answer) => answer.part === part);
    return {
      controls: tally(own.filter(({ topic }) => controls.has(topic))),
      taught: tally(own.filter(({ topic }) => !controls.has(topic))),
    };
  };
  return { weekZero: test('week-zero-test'), final: test('final-test') };
}
