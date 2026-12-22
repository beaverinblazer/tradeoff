// When each topic is next due, worked out from the log.
import { addDays, type LocalDay } from './days.ts';
import type { Deck, Topic } from './deck.ts';
import {
  type Answer,
  type History,
  type TopicId,
  inOrder,
  isTest,
  sessionsOnce,
} from './history.ts';
import { INTERVAL_DAYS, NOTE_INTERVAL_DAYS, earlyBy } from './rules.ts';

export interface Place {
  /** 0 (start again) to the last of its steps. */
  box: number;
  due: LocalDay;
  /** The first day a review counts: a little early, so that it can stand beside a confusable one. */
  from: LocalDay;
  /** An AI session found it weak: it comes first from this day, until it is answered then. */
  weakFrom?: LocalDay;
  /** Its answers so far, in order. */
  answers: readonly Answer[];
}

export const start = (day: LocalDay): Place => ({ box: 0, due: day, from: day, answers: [] });

/** The place after an answer. A topic moves up only when its review counts; a wrong answer counts whenever it comes. */
function answered(place: Place, answer: Answer): Place {
  const { day, result } = answer;
  const { weakFrom, ...rest } = place;
  const next: Place = {
    ...rest,
    ...(weakFrom !== undefined && day < weakFrom && { weakFrom }),
    answers: [...place.answers, answer],
  };
  if (result === 'wrong') return { ...next, box: 0, due: day, from: day };
  if (day < place.from) return next;
  // Partial credit waits out the same interval again; from box 0 that is the first day's.
  const steps = typeof answer.topic === 'string' ? NOTE_INTERVAL_DAYS : INTERVAL_DAYS;
  const box =
    result === 'right' ? Math.min(place.box + 1, steps.length - 1) : Math.max(place.box, 1);
  const interval = steps[box] ?? 0;
  return {
    ...next,
    box,
    due: addDays(day, interval),
    from: addDays(day, interval - earlyBy(interval)),
  };
}

type Done = ReadonlyMap<string, { at: string; day: LocalDay }>;

/**
 * When a topic opened for practice, the day and the instant: a note with the first episode that shows
 * it, a decision with the last one that teaches it.
 */
function opened({ id, taughtBy }: Topic, done: Done) {
  const times = inOrder(taughtBy.flatMap((one) => done.get(one) ?? []));
  if (typeof id === 'string') return times[0];
  return times.length === taughtBy.length ? times.at(-1) : undefined;
}

/** Each episode's first time. */
export function episodesDone(history: History) {
  const done = new Map<string, { at: string; day: LocalDay }>();
  for (const { episode, at, day } of inOrder(history.episodes)) {
    if (!done.has(episode)) done.set(episode, { at, day });
  }
  return done;
}

function addTo<K, V>(lists: Map<K, V[]>, key: K, value: V) {
  const list = lists.get(key);
  if (list) list.push(value);
  else lists.set(key, [value]);
}

/** The place of every topic open for practice; the others are not in it. */
export function placesOf(deck: Deck, history: History): Map<TopicId, Place> {
  const done = episodesDone(history);
  const answers = new Map<TopicId, Answer[]>();
  for (const answer of history.answers.filter((one) => !isTest(one))) {
    addTo(answers, answer.topic, answer);
  }
  const weak = new Map<TopicId, { at: string; day: LocalDay }[]>();
  for (const { weak: found, at, day } of sessionsOnce(history.sessions)) {
    for (const topic of found) addTo(weak, topic, { at, day });
  }

  const places = new Map<TopicId, Place>();
  for (const topic of deck.topics) {
    const own = inOrder(answers.get(topic.id) ?? []);
    // A later version of the course may add an episode to a topic already in practice: that neither
    // closes it, nor, once it is done, starts it again.
    const [open] = inOrder([opened(topic, done), own[0]].flatMap((one) => one ?? []));
    if (!open) continue;
    const events = inOrder<Answer | { at: string; day: LocalDay }>([
      ...own,
      ...(weak.get(topic.id) ?? []).filter(({ at }) => at > open.at),
    ]);
    places.set(
      topic.id,
      events.reduce<Place>((place, event) => {
        if ('result' in event) return answered(place, event);
        const tomorrow = addDays(event.day, 1);
        return { ...place, box: 0, due: tomorrow, from: tomorrow, weakFrom: tomorrow };
      }, start(open.day)),
    );
  }
  return places;
}
