// What is left of today: worked out again after every answer, so it needs no memory of its own.
import { type Place, episodesDone, placesOf, start } from './boxes.ts';
import type { LocalDay } from './days.ts';
import type { Deck, PracticeCard, Topic } from './deck.ts';
import { finalTestLeft, isFinalTestOver } from './final-test.ts';
import {
  type Answer,
  type History,
  type Part,
  type TopicId,
  believable,
  inOrder,
  isTest,
  sessionsOnce,
} from './history.ts';
import { type Use, lastMet, pickCard } from './pick.ts';
import { type PutOff, mockReviewOf, monthlySession, nextSession } from './sessions.ts';
import {
  AFTER_COURSE_SECONDS,
  AGAIN_GAP,
  DAY_SECONDS,
  FIRST_DAY,
  HOLD_SECONDS,
  REVIEW_DAYS_IN_A_ROW,
  MASTERED_BOX,
  NEW_SECONDS,
  SLOW_A_DAY,
  TYPICAL,
  isSlow,
} from './rules.ts';

/** A card to show; with a result and a confidence it is the answer to record. */
export type PlannedCard = Pick<Answer, 'topic' | 'scenario' | 'card' | 'part'>;

/** One more episode that the learner asked for, once the day was done. It holds for that day only. */
export interface Asked {
  day: LocalDay;
  episode: string;
}

export interface Plan {
  reviews: PlannedCard[];
  messy: PlannedCard | undefined;
  /** The number of the AI session that is due. It takes the episode's place. */
  session: number | undefined;
  /**
   * The next episode, unless one or a session in its place was done today, or such a session is due.
   * One more comes only when it was asked for.
   */
  episode: string | undefined;
  /** The number of the mock review on offer beside the day: nothing else here counts it or waits for it. */
  mockReview: number | undefined;
  /** The number of the session of the month, after the course: on offer beside the day in the same way. */
  monthly: number | undefined;
  /** So many reviews wait that the day is theirs: no episode and no session. */
  isForReviews: boolean;
  /** Scenarios of the final test still to answer: it comes between the capstone and the closing unit. */
  finalTest: readonly string[];
  /** The first scenarios of what the episodes opened. */
  fresh: PlannedCard[];
  /** How many Defend cards may still follow an answer today; each takes its time from the reviews. */
  defends: number;
  /** About how long the cards and the episode or the session take, without the final test and Defend cards. */
  seconds: number;
  /** Once nothing is left: what may come on top, a session that waits before the episode after it. */
  more: { session: number } | { episode: string } | undefined;
}

/** A topic open for practice, with where it stands. */
interface Open {
  topic: Topic;
  place: Place;
}

/** Days and instants compare as text. */
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** How long cards take, planned or answered. */
export const secondsOf = ({ times }: Deck, cards: readonly Pick<Answer, 'scenario' | 'card'>[]) =>
  cards.reduce((sum, card) => sum + times.card(card), 0);

const planned = (topic: TopicId, { id, kind }: PracticeCard, part: Part): PlannedCard => ({
  topic,
  scenario: id,
  card: kind,
  part,
});

/** Cards in order while they fit the time; one that is too long leaves room for a shorter one. */
function within({ times }: Deck, seconds: number, cards: readonly PlannedCard[]): PlannedCard[] {
  let left = seconds;
  return cards.filter((card) => {
    const takes = times.card(card);
    if (takes > left) return false;
    left -= takes;
    return true;
  });
}

/** Not answered before today: its first day, however long ago its episode was. */
const isNew = ({ place }: Open, today: LocalDay) => place.answers.every(({ day }) => day >= today);

const answeredOn = ({ place }: Open, today: LocalDay) =>
  place.answers.filter(({ day, card }) => day === today && card !== 'defend');

/** A review of today's reviews: neither the messy case that stood in for one, nor a Defend. */
const isPlainReview = ({ part, card }: Answer) =>
  part === 'review' && card !== 'messy' && card !== 'defend';

/** Lost today: due again today, after an answer today. */
const isAgain = (open: Open, today: LocalDay) =>
  open.place.due === today && answeredOn(open, today).length > 0;

