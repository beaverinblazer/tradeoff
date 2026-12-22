// What a report about a card calls it.
import type { Scenario } from '@tradeoff/content/schema';
import type { Reported } from '../report/report.ts';
import type { Library } from './library.ts';
import { questionOf } from './question.ts';

/** In a test no answer is shown, and an id may hold it: there the card goes by its opening words. */
export const reportedCard = (
  scenario: Scenario,
  library: Library,
  hidesAnswer: boolean,
): Reported =>
  hidesAnswer
    ? { kind: 'test card', title: questionOf(scenario, library).scenes[0]?.text ?? '' }
    : { kind: 'card', id: scenario.id };
