// One card of the schedule: a scenario, asked and graded by its key.
import type { Scenario } from '@tradeoff/content/schema';
import type { ComponentChildren } from 'preact';
import type { Answer } from '../schedule/history.ts';
import { Asked } from './Asked.tsx';
import { feedbackOf } from './feedback.ts';
import { type Given, grade } from './grade.ts';
import { type Library, domainName } from './library.ts';
import { KIND_LINES, questionOf } from './question.ts';
import { reportedCard } from './reported.ts';

export interface CardProps {
  scenario: Scenario;
  library: Library;
  /** Once, when the answer is given: with the planned card, it is the answer to record. */
  onAnswer: (answer: Pick<Answer, 'result' | 'confidence'>, given: Given) => void;
  /** The learner has read the answer. */
  onNext: () => void;
  /** More to do with an answered card, above Next; never in a test. */
  more?: ((given: Given) => ComponentChildren) | undefined;
  /** The learner has not met this kind of card: it says what the kind is. */
  isNewKind?: boolean;
  /** In a test: the card says only that the answer is in. */
  hidesAnswer?: boolean;
  /** An answer given before, shown again with what came after it. */
  before?: Given | undefined;
}

/** All a test says of a card: the names of the kinds are the course's, and not met before it. */
export const domainOf = (scenario: Scenario, library: Library) =>
  scenario.card === 'compare' ? 'Two cases' : domainName(scenario.domain, library);

/** A new scenario is a new card: nothing of the last one stays. */
export const Card = ({
  scenario,
  library,
  onAnswer,
  onNext,
  more,
  isNewKind = false,
  hidesAnswer = false,
  before,
}: CardProps) => (
  <Asked
    key={scenario.id}
    question={
      hidesAnswer
        ? { ...questionOf(scenario, library), about: domainOf(scenario, library) }
        : {
            ...questionOf(scenario, library),
            ...(isNewKind ? { explains: KIND_LINES[scenario.card] } : {}),
          }
    }
    feedbackOf={(given) => (hidesAnswer ? undefined : feedbackOf(scenario, given, library))}
    reported={reportedCard(scenario, library, hidesAnswer)}
    asksConfidence
    before={before}
    onAnswer={(given, confidence) => {
      onAnswer({ result: grade(scenario, given), confidence }, given);
    }}
    onNext={onNext}
    more={more}
  />
);
