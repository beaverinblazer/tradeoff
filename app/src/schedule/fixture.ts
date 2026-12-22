// FIXTURE: a small made-up course, and a learner who goes through it by day and by answer.
import type { CardKind, SessionKind } from '@tradeoff/content/schema';
import { type Content, type Deck, type Times, deckOf } from './deck.ts';
import {
  type Confidence,
  type History,
  type Result,
  type Scoring,
  type TopicId,
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from './history.ts';
import { type Asked, type PlannedCard, planDay } from './plan.ts';
import type { PutOff } from './sessions.ts';

/** A scenario of a decision, or of a note when the topic is an id. */
export function scenario(
  id: string,
  topic: TopicId,
  kind: CardKind = 'fork',
  domain = 'payments',
  otherDomain = 'logistics',
): Content['scenarios'][number] {
  if (typeof topic === 'string') return { id, card: 'note', note: topic, domain };
  if (kind === 'note') throw new Error('a note card belongs to a note');
  if (kind !== 'compare') return { id, card: kind, decision: topic, domain };
  const caseIn = (one: string) => ({ domain: one, text: 'FIXTURE' });
  return { id, card: kind, decision: topic, cases: [caseIn(domain), caseIn(otherDomain)] };
}

/** `count` forks of a topic, each from a domain of its own: 13-1, 13-2… */
export const forks = (topic: TopicId, count: number) =>
  Array.from({ length: count }, (_, i) =>
    scenario(`${topic}-${i + 1}`, topic, 'fork', `domain-${i + 1}`),
  );

export const decision = (number: number, unit = 1, confusedWith: number[] = []) => ({
  number,
  unit,
  confusedWith: confusedWith.map((other) => ({ decision: other, why: 'FIXTURE' })),
});

/** An episode that teaches a decision's ladder, a note, or nothing. */
export const episode = (id: string, place: number, teaches?: TopicId, unit = 1) => ({
  id,
  unit,
  place,
  notes: typeof teaches === 'string' ? [teaches] : [],
  ladder: typeof teaches === 'number' ? { decision: teaches, steps: [1] } : undefined,
});

/** An AI session after an episode, or a mock review, about some decisions; without an episode it opens the course. */
export const session = (
  number: number,
  after: string | undefined,
  kind: SessionKind = 'boss-fight',
  decisions: number[] = [],
) => ({ number, after, kind, decisions });

/** Round times, so that the rules are tested apart from what real cards take. */
export const SECONDS = {
  fork: 30,
  shift: 20,
  ask: 30,
  price: 15,
  compare: 30,
  note: 15,
  messy: 60,
  defend: 90,
} as const;
export const EPISODE_SECONDS = 6 * 60;
export const times: Times = {
  card: ({ card }) => SECONDS[card],
  episode: () => EPISODE_SECONDS,
};

/** A course of three units, the last one the closing unit. */
export const deckWith = ({ course, ...content }: Partial<Content>): Deck =>
  deckOf(
    {
      decisions: [],
      notes: [],
      scenarios: [],
      episodes: [],
      sessions: [],
      ...content,
      course: {
        units: [
          { number: 1, title: 'FIXTURE: first', kind: 'normal' },
          { number: 2, title: 'FIXTURE: capstone', kind: 'capstone' },
          { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
        ],
        tests: { weekZero: [], final: [] },
        ...course,
      },
    },
    times,
  );

/** An episode that is never done, so that the course is not over. */
export const later = episode('later', 99);

/** Decisions numbered from 1, each with its episode and some forks, and an episode still to come. */
export const manyDecisions = (count: number, scenarios = 9): Deck => {
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  return deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => forks(number, scenarios)),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
};

/** A learner on a day. Every answer takes a minute. */
export class Learner {
  history: History = emptyHistory();
  putOff: PutOff = {};
  asked: Asked | undefined;
  private clock = 0;

  constructor(
    readonly deck: Deck,
    public day: string,
  ) {}

  private now() {
    this.clock += 1;
    return new Date(new Date(`${this.day}T09:00`).getTime() + this.clock * 60_000);
  }

  on(day: string) {
    this.day = day;
    this.clock = 0;
    return this;
  }

  get plan() {
    return planDay(this.deck, this.history, this.day, this.putOff, this.asked);
  }

  does(...episodes: string[]) {
    for (const id of episodes) this.history = recordEpisode(this.history, id, this.now());
    return this;
  }

  /** Answers a card, which must be there. */
  answers(
    card: PlannedCard | undefined,
    result: Result = 'right',
    confidence: Confidence = 'medium',
  ) {
    if (!card) throw new Error('no card to answer');
    this.history = recordAnswer(this.history, { ...card, result, confidence }, this.now());
    return this;
  }

  /** Answers a review of a topic that today's plan may not hold. */
  meets(topic: TopicId, id: string, result: Result = 'right', card: PlannedCard['card'] = 'fork') {
    return this.answers({ topic, scenario: id, card, part: 'review' }, result);
  }

  /** Asks for one more episode, which must be on offer, and does it when it comes. */
  goesOn() {
    const { more } = this.plan;
    if (!more || !('episode' in more)) throw new Error('no episode is on offer');
    this.asked = { day: this.day, episode: more.episode };
    if (this.plan.episode !== more.episode) throw new Error('what was asked for does not come');
    return this.does(more.episode);
  }

  /** Answers what today still holds, all of it right, but no episode or session. */
  answersAll() {
    for (;;) {
      const { reviews, messy, fresh } = this.plan;
      const card = reviews[0] ?? messy ?? fresh[0];
      if (!card) return this;
      this.answers(card);
    }
  }

  /** Puts an AI session off, today. */
  putsOff(number: number) {
    this.putOff = { ...this.putOff, [number]: this.day };
    return this;
  }

  /** Does the AI session that is due. */
  doesSession(...weak: number[]) {
    const { session: due } = this.plan;
    if (due === undefined) throw new Error('no session is due');
    this.history = recordSession(this.history, due, weak, this.now());
    return this;
  }

  /** Does the mock review on offer. */
  doesMock() {
    const { mockReview } = this.plan;
    if (mockReview === undefined) throw new Error('no mock review is on offer');
    this.history = recordSession(this.history, mockReview, [], this.now());
    return this;
  }

  /** Does any AI session, with these scores, or as version 1 saved it, without them. */
  didSession(number: number, scores?: number[]) {
    const scoring: Scoring | undefined = scores && {
      scores,
      chat: 'claude',
      prompt: '1.1',
      source: 'self',
    };
    this.history = recordSession(this.history, number, [], this.now(), scoring);
    return this;
  }

  /** The same result code each time, with these weak decisions. */
  pastesCode(...weak: number[]) {
    const scoring: Scoring = { scores: [1, 2], chat: 'claude', prompt: '1.1', source: 'code' };
    this.history = recordSession(this.history, 1, weak, this.now(), scoring);
    return this;
  }

  endsSession(...weak: number[]) {
    this.history = recordSession(this.history, 1, weak, this.now());
    return this;
  }
}

/** A card that must be there. */
export function theCard(card: PlannedCard | undefined): PlannedCard {
  if (!card) throw new Error('no such card');
  return card;
}

export const topicsOf = (cards: readonly PlannedCard[]) => cards.map(({ topic }) => topic);
export const scenariosOf = (cards: readonly PlannedCard[]) => cards.map((card) => card.scenario);
