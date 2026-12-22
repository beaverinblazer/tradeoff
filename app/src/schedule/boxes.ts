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
import { INTERVAL_DAYS, LAST_BOX, earlyBy } from './rules.ts';

export interface Place {
  /** 0 (start again) to LAST_BOX. */
  box: number;
  due: LocalDay;
  /** The first day a review counts: a little early, so that it can stand beside a confusable one. */
  from: LocalDay;
  /** An AI session found it weak: it comes first from this day, until it is answered then. */
  weakFrom?: LocalDay;
  /** Its answers so far, in order. */
  answers: readonly Answer[];
}

const start = (day: LocalDay): Place => ({ box: 0, due: day, from: day, answers: [] });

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
  const box = result === 'right' ? Math.min(place.box + 1, LAST_BOX) : Math.max(place.box, 1);
  const interval = INTERVAL_DAYS[box] ?? 0;
  return {
    ...next,
    box,
    due: addDays(day, interval),
    from: addDays(day, interval - earlyBy(interval)),
  };
}

/** The day a topic opened for practice, and the instant: once its last episode was done. */
function opened(topic: Topic, done: ReadonlyMap<string, { at: string; day: LocalDay }>) {
  const episodes = topic.taughtBy.map((id) => done.get(id));
  return episodes.reduce((last, one) =>
    last && one ? (one.at > last.at ? one : last) : undefined,
  );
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
    // A later version of the course may add an episode to a topic already in practice.
    const open = opened(topic, done) ?? own[0];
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
