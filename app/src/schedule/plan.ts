// What is left of today: worked out again after every answer, so it needs no memory of its own.
import { type Place, episodesDone, placesOf } from './boxes.ts';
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
  type AnswerKind,
  EPISODE_SECONDS,
  FIRST_DAY,
  MASTERED_BOX,
  NEW_SECONDS,
  REVIEW_SECONDS,
  SECONDS,
  SLOW_A_DAY,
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

const secondsOf = (cards: readonly { card: AnswerKind }[]) =>
  cards.reduce((sum, { card }) => sum + SECONDS[card], 0);

const planned = (topic: TopicId, { id, kind }: PracticeCard, part: Part): PlannedCard => ({
  topic,
  scenario: id,
  card: kind,
  part,
});

/** Cards in order while they fit the time; one that is too long leaves room for a shorter one. */
function within(seconds: number, cards: readonly PlannedCard[]): PlannedCard[] {
  let left = seconds;
  return cards.filter(({ card }) => {
    if (SECONDS[card] > left) return false;
    left -= SECONDS[card];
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

  const slow = answeredToday.filter(({ card }) => isSlow(card)).length;
  const hadMessy = answeredToday.some(({ card }) => card === 'messy');
  const messy = hadMessy || slow >= SLOW_A_DAY ? undefined : messyCase(open, today);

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
    (isOver ? AFTER_COURSE_SECONDS - (hadMessy || messy ? SECONDS.messy : 0) : REVIEW_SECONDS) -
    secondsOf(answeredToday.filter((one) => one.card === 'defend' || isPlainReview(one)));
  const chosen = within(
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

  // Each episode of the day has this time for what it opened.
  const lastEpisode = [...done.values()]
    .filter(({ day }) => day === today)
    .reduce((last, { at }) => (at > last ? at : last), '');
  const fresh = within(
    NEW_SECONDS -
      secondsOf(
        answeredToday.filter(
          ({ part, card, at }) => part === 'new' && card !== 'defend' && at >= lastEpisode,
        ),
      ),
    firstScenarios(
      open.filter((one) => isNew(one, today)),
      today,
    ),
  );

  const next = deck.episodes.find(({ id }) => !done.has(id));
  const isTestDue = next?.closing && !isFinalTestOver(deck, saved, today);
  const untested = isTestDue ? finalTestLeft(deck, saved) : [];
  // A session that waits comes before the final test, and before the closing unit; a mock review,
  // which is only offered, holds up neither.
  const waiting = nextSession(deck, history, today, putOff);
  const finalTest = waiting ? [] : untested;
  const extra = new Set(deck.sessions.flatMap((one) => (one.isExtra ? [one.number] : [])));
  const hadSession = sessionsOnce(history.sessions).some(
    ({ day, session }) => day === today && !extra.has(session),
  );
  const hadEpisode = [...done.values()].some(({ day }) => day === today);
  const session = hadEpisode || hadSession ? undefined : waiting;
  // One AI session a day is enough.
  const mockReview = session || hadSession ? undefined : mockReviewOf(deck, history, today, putOff);
  const monthly = monthlySession(deck, history, today, putOff);
  const isTaken = hadEpisode || hadSession || session !== undefined;
  const following = untested.length > 0 ? undefined : next?.id;
  const isAsked = !waiting && asked?.day === today && asked.episode === following;
  const episode = isTaken && !isAsked ? undefined : following;
  const isLeft =
    [...reviews, ...fresh].length > 0 || [messy, session, episode].some((one) => one !== undefined);

  return {
    reviews,
    messy,
    session: session?.number,
    mockReview: mockReview?.number,
    monthly: monthly?.number,
    episode,
    finalTest,
    fresh,
    defends: Math.max(
      Math.min(SLOW_A_DAY - slow - (messy ? 1 : 0), Math.floor(reviewSeconds / SECONDS.defend)),
      0,
    ),
    seconds:
      secondsOf([...reviews, ...(messy ? [messy] : []), ...fresh]) +
      (session?.seconds ?? 0) +
      (episode === undefined ? 0 : EPISODE_SECONDS),
    more: isLeft ? undefined : onTop(waiting?.number, following),
  };
}
