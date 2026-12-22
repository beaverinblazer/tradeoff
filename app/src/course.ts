// The whole course as the screens take it: what the cards need and what the scheduler needs.
import type { Library } from './cards/library.ts';
import type { Content } from './schedule/deck.ts';

export type CourseContent = Library & Content;

/** A course with nothing in it yet. */
export const emptyCourse: CourseContent = {
  course: { units: [], tests: { weekZero: [], final: [] } },
  domains: [],
  decisions: [],
  notes: [],
  scenarios: [],
  episodes: [],
  sources: [],
};
