// One card of the schedule: a scenario, asked and graded by its key.
import type { Scenario } from '@tradeoff/content/schema';
import type { Answer } from '../schedule/history.ts';
import { Asked } from './Asked.tsx';
import { feedbackOf } from './feedback.ts';
import { type Given, grade } from './grade.ts';
import type { Library } from './library.ts';
import { questionOf } from './question.ts';

export interface CardProps {
  scenario: Scenario;
  library: Library;
  /** Once, when the answer is given: with the planned card, it is the answer to record. */
  onAnswer: (answer: Pick<Answer, 'result' | 'confidence'>, given: Given) => void;
  /** The learner has read the answer. */
  onNext: () => void;
  /** In a test: the card says only that the answer is in. */
  hidesAnswer?: boolean;
  /** An answer given before, shown again with what came after it. */
  before?: Given | undefined;
}

/** A new scenario is a new card: nothing of the last one stays. */
export const Card = ({
  scenario,
  library,
  onAnswer,
  onNext,
  hidesAnswer = false,
  before,
}: CardProps) => (
  <Asked
    key={scenario.id}
    question={questionOf(scenario, library)}
    feedbackOf={(given) => (hidesAnswer ? undefined : feedbackOf(scenario, given, library))}
    asksConfidence
    before={before}
    onAnswer={(given, confidence) => {
      onAnswer({ result: grade(scenario, given), confidence }, given);
    }}
    onNext={onNext}
  />
);