/**
 * Today's messy case, of a mastered decision: one never seen; or, as the review of a due decision,
 * the one seen longest ago of all its cards. It is a review whenever a review would count.
 */
function messyCase(open: readonly Open[], today: LocalDay): PlannedCard | undefined {
  const cases = open
    .filter((one) => one.place.box >= MASTERED_BOX && answeredOn(one, today).length === 0)
    .flatMap(({ topic, place }) => {
      const card = pickCard(topic, true, place.answers, today);
      if (!card) return [];
      const met = lastMet(card, place.answers);
      const seen = met >= 0;
      const due = place.due <= today;
      const other = pickCard(topic, false, place.answers, today);
      const isItsTurn = other === undefined || met < lastMet(other, place.answers);
      const part = place.from <= today ? 'review' : 'messy';
      const last = place.answers.at(-1)?.at ?? '';
      return seen && !(due && isItsTurn)
        ? []
        : [{ card: planned(topic.id, card, part), seen, due, last }];
    })
    .sort(
      (a, b) =>
        Number(a.seen) - Number(b.seen) || Number(b.due) - Number(a.due) || byText(a.last, b.last),
    );
  return cases[0]?.card;
}

/** Weak ones from an AI session first, then those lost today, then the longest due. */
function byNeed(today: LocalDay) {
  const rank = (one: Open) => {
    if (one.place.weakFrom !== undefined) return 0;
    return isAgain(one, today) ? 1 : 2;
  };
  return (a: Open, b: Open) => rank(a) - rank(b) || byText(a.place.due, b.place.due);
}

/**
 * For each decision of today with no confusable one beside it, one whose review may already come,
 * the nearest due. `today` is what is due and what was reviewed: so pairs stay as answers come in.
 */
function pairsFor(today: readonly Open[], ready: readonly Open[]): Open[] {
  const present = new Set(today.map(({ topic }) => topic.id));
  const pairs: Open[] = [];
  for (const { topic } of today) {
    if ([...topic.confusedWith].some((id) => present.has(id))) continue;
    const [pair] = ready
      .filter((one) => topic.confusedWith.has(one.topic.id))
      .sort((a, b) => byText(a.place.due, b.place.due));
    if (!pair) continue;
    present.add(pair.topic.id);
    pairs.push(pair);
  }
  return pairs;
}

/** Puts a decision next to one it is confused with, else keeps the order. */
function sideBySide(cards: readonly PlannedCard[], deck: Deck, last: TopicId | undefined) {
  const confused = new Map(deck.topics.map(({ id, confusedWith }) => [id, confusedWith]));
  const rest = [...cards];
  const row: PlannedCard[] = [];
  let before = last;
  while (rest.length > 0) {
    const others = before === undefined ? undefined : confused.get(before);
    const twin = rest.findIndex(({ topic }) => others?.has(topic));
    const [next] = rest.splice(Math.max(twin, 0), 1);
    if (!next) break;
    row.push(next);
    before = next.topic;
  }
  return row;
}

/** Puts what was lost today back in the row, AGAIN_GAP cards after its answer, or at the end. */
function withAgains(
  row: readonly PlannedCard[],
  agains: readonly PlannedCard[],
  answeredToday: readonly Answer[],
) {
  const cards = [...row];
  for (const again of agains) {
    const since =
      answeredToday.length - 1 - answeredToday.findLastIndex(({ topic }) => topic === again.topic);
    cards.splice(Math.max(AGAIN_GAP - since, 0), 0, again);
  }
  return cards;
}

/** The first scenarios of new topics, taking turns: every topic's first comes before any second. */
function firstScenarios(open: readonly Open[], today: LocalDay): PlannedCard[] {
  const turns: PlannedCard[][] = [];
  for (const one of open) {
    const { topic, place } = one;
    const had = answeredOn(one, today).length;
    const wanted = FIRST_DAY[typeof topic.id === 'number' ? 'decision' : 'note'] - had;
    const uses: Use[] = [...place.answers];
    for (let turn = 0; turn < Math.max(wanted, isAgain(one, today) ? 1 : 0); turn++) {
      const card = pickCard(topic, false, uses, today);
      if (!card) break;
      uses.push({ scenario: card.id, day: today });
      (turns[had + turn] ??= []).push(planned(topic.id, card, 'new'));
    }
  }
  return turns.flat();
}

