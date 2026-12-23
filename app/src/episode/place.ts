// Where the learner is in an episode, with the answers given so far. The log gets the episode only
// at its end.
import { type Episode, Slug } from '@tradeoff/content/schema';
import { z } from 'zod';
import { KeptGiven, kept } from '../cards/kept.ts';
import type { Content } from '../content/content.ts';
import {
  type Part,
  diagramOf,
  exerciseQuestion,
  partsOf,
  stepQuestion,
  stillFits,
  tappable,
} from './parts.ts';

const Place = z.object({
  episode: Slug,
  /** The part they are at, from 0. */
  at: z.int().min(0),
  /** The answers, by part. The last may be to the part they are at: answered, not yet left. */
  given: z.array(KeptGiven),
});
export type Place = z.output<typeof Place>;

const place = kept('tradeoff-episode', Place);

/** Undefined when they are in none, or in another one. */
export function readPlace(episode: string): Place | undefined {
  const one = place.read();
  return one?.episode === episode ? one : undefined;
}

/** Where the learner left this episode; its start, too, when it has changed since. */
export function placeIn(episode: Episode, parts: readonly Part[], content: Content): Place {
  const start = { episode: episode.id, at: 0, given: [] };
  const place = readPlace(episode.id);
  if (!place || place.at >= parts.length) return start;
  const drawn = diagramOf(episode, content);
  const isWhole = parts.slice(0, place.at + 1).every((part, i) => {
    const given = place.given[i];
    if (!given) return i === place.at;
    if (part.is === 'notes') return false;
    return part.is === 'exercise'
      ? stillFits(exerciseQuestion(episode), given, drawn ? tappable(episode, drawn.diagram) : [])
      : stillFits(stepQuestion(part), given, []);
  });
  return isWhole ? place : start;
}

/** How many parts are behind the learner; one they have answered is, though they may still read. */
export const behind = ({ at, given }: Place) => (given[at] ? at + 1 : at);

/** An episode begun and not ended, and how many of its parts are done. */
export interface Begun {
  episode: Episode;
  done: number;
  all: number;
}

/** The one the learner is in the middle of; undefined when they are in none. */
export function begunIn(content: Content): Begun | undefined {
  const id = place.read()?.episode;
  const episode = content.episodes.find((one) => one.id === id);
  if (!episode) return undefined;
  const parts = partsOf(episode, content);
  const done = behind(placeIn(episode, parts, content));
  return done > 0 ? { episode, done, all: parts.length } : undefined;
}

export const writePlace = place.write;
export const forgetPlace = place.forget;
