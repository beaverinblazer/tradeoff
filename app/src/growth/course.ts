// How far the learner is in the course, in numbers and words.
import type { CourseContent } from '../course.ts';
import { standingOf } from '../decisions/standing.ts';
import { episodesDone } from '../schedule/boxes.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { isFinalTestOver } from '../schedule/final-test.ts';
import { type History, believable } from '../schedule/history.ts';

export interface SoFar {
  /** No episode is left. */
  isFinished: boolean;
  /** Where they are, or what is next. */
  where: string;
  episodes: { done: number; all: number };
  /** `all` leaves out what may not be named yet. */
  decisions: { open: number; settled: number; all: number };
}

export function soFar(content: CourseContent, saved: History, today: LocalDay): SoFar {
  const deck = deckOf(content);
  const done = episodesDone(believable(saved, today));
  const next = deck.episodes.find(({ id }) => !done.has(id));
  const unitNumber = content.episodes.find(({ id }) => id === next?.id)?.unit;
  const unit = content.course.units.find(({ number }) => number === unitNumber);
  const isTestNext =
    next?.closing && deck.finalTest.length > 0 && !isFinalTestOver(deck, saved, today);
  const { listed } = standingOf(content, saved, today);
  return {
    isFinished: next === undefined,
    where: isTestNext
      ? 'The final test is next.'
      : unit
        ? `You are in unit ${unit.number}: ${unit.title}.`
        : 'You have done every episode. Reviews keep it fresh.',
    episodes: {
      done: deck.episodes.filter(({ id }) => done.has(id)).length,
      all: deck.episodes.length,
    },
    decisions: {
      open: listed.filter(({ isOpen }) => isOpen).length,
      settled: listed.filter(({ isSettled }) => isSettled).length,
      all: listed.length,
    },
  };
}
