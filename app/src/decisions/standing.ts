// What of the course a learner may see: which decisions are open, and when the others come.
import type { Course, Decision, Note } from '@tradeoff/content/schema';
import type { CourseContent } from '../course.ts';
import { episodesDone, placesOf } from '../schedule/boxes.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { isFinalTestOver } from '../schedule/final-test.ts';
import { type History, believable } from '../schedule/history.ts';
import { MASTERED_BOX } from '../schedule/rules.ts';

type Unit = Course['units'][number];

export interface Listed {
  decision: Decision;
  unit: Unit;
  /** Its ladder is done, so its page has nothing left to give away. */
  isOpen: boolean;
  /** It has been right so often that it waits 16 days or more between reviews. */
  isSettled: boolean;
  /** How many episodes are left until it opens; undefined when it is open or no episode teaches it. */
  episodesLeft: number | undefined;
}

/** `met`: its facts may be read. `later`: only its title. `unnamed`: not even that. */
export type NoteState = 'met' | 'later' | 'unnamed';

export interface Standing {
  /** Every decision that may be named, in the order of the units. */
  listed: readonly Listed[];
  noteState: (note: Note) => NoteState;
}

export function standingOf(content: CourseContent, saved: History, today: LocalDay): Standing {
  const deck = deckOf(content);
  const history = believable(saved, today);
  const places = placesOf(deck, history);
  const done = episodesDone(history);
  const mayNameControls = isFinalTestOver(deck, saved, today);

  const taughtBy = new Map(deck.topics.map((topic) => [topic.id, topic.taughtBy]));
  const episodesLeft = (number: number) => {
    const last = taughtBy.get(number)?.at(-1);
    if (last === undefined) return undefined;
    const upTo = deck.episodes.findIndex(({ id }) => id === last);
    return deck.episodes.slice(0, upTo + 1).filter(({ id }) => !done.has(id)).length;
  };

  const listed = content.course.units.flatMap((unit) =>
    content.decisions
      .filter((decision) => decision.unit === unit.number)
      .filter(({ number }) => mayNameControls || !deck.controls.has(number))
      .map((decision): Listed => {
        const place = places.get(decision.number);
        const isOpen = place !== undefined;
        return {
          decision,
          unit,
          isOpen,
          isSettled: isOpen && place.box >= MASTERED_BOX,
          episodesLeft: isOpen ? undefined : episodesLeft(decision.number),
        };
      }),
  );
  const closing = new Set(deck.episodes.flatMap((one) => (one.closing ? [one.id] : [])));
  const noteState = ({ id, decisions }: Note): NoteState => {
    const shownBy = content.episodes.filter(({ notes }) => notes.includes(id));
    if (shownBy.some((episode) => done.has(episode.id))) return 'met';
    // Its title alone could name what the final test asks, also when it serves a taught decision.
    const isOfControls =
      shownBy.length > 0
        ? shownBy.every((episode) => closing.has(episode.id))
        : decisions.some((number) => deck.controls.has(number));
    if (isOfControls && !mayNameControls) return 'unnamed';
    return shownBy.length === 0 ? 'met' : 'later';
  };
  return { listed, noteState };
}

/** "It comes in unit 5, Services and messages, 14 episodes from now." */
export function whenItComes({ unit, episodesLeft }: Listed): string {
  const where = `It comes in unit ${unit.number}, ${unit.title}`;
  if (episodesLeft === undefined) return `${where}.`;
  return episodesLeft === 1
    ? `${where}, with your next episode.`
    : `${where}, ${episodesLeft} episodes from now.`;
}
