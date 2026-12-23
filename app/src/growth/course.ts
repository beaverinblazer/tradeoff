// How far the learner is in the course, in numbers and words.
import type { Course } from '@tradeoff/content/schema';
import type { Content } from '../content/content.ts';
import { standingOf } from '../decisions/standing.ts';
import { episodesDone } from '../schedule/boxes.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { isFinalTestOver } from '../schedule/final-test.ts';
import { type History, believable } from '../schedule/history.ts';

type Unit = Course['units'][number];

export interface SoFar {
  /** No episode is left. */
  isFinished: boolean;
  /** Where they are, or what is next. */
  where: string;
  episodes: { done: number; all: number };
  /** `all` leaves out what may not be named yet. */
  decisions: { open: number; settled: number; all: number };
}

/** The next episode's unit; or that the final test stands before it, or that none is left. */
export type Place = { is: 'unit'; unit: Unit } | { is: 'final-test' } | { is: 'end' };

/** Before the final test nothing says what the closing unit is about. */
export function placeIn(content: Content, saved: History, today: LocalDay): Place {
  const deck = deckOf(content);
  const done = episodesDone(believable(saved, today));
  const next = deck.episodes.find(({ id }) => !done.has(id));
  if (!next) return { is: 'end' };
  if (next.closing && deck.finalTest.length > 0 && !isFinalTestOver(deck, saved, today)) {
    return { is: 'final-test' };
  }
  const number = content.episodes.find(({ id }) => id === next.id)?.unit;
  const unit = content.course.units.find((one) => one.number === number);
  return unit ? { is: 'unit', unit } : { is: 'end' };
}

export interface UnitSoFar {
  number: number;
  title: string;
  done: number;
  all: number;
}

/** The units that have episodes, with how many of them are done. */
export function unitsSoFar(content: Content, saved: History, today: LocalDay): UnitSoFar[] {
  const deck = deckOf(content);
  const done = episodesDone(believable(saved, today));
  const isNamed = deck.finalTest.length === 0 || isFinalTestOver(deck, saved, today);
  return content.course.units.flatMap(({ number, title, kind }) => {
    const own = content.episodes.filter(({ unit }) => unit === number);
    if (own.length === 0) return [];
    return {
      number,
      title: kind === 'closing' && !isNamed ? 'The last unit, after the final test' : title,
      done: own.filter(({ id }) => done.has(id)).length,
      all: own.length,
    };
  });
}

const whereIn = (place: Place): string => {
  switch (place.is) {
    case 'final-test':
      return 'The final test is next.';
    case 'unit':
      return `You are in unit ${place.unit.number}: ${place.unit.title}.`;
    case 'end':
      return 'You have done every episode. Reviews keep it fresh.';
  }
};

export function soFar(content: Content, saved: History, today: LocalDay): SoFar {
  const deck = deckOf(content);
  const done = episodesDone(believable(saved, today));
  const { listed } = standingOf(content, saved, today);
  return {
    isFinished: deck.episodes.every(({ id }) => done.has(id)),
    where: whereIn(placeIn(content, saved, today)),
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