/** The topics that an episode opens for practice once it is done. */
const openedBy = (
  deck: Deck,
  done: ReadonlyMap<string, unknown>,
  episode: string,
  today: LocalDay,
) =>
  deck.topics
    .filter(({ id, taughtBy }) => {
      if (!taughtBy.includes(episode)) return false;
      const isDone = (one: string) => done.has(one) || one === episode;
      return typeof id === 'string' || taughtBy.every(isDone);
    })
    .map((topic): Open => ({ topic, place: start(today) }));

/**
 * Whether the day is for reviews only: those that waited as it began fill it. By the log from before
 * today, so that it stays so while they are answered. Not for ever: after some such days in a row the
 * course goes on, also for a learner who gets many wrong.
 */
function isForReviews(deck: Deck, { answers, episodes, sessions }: History, today: LocalDay) {
  const isBefore = ({ day }: { day: LocalDay }) => day < today;
  const before = {
    answers: answers.filter(isBefore),
    episodes: episodes.filter(isBefore),
    sessions: sessions.filter(isBefore),
  };
  const lastNew = [...before.episodes, ...before.sessions].reduce(
    (last, { day }) => (day > last ? day : last),
    '',
  );
  const since = new Set(before.answers.flatMap(({ day }) => (day > lastNew ? [day] : [])));
  if (since.size >= REVIEW_DAYS_IN_A_ROW) return false;
  const places = placesOf(deck, before);
  const waiting = deck.topics.flatMap((topic) => {
    const place = places.get(topic.id);
    if (!place || place.answers.length === 0 || place.due > today) return [];
    const card = pickCard(topic, false, place.answers, today);
    return card ? [planned(topic.id, card, 'review')] : [];
  });
  return secondsOf(deck, waiting) > HOLD_SECONDS;
}

const onTop = (session: number | undefined, episode: string | undefined): Plan['more'] => {
  if (session !== undefined) return { session };
  return episode === undefined ? undefined : { episode };
};

/**
 * `putOff`: the AI sessions the learner has put off, which let the next episode come first.
 * `asked`: the episode asked for on top of a day that was done.
 */
