// The part of the course the session screens need; the app's whole course fits as it is.
import type { Decision, Episode, Scenario, Session } from '@tradeoff/content/schema';
import type { Library } from '../cards/library.ts';
import type { Content as DeckContent } from '../schedule/deck.ts';

export interface SessionCourse extends Library, Omit<DeckContent, 'decisions' | 'notes'> {
  decisions: readonly Decision[];
  notes: Library['notes'];
  episodes: readonly Episode[];
  scenarios: readonly Scenario[];
  sessions: readonly Session[];
}

/** The decisions a session names, as far as the course has them. */
export const decisionsOf = ({ decisions }: Session, course: SessionCourse): Decision[] =>
  course.decisions.filter(({ number }) => decisions.includes(number));