export function planDay(
  deck: Deck,
  saved: History,
  today: LocalDay,
  putOff: PutOff = {},
  asked?: Asked,
): Plan {
  const history = believable(saved, today);
  const places = placesOf(deck, history);
  const open = deck.topics.flatMap((topic): Open[] => {
    const place = places.get(topic.id);
    return place ? [{ topic, place }] : [];
  });
  const answeredToday = inOrder(history.answers).filter(
    (answer) => answer.day === today && !isTest(answer),
  );

  const done = episodesDone(history);
  const isOver = deck.episodes.every(({ id }) => (done.get(id)?.day ?? today) < today);

  const next = deck.episodes.find(({ id }) => !done.has(id));
  const isTestDue = next?.closing && !isFinalTestOver(deck, saved, today);
  const untested = isTestDue ? finalTestLeft(deck, saved) : [];
  // A session that waits comes before the final test, and before the closing unit; a mock review,
  // which is only offered, holds up neither.
  const waiting = nextSession(deck, history, today, putOff);
  const finalTest = waiting ? [] : untested;
  const extra = new Set(deck.sessions.flatMap((one) => (one.isExtra ? [one.number] : [])));
  const sessionToday = sessionsOnce(history.sessions).find(
    ({ day, session }) => day === today && !extra.has(session),
  );
  const hadSession = sessionToday !== undefined;
  const episodeToday = deck.episodes.find(({ id }) => done.get(id)?.day === today)?.id;
  const hadEpisode = episodeToday !== undefined;
  const isHeld = !isOver && !hadEpisode && !hadSession && isForReviews(deck, history, today);
  const session = hadEpisode || hadSession || isHeld ? undefined : waiting;
  // One AI session a day is enough.
  const mockReview = session || hadSession ? undefined : mockReviewOf(deck, history, today, putOff);
  const monthly = monthlySession(deck, history, today, putOff);
  const isTaken = hadEpisode || hadSession || isHeld || session !== undefined;
  const following = untested.length > 0 ? undefined : next?.id;
  const isAsked = !waiting && asked?.day === today && asked.episode === following;
  const episode = isTaken && !isAsked ? undefined : following;

  // Each episode of the day has this time for what it opened, and for what waits from before.
  const lastEpisode = [...done.values()]
    .filter(({ day }) => day === today)
    .reduce((last, { at }) => (at > last ? at : last), '');
  const isFirst = ({ part, card }: Answer) => part === 'new' && card !== 'defend';
  const firstCards = (topics: readonly Open[]) =>
    within(
      deck,
      NEW_SECONDS -
        secondsOf(
          deck,
          answeredToday.filter((one) => isFirst(one) && one.at >= lastEpisode),
        ),
      firstScenarios(topics, today),
    );
  const unmet = open.filter((one) => isNew(one, today));
  const fresh = firstCards(unmet);
  const opens =
    episode === undefined ? fresh : firstCards([...unmet, ...openedBy(deck, done, episode, today)]);

  // What the day holds besides reviews and a messy case; on top of a day that is done, no matter.
  const sessionSeconds = deck.sessions.find(
    ({ number }) => number === (sessionToday?.session ?? session?.number),
  )?.seconds;
  const mainEpisode = episodeToday ?? episode;
  const others =
    (sessionSeconds ?? (mainEpisode === undefined ? 0 : deck.times.episode(mainEpisode))) +
    secondsOf(deck, [...answeredToday.filter(isFirst), ...opens]);

  const slow = answeredToday.filter(({ card }) => isSlow(card)).length;
  const hadMessy = answeredToday.some(({ card }) => card === 'messy');
  const wanted = hadMessy || slow >= SLOW_A_DAY ? undefined : messyCase(open, today);
  const messy = wanted && deck.times.card(wanted) <= DAY_SECONDS - others ? wanted : undefined;

  const old = open.filter((one) => !isNew(one, today) && one.topic.id !== messy?.topic);
  const due = old.filter(({ place }) => place.due <= today).sort(byNeed(today));
  const reviewed = new Set(
    answeredToday.flatMap((answer) => (isPlainReview(answer) ? [answer.topic] : [])),
  );
  const pairs = pairsFor(
    old.filter((one) => one.place.due <= today || reviewed.has(one.topic.id)),
    old.filter(({ place }) => place.due > today && place.from <= today),
  );
  // Every Defend is paid for by the reviews, whatever it followed: so the day keeps its length.
  const reviewSeconds =
    Math.min(DAY_SECONDS - others, isOver ? AFTER_COURSE_SECONDS : DAY_SECONDS) -
    secondsOf(deck, [
      ...(messy ? [messy] : []),
      ...answeredToday.filter(
        (one) => ['messy', 'defend'].includes(one.card) || isPlainReview(one),
      ),
    ]);
  const chosen = within(
    deck,
    reviewSeconds,
    [...due, ...pairs].flatMap(({ topic, place }) => {
      const card = pickCard(topic, false, place.answers, today);
      return card ? [planned(topic.id, card, 'review')] : [];
    }),
  );
  const lost = new Set(due.filter((one) => isAgain(one, today)).map(({ topic }) => topic.id));
  const reviews = withAgains(
    sideBySide(
      chosen.filter(({ topic }) => !lost.has(topic)),
      deck,
      answeredToday.at(-1)?.topic,
    ),
    chosen.filter(({ topic }) => lost.has(topic)),
    answeredToday,
  );

  const isLeft =
    [...reviews, ...fresh].length > 0 || [messy, session, episode].some((one) => one !== undefined);

  return {
    reviews,
    messy,
    session: session?.number,
    mockReview: mockReview?.number,
    monthly: monthly?.number,
    episode,
    isForReviews: isHeld,
    finalTest,
    fresh,
    defends: Math.max(
      Math.min(SLOW_A_DAY - slow - (messy ? 1 : 0), Math.floor(reviewSeconds / TYPICAL.defend)),
      0,
    ),
    seconds:
      secondsOf(deck, [...reviews, ...(messy ? [messy] : []), ...fresh]) +
      (session?.seconds ?? 0) +
      (episode === undefined ? 0 : deck.times.episode(episode)),
    more: isLeft ? undefined : onTop(waiting?.number, following),
  };
}
