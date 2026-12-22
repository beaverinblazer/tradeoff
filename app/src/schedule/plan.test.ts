// @vitest-environment node
import { expect, it } from 'vitest';
import { addDays } from './days.ts';
import {
  EPISODE_SECONDS,
  Learner,
  SECONDS,
  decision,
  deckWith,
  episode,
  forks,
  later,
  manyDecisions,
  scenario,
  scenariosOf,
  session,
  theCard,
  times,
  topicsOf,
} from './fixture.ts';
import type { PlannedCard } from './plan.ts';
import { DAY_SECONDS, INTERVAL_DAYS, MASTERED_BOX, NEW_SECONDS } from './rules.ts';

const START = '2026-12-22';
const NEXT = '2026-12-23';

const secondsOf = (cards: readonly PlannedCard[]) =>
  cards.reduce((sum, { card }) => sum + SECONDS[card], 0);

/** Decisions 1 to `count`, each answered right on START, so that all are due on NEXT. */
function allDue(count: number, deck = manyDecisions(count)) {
  const one = new Learner(deck, START);
  for (let topic = 1; topic <= count; topic++)
    one.does(`teach-${topic}`).meets(topic, `${topic}-1`);
  return one.on(NEXT);
}

/** Answers a decision right on each day it is due, until it has reached a box. */
function climb(one: Learner, topic: number, box: number) {
  for (const days of INTERVAL_DAYS.slice(1, box + 1)) {
    one.meets(topic, `old-${topic}-${days}`);
    one.on(addDays(one.day, days));
  }
  return one;
}

// Reviews

it('a due topic is reviewed with a scenario it has not had', () => {
  expect(allDue(1).plan.reviews).toEqual([
    { topic: 1, scenario: '1-2', card: 'fork', part: 'review' },
  ]);
});

it('a topic that is not due is not reviewed', () => {
  expect(allDue(1).meets(1, '1-2').on('2026-12-25').plan.reviews).toEqual([]);
});

it('reviews are budgeted by the seconds of their cards, not by their number', () => {
  expect(allDue(50).plan.reviews).toHaveLength(40);

  const numbers = Array.from({ length: 90 }, (_, i) => i + 1);
  const quick = deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.map((number) => scenario(`${number}-price`, number, 'price')),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
  expect(allDue(90, quick).plan.reviews).toHaveLength(80);
});

it('what was reviewed today counts against the budget', () => {
  const one = allDue(50);
  for (const card of one.plan.reviews.slice(0, 5)) one.answers(card);
  expect(one.plan.reviews).toHaveLength(35);
});

it('missed days do not make the day longer, and the longest due come first', () => {
  const one = allDue(50);
  one.on(NEXT).meets(1, '1-2');
  one.on('2027-03-01');
  // The day before had reviews only, so the episode comes again.
  expect(one.plan.episode).toBe('later');
  expect(one.plan.seconds).toBe(DAY_SECONDS);
  expect(topicsOf(one.plan.reviews)).not.toContain(1);
});

it('a wrong answer comes back the same day after 3 other cards, with another scenario', () => {
  const one = allDue(6);
  const [head, ...others] = one.plan.reviews;
  const first = theCard(head);
  one.answers(first, 'wrong');
  expect(topicsOf(one.plan.reviews)).toEqual([
    ...topicsOf(others.slice(0, 3)),
    first.topic,
    ...topicsOf(others.slice(3)),
  ]);
  one.answers(others[0]);
  expect(topicsOf(one.plan.reviews).indexOf(first.topic)).toBe(2);
  expect(scenariosOf(one.plan.reviews)).not.toContain(first.scenario);
});

it('a wrong answer comes back last when fewer than 3 cards are left', () => {
  const one = allDue(2);
  one.answers(one.plan.reviews[0], 'wrong');
  expect(topicsOf(one.plan.reviews)).toEqual([2, 1]);
});

it('a wrong answer comes back the same day even when more is due than fits', () => {
  const one = allDue(40).on('2026-12-30');
  const first = theCard(one.plan.reviews[0]);
  one.answers(first, 'wrong');
  expect(topicsOf(one.plan.reviews)).toContain(first.topic);
});

it('a topic with no scenario left for today waits for tomorrow', () => {
  const one = allDue(1, manyDecisions(1, 1));
  one.answers(one.plan.reviews[0], 'wrong');
  expect(one.plan.reviews).toEqual([]);
  expect(scenariosOf(one.on('2026-12-24').plan.reviews)).toEqual(['1-1']);
});

it('confusable decisions stand next to each other, whichever names the other', () => {
  const numbers = [1, 2, 3, 4, 5];
  const deck = deckWith({
    decisions: numbers.map((number) => decision(number, 1, { 4: [1], 2: [5] }[number])),
    scenarios: numbers.flatMap((number) => forks(number, 5)),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
  const one = allDue(5, deck);
  expect(topicsOf(one.plan.reviews)).toEqual([1, 4, 2, 5, 3]);
  one.answers(one.plan.reviews[0]);
  expect(topicsOf(one.plan.reviews)).toEqual([4, 2, 5, 3]);
});

/** Decision 1 is due on the day; 2 and 3, both confused with it, could come from that day on. */
function almostDue(others = 0, day = '2027-01-09') {
  const numbers = Array.from({ length: 3 + others }, (_, i) => i + 1);
  const deck = deckWith({
    decisions: numbers.map((number) => decision(number, 1, number === 1 ? [2, 3] : [])),
    scenarios: numbers.flatMap((number) => forks(number, 9)),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
  const one = new Learner(deck, START);
  // 2 and 3 reach the 16-day interval, 3 a day before 2, so both may come 3 days early.
  for (const [topic, day] of [
    [3, START],
    [2, NEXT],
  ] as const) {
    climb(one.on(day).does(`teach-${topic}`), topic, 2).meets(topic, `${topic}-1`);
  }
  one.on(day).does('teach-1').meets(1, '1-1');
  for (const number of numbers.slice(3)) one.does(`teach-${number}`).meets(number, `${number}-1`);
  return one.on(addDays(day, 1));
}

it('a decision due alone brings forward the confusable one that is due soonest', () => {
  const one = almostDue();
  expect(topicsOf(one.plan.reviews)).toEqual([1, 3]);
  one.answers(one.plan.reviews[0]);
  expect(topicsOf(one.plan.reviews)).toEqual([3]);
  one.answers(one.plan.reviews[0]);
  expect(one.plan.reviews).toEqual([]);
});

it('nothing is brought forward for a decision that has a confusable one beside it', () => {
  const one = almostDue().meets(2, '2-2', 'wrong');
  expect(topicsOf(one.plan.reviews)).toEqual([1, 2]);
});

it('one decision is brought forward once, though two due ones are confused with it', () => {
  const deck = deckWith({
    decisions: [decision(1, 1, [3]), decision(2, 1, [3]), decision(3)],
    scenarios: [1, 2, 3].flatMap((number) => forks(number, 9)),
    episodes: [1, 2, 3].map((number) => episode(`teach-${number}`, number, number)),
  });
  const one = climb(new Learner(deck, START).does('teach-3'), 3, 2).meets(3, '3-1');
  one.on('2027-01-09').does('teach-1', 'teach-2').meets(1, '1-1').meets(2, '2-1');
  expect(topicsOf(one.on('2027-01-10').plan.reviews)).toEqual([1, 3, 2]);
});

it('nothing is brought forward earlier than a fifth of its interval', () => {
  expect(topicsOf(almostDue(0, '2027-01-07').plan.reviews)).toEqual([1]);
});

it('nothing is brought forward when what is due fills the time', () => {
  const reviews = topicsOf(almostDue(40).plan.reviews);
  expect(reviews).toHaveLength(40);
  expect(reviews).not.toContain(3);
});

it('a note with practice is reviewed like a decision', () => {
  const deck = deckWith({
    notes: [{ id: 'facts', decisions: [] }],
    scenarios: forks('facts', 3),
    episodes: [episode('shows', 1, 'facts'), later],
  });
  const one = new Learner(deck, START).does('shows');
  one.answers(one.plan.fresh[0]).on(NEXT);
  expect(one.plan.reviews).toEqual([
    { topic: 'facts', scenario: 'facts-2', card: 'note', part: 'review' },
  ]);
});

// AI sessions

it('a weak decision from an AI session is first the next day, even when more is due than fits', () => {
  const one = allDue(40).meets(40, '40-2').endsSession(40);
  expect(topicsOf(one.plan.reviews)).not.toContain(40);
  expect(topicsOf(one.on('2026-12-24').plan.reviews)[0]).toBe(40);
  one.answers(one.plan.reviews[0]).on('2026-12-25');
  expect(topicsOf(one.plan.reviews)[0]).not.toBe(40);
});

it('a weak decision answered wrong on the day of the session is still first the next day', () => {
  const one = allDue(40).endsSession(40).meets(40, '40-2', 'wrong').meets(40, '40-3');
  expect(topicsOf(one.on('2026-12-24').plan.reviews)[0]).toBe(40);
});

// Messy cases

/** Decisions with messy cases, taught on START. */
const messyDeck = (counts: Record<number, number>) => {
  const numbers = Object.keys(counts).map(Number);
  return deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => [
      ...forks(number, 9),
      ...Array.from({ length: counts[number] ?? 0 }, (_, i) =>
        scenario(`messy-${number}-${i + 1}`, number, 'messy'),
      ),
    ]),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
};

/** Decisions that all reached the 16-day interval on the same day, and are due today. */
const mastered = (counts: Record<number, number>) => {
  const one = new Learner(messyDeck(counts), START);
  const topics = Object.keys(counts).map(Number);
  for (const topic of topics) one.does(`teach-${topic}`);
  for (const wait of INTERVAL_DAYS.slice(1, MASTERED_BOX + 1)) {
    for (const topic of topics) one.meets(topic, `old-${topic}-${wait}`);
    one.on(addDays(one.day, wait));
  }
  return one;
};

it('a messy case comes only once its decision has reached the 16-day interval', () => {
  const learner = () => new Learner(messyDeck({ 1: 1 }), START).does('teach-1');
  expect(climb(learner(), 1, MASTERED_BOX - 1).plan.messy).toBeUndefined();
  expect(climb(learner(), 1, MASTERED_BOX).plan.messy).toEqual({
    topic: 1,
    scenario: 'messy-1-1',
    card: 'messy',
    part: 'review',
  });
});

it('a messy case that stands in for a review is one; before the review counts, it is not', () => {
  const one = mastered({ 1: 1, 2: 1 });
  expect(one.plan.messy?.part).toBe('review');
  one.meets(1, 'old').meets(2, 'old').on(addDays(one.day, 1));
  expect(one.plan.messy?.part).toBe('messy');
  // 9 days before the 45 are over, its review counts.
  expect(one.on(addDays(one.day, 34)).plan.messy?.part).toBe('messy');
  expect(one.on(addDays(one.day, 1)).plan.messy?.part).toBe('review');
});

it('a messy case never comes as a review or on the first day', () => {
  const one = new Learner(
    deckWith({
      decisions: [decision(1)],
      scenarios: [scenario('messy', 1, 'messy')],
      episodes: [episode('teach-1', 1, 1), later],
    }),
    START,
  ).does('teach-1');
  expect(one.plan.fresh).toEqual([]);
  one.meets(1, 'other').on(NEXT);
  expect(one.plan.reviews).toEqual([]);
});

it('one messy case a day', () => {
  const one = mastered({ 1: 2, 2: 2 });
  expect(one.answers(one.plan.messy).plan.messy).toBeUndefined();
  expect(one.on(addDays(one.day, 1)).plan.messy).toBeDefined();
});

it('a messy case is the review of its decision when that is due', () => {
  const one = climb(new Learner(messyDeck({ 1: 1 }), START).does('teach-1'), 1, MASTERED_BOX);
  expect(one.plan.reviews).toEqual([]);
  one.answers(one.plan.messy);
  expect(one.plan.reviews).toEqual([]);
  expect(one.on(addDays(one.day, 44)).plan.reviews).toEqual([]);
  expect(one.on(addDays(one.day, 1)).plan.reviews).toHaveLength(1);
});

it('a messy case already seen waits its turn among all the cards of its decision', () => {
  const deck = deckWith({
    decisions: [decision(1)],
    scenarios: [...forks(1, 2), scenario('messy', 1, 'messy')],
    episodes: [episode('teach-1', 1, 1), later],
  });
  const one = climb(new Learner(deck, START).does('teach-1').meets(1, '1-1'), 1, MASTERED_BOX);
  const next = () => [one.plan.messy, ...one.plan.reviews].flatMap((card) => (card ? [card] : []));
  const came: (string | undefined)[] = [];
  for (const wait of [45, 120, 120, 120, 120, 120]) {
    came.push(...scenariosOf(next()));
    one.answers(next()[0]).on(addDays(one.day, wait - 1));
    if (came.length > 1) expect(one.plan.messy).toBeUndefined();
    one.on(addDays(one.day, 1));
  }
  expect(came).toEqual(['messy', '1-2', '1-1', 'messy', '1-2', '1-1']);
});

it('a messy case never seen comes before one already seen', () => {
  const one = mastered({ 1: 1, 2: 1 });
  for (let i = 1; i <= 9; i++) one.meets(1, `1-${i}`);
  one.meets(1, 'messy-1-1', 'right', 'messy').meets(2, 'old');
  one.on(addDays(one.day, 45));
  expect(one.plan.messy?.topic).toBe(2);
});

it('a messy case never seen comes before the seen one of a due decision with no other card', () => {
  const deck = deckWith({
    decisions: [decision(1), decision(2)],
    scenarios: [scenario('seen', 1, 'messy'), scenario('unseen', 2, 'messy')],
    episodes: [episode('teach-1', 1, 1), episode('teach-2', 2, 2), later],
  });
  const one = climb(new Learner(deck, START).does('teach-1', 'teach-2'), 1, MASTERED_BOX);
  one.meets(1, 'seen', 'right', 'messy');
  climb(one.on(addDays(one.day, 1)), 2, MASTERED_BOX).meets(2, 'old');
  one.on(addDays(one.day, 45 - 21));
  expect(one.plan.messy?.scenario).toBe('unseen');
  expect(one.answers(one.plan.messy).on(addDays(one.day, 1)).plan.messy?.scenario).toBe('seen');
});

it('of messy cases never seen, that of a due decision comes first', () => {
  const one = mastered({ 1: 1, 2: 1 });
  // 1 is due again after 45 days; 2 starts again, and is due after 16 days, on day 21.
  one.meets(1, 'old').meets(2, 'lost', 'wrong');
  for (const wait of [1, 4, 16]) one.meets(2, `again-${wait}`).on(addDays(one.day, wait));
  expect(one.plan.messy?.topic).toBe(2);
});

it('of messy cases alike, that of the decision left alone longest comes first', () => {
  const one = mastered({ 1: 1, 2: 1 });
  one.meets(2, 'old').on(addDays(one.day, 1)).meets(1, 'old');
  expect(one.on(addDays(one.day, 1)).plan.messy?.topic).toBe(2);
});

it('a decision answered today gets no messy case that day', () => {
  const one = climb(new Learner(messyDeck({ 1: 1 }), START).does('teach-1'), 1, MASTERED_BOX);
  expect(one.meets(1, 'other').plan.messy).toBeUndefined();
});

// Slow cards

it('at most 3 slow cards a day: Defend cards may use what the messy case leaves', () => {
  const one = climb(new Learner(messyDeck({ 1: 1 }), START).does('teach-1'), 1, MASTERED_BOX);
  const messy = theCard(one.plan.messy);
  expect(one.plan.defends).toBe(2);
  one.answers(messy);
  expect(one.plan.defends).toBe(2);
  one.answers({ ...messy, card: 'defend' }).answers({ ...messy, card: 'defend' });
  expect(one.plan.defends).toBe(0);
});

it('no messy case after 3 slow cards', () => {
  const one = climb(
    new Learner(messyDeck({ 1: 1, 2: 0 }), START).does('teach-1', 'teach-2'),
    1,
    MASTERED_BOX,
  );
  for (const id of ['a', 'b', 'c']) one.meets(2, id, 'right', 'defend');
  expect(one.plan.messy).toBeUndefined();
  expect(one.plan.defends).toBe(0);
});

it('Defend cards never make the day longer: with the review time used up, there are none', () => {
  const one = allDue(50);
  expect(one.plan.defends).toBe(3);
  for (let i = 0; i < 34; i++) one.answers(one.plan.reviews[0]);
  expect(one.plan.defends).toBe(2);
  // 150 seconds are left: one Defend and a part of another.
  one.answers(one.plan.reviews[0]);
  expect(one.plan.defends).toBe(1);
  for (let i = 0; i < 5; i++) one.answers(one.plan.reviews[0]);
  expect(one.plan.reviews).toEqual([]);
  expect(one.plan.defends).toBe(0);
});

it('a Defend card after a messy case or a new decision also takes its time from the reviews', () => {
  for (const part of ['messy', 'new'] as const) {
    const one = allDue(50).answers({ topic: 1, scenario: '1-2', card: 'defend', part });
    expect(secondsOf(one.plan.reviews), part).toBe(DAY_SECONDS - 90);
  }
  const one = new Learner(manyDecisions(8), START);
  one.does(...Array.from({ length: 8 }, (_, i) => `teach-${i + 1}`));
  const first = theCard(one.plan.fresh[0]);
  one.answers(first).answers({ ...first, card: 'defend' });
  expect(secondsOf(one.plan.fresh)).toBe(NEW_SECONDS - 30);
});

it('a Defend card takes its time from the reviews', () => {
  const one = allDue(50);
  const first = theCard(one.plan.reviews[0]);
  one.answers(first);
  for (let i = 0; i < 3; i++) one.answers({ ...first, card: 'defend' });
  expect(secondsOf(one.plan.reviews)).toBe(DAY_SECONDS - 30 - 3 * 90);
});

// New topics

it('a new decision gets 3 fresh scenarios and a new note 1, taking turns', () => {
  const deck = deckWith({
    decisions: [decision(1), decision(2)],
    notes: [{ id: 'facts', decisions: [1] }],
    scenarios: [...forks(1, 5), ...forks(2, 5), ...forks('facts', 5)],
    episodes: [{ ...episode('teach-1', 1, 1), notes: ['facts'] }, episode('teach-2', 2, 2), later],
  });
  const one = new Learner(deck, START).does('teach-1', 'teach-2');
  expect(scenariosOf(one.plan.fresh)).toEqual([
    '1-1',
    'facts-1',
    '2-1',
    '1-2',
    '2-2',
    '1-3',
    '2-3',
  ]);
  one.answers(one.plan.fresh[0]);
  expect(scenariosOf(one.plan.fresh)).toEqual(['facts-1', '2-1', '1-2', '2-2', '1-3', '2-3']);
  expect(one.plan.fresh.every(({ part }) => part === 'new')).toBe(true);
});

it('new topics take 4 minutes at most, and the rest waits for the next day', () => {
  const one = new Learner(manyDecisions(10), START);
  one.does(...Array.from({ length: 10 }, (_, i) => `teach-${i + 1}`));
  expect(topicsOf(one.plan.fresh)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const card of one.plan.fresh) one.answers(card);
  expect(one.plan.fresh).toEqual([]);
  one.on(NEXT);
  expect(topicsOf(one.plan.fresh).slice(0, 2)).toEqual([9, 10]);
  expect(topicsOf(one.plan.reviews)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
});

it('the reviews get what the episode and the first-day cards leave of the day, before and after those', () => {
  const one = allDue(30, manyDecisions(31));
  const left = DAY_SECONDS - EPISODE_SECONDS - 3 * SECONDS.fork;
  expect(secondsOf(one.plan.reviews)).toBe(left);
  expect(secondsOf(one.does('teach-31').plan.reviews)).toBe(left);
  for (const card of one.plan.fresh) one.answers(card);
  expect(one.plan.fresh).toEqual([]);
  expect(secondsOf(one.plan.reviews)).toBe(left);
});

it('a Defend card is not one of the first scenarios', () => {
  const one = new Learner(manyDecisions(1), START).does('teach-1');
  const first = theCard(one.plan.fresh[0]);
  one.answers(first).answers({ ...first, card: 'defend' });
  expect(scenariosOf(one.plan.fresh)).toEqual(['1-2', '1-3']);
});

it('a new decision lost on its last scenario of the day gets one more', () => {
  const one = new Learner(manyDecisions(1), START).does('teach-1');
  for (const result of ['right', 'right', 'wrong'] as const) one.answers(one.plan.fresh[0], result);
  expect(scenariosOf(one.plan.fresh)).toEqual(['1-4']);
  expect(one.answers(one.plan.fresh[0]).plan.fresh).toEqual([]);
});

it('no scenario comes twice on the first day', () => {
  const one = new Learner(manyDecisions(1, 2), START).does('teach-1');
  expect(scenariosOf(one.plan.fresh)).toEqual(['1-1', '1-2']);
});

// Episodes and the end of the course

it('one episode a day, in course order', () => {
  const deck = deckWith({
    episodes: [episode('third', 1, undefined, 2), episode('second', 2), episode('first', 1)],
  });
  const one = new Learner(deck, START);
  expect(one.plan.episode).toBe('first');
  one.does('first');
  expect(one.plan.episode).toBeUndefined();
  one.on(NEXT);
  expect(one.plan.episode).toBe('second');
  expect(one.does('second').on('2026-12-24').plan.episode).toBe('third');
});

it('after the course the day is 10 minutes of reviews at most, the messy case included', () => {
  const numbers = Array.from({ length: 30 }, (_, i) => i + 1);
  const deck = deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => [
      ...forks(number, 3),
      scenario(`messy-${number}`, number, 'messy'),
    ]),
    episodes: numbers.map((number) => episode(`teach-${number}`, number, number)),
  });
  const one = allDue(30, deck);
  expect(secondsOf(one.plan.reviews)).toBe(600);

  one.on(START);
  climb(one, 1, MASTERED_BOX).on('2027-06-01');
  expect(one.plan.messy?.topic).toBe(1);
  expect(secondsOf(one.plan.reviews)).toBe(540);
  expect(one.plan.seconds).toBe(600);
  one.answers(one.plan.messy);
  expect(secondsOf(one.plan.reviews)).toBe(540);
});

it('the day of the last episode is still a full one', () => {
  const numbers = Array.from({ length: 30 }, (_, i) => i + 1);
  const deck = deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => forks(number, 3)),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
  });
  const one = allDue(30, deck).does('later');
  expect(secondsOf(one.plan.reviews)).toBe(DAY_SECONDS - EPISODE_SECONDS);
});

it('a full day is 20 minutes at most, however much waits', () => {
  const counts = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i + 1, 2]));
  const one = new Learner(messyDeck(counts), START);
  for (let topic = 1; topic <= 30; topic++) one.does(`teach-${topic}`).meets(topic, `${topic}-1`);
  climb(one.on('2027-01-10'), 1, 5).on('2027-06-01');
  for (let topic = 31; topic <= 40; topic++) one.does(`teach-${topic}`);
  one.on('2027-06-02');
  expect(one.plan.messy).toBeDefined();
  expect(one.plan.episode).toBe('later');
  expect(one.plan.seconds).toBe(DAY_SECONDS);
});

it('a day with an AI session has no messy case that would make it longer than 20 minutes', () => {
  const deck = (teach: number) =>
    deckWith({
      decisions: Array.from({ length: 1 + teach }, (_, i) => decision(i + 1)),
      scenarios: [
        ...forks(1, 9),
        scenario('messy', 1, 'messy'),
        ...Array.from({ length: teach }, (_, i) => forks(i + 2, 9)).flat(),
      ],
      episodes: [
        episode('teach-1', 1, 1),
        ...Array.from({ length: teach }, (_, i) => episode(`teach-${i + 2}`, i + 2, i + 2)),
        later,
      ],
      sessions: [session(1, 'teach-1')],
    });
  const on = (teach: number) => {
    const slowly = {
      ...times,
      card: (card: Parameters<typeof times.card>[0]) => 2 * times.card(card),
    };
    const one = climb(
      new Learner({ ...deck(teach), times: slowly }, START).does('teach-1'),
      1,
      MASTERED_BOX,
    );
    // Left over from the day before, and more than fits into its time.
    const { day } = one;
    one.on(addDays(day, -1));
    for (let i = 0; i < teach; i++) one.does(`teach-${i + 2}`);
    return one.on(day).plan;
  };
  expect(on(0)).toMatchObject({ session: 1, messy: { scenario: 'messy' } });
  const full = on(12);
  expect(full.session).toBe(1);
  expect(full.fresh).toHaveLength(4);
  expect(full.messy).toBeUndefined();
  expect(full.seconds).toBeLessThanOrEqual(DAY_SECONDS);
});

// Days for reviews only

it('when the reviews that wait would fill the day, it has no episode and no session, until they are done', () => {
  expect(allDue(30).plan).toMatchObject({ isForReviews: false, episode: 'later' });
  const one = allDue(31);
  expect(one.plan).toMatchObject({ isForReviews: true, episode: undefined, more: undefined });
  // It does not change its mind while fewer and fewer wait.
  for (let i = 0; i < 30; i++) one.answers(one.plan.reviews[0]);
  expect(one.plan).toMatchObject({ isForReviews: true, episode: undefined });
  one.answers(one.plan.reviews[0]);
  expect(one.plan).toMatchObject({ reviews: [], more: { episode: 'later' } });

  const numbers = Array.from({ length: 31 }, (_, i) => i + 1);
  const withSession = deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => forks(number, 9)),
    episodes: [...numbers.map((number) => episode(`teach-${number}`, number, number)), later],
    sessions: [session(1, 'teach-31')],
  });
  expect(allDue(31, withSession).plan).toMatchObject({ isForReviews: true, session: undefined });
});

it('a day for reviews is not followed by another, however many still wait', () => {
  const numbers = Array.from({ length: 150 }, (_, i) => i + 1);
  const deck = deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => forks(number, 9)),
    episodes: [
      ...numbers.map((number) => episode(`teach-${number}`, number, number)),
      ...[1, 2, 3, 4].map((number) => episode(`later-${number}`, 200 + number)),
    ],
  });
  const one = allDue(150, deck);
  const days: boolean[] = [];
  for (let i = 0; i < 6; i++) {
    one.on(addDays(NEXT, i));
    days.push(one.plan.isForReviews);
    while (one.plan.reviews[0]) one.answers(one.plan.reviews[0], 'wrong');
    if (one.plan.episode) one.does(one.plan.episode);
  }
  expect(days).toEqual([true, false, true, false, true, false]);
});

// One more episode, on top of a day that is done

it('one more episode is offered once nothing is left of the day', () => {
  const one = allDue(3, manyDecisions(6));
  const offered = () => one.plan.more;
  expect(offered()).toBeUndefined();
  while (one.plan.reviews.length > 0) {
    one.answers(one.plan.reviews[0]);
    expect(offered()).toBeUndefined();
  }
  one.does('teach-4');
  expect(offered()).toBeUndefined();
  expect(one.answersAll().plan.more).toEqual({ episode: 'teach-5' });
});

it('no more is offered while reviews are left after the episode', () => {
  const one = allDue(3, manyDecisions(5)).does('teach-4');
  while (one.plan.fresh.length > 0) one.answers(one.plan.fresh[0]);
  expect(one.plan.reviews).not.toEqual([]);
  expect(one.plan.more).toBeUndefined();
});

it('no more is offered while a messy case is left', () => {
  const one = climb(new Learner(messyDeck({ 1: 1, 2: 0 }), START).does('teach-1'), 1, MASTERED_BOX);
  one.does('teach-2');
  while (one.plan.fresh.length > 0) one.answers(one.plan.fresh[0]);
  expect(one.plan).toMatchObject({ reviews: [], more: undefined });
  expect(one.answers(one.plan.messy).plan.more).toEqual({ episode: 'later' });
});

it('one more episode comes only when asked for, as often as it is asked for', () => {
  const one = new Learner(manyDecisions(4), START).does('teach-1').answersAll();
  expect(one.plan.episode).toBeUndefined();
  for (const next of ['teach-2', 'teach-3', 'teach-4']) {
    expect(one.plan.more).toEqual({ episode: next });
    one.goesOn();
    expect(one.plan.episode).toBeUndefined();
    one.answersAll();
  }
});

it('one more episode was asked for on one day only: the next day is planned as usual', () => {
  const one = new Learner(manyDecisions(4), START).does('teach-1').answersAll();
  one.asked = { day: START, episode: 'teach-2' };
  expect(one.plan.episode).toBe('teach-2');
  one.on(NEXT).does('teach-2').answersAll();
  one.asked = { day: START, episode: 'teach-3' };
  expect(one.plan.episode).toBeUndefined();
});

it('after one more episode come the first scenarios of what it opened, in their usual time', () => {
  // The 6 cards of two decisions take 3 of the 4 minutes of the first episode.
  const one = new Learner(manyDecisions(3), START).does('teach-1', 'teach-2');
  expect(secondsOf(one.plan.fresh)).toBe(180);
  one.answersAll().goesOn();
  expect(topicsOf(one.plan.fresh)).toEqual([3, 3, 3]);

  // What is left over from before counts in the same 3 minutes.
  const full = new Learner(manyDecisions(9), START);
  full.does(...Array.from({ length: 8 }, (_, i) => `teach-${i + 1}`)).answersAll();
  expect(secondsOf(full.goesOn().plan.fresh)).toBe(NEW_SECONDS);
});

it('one more episode adds no reviews, also when more are due than fitted', () => {
  const one = allDue(40, manyDecisions(43)).does('teach-41').answersAll();
  one.goesOn();
  expect(one.plan.reviews).toEqual([]);
  expect(topicsOf(one.plan.fresh)).toEqual([42, 42, 42]);
});

it('a session that waits is offered before the episode after it', () => {
  const deck = deckWith({
    episodes: [episode('first', 1), episode('second', 2)],
    sessions: [session(1, 'first')],
  });
  const one = new Learner(deck, START).does('first');
  expect(one.plan).toMatchObject({ session: undefined, more: { session: 1 } });
  // Not even an episode that was asked for comes before it.
  one.asked = { day: START, episode: 'second' };
  expect(one.plan).toMatchObject({ episode: undefined, more: { session: 1 } });
  one.asked = undefined;
  const history = one.history;
  one.endsSession();
  expect(one.plan.more).toEqual({ episode: 'second' });
  one.goesOn();
  one.asked = undefined;
  one.history = history;
  expect(one.putsOff(1).plan.more).toEqual({ episode: 'second' });
  one.putOff = {};
  expect(one.on(NEXT).plan).toMatchObject({ session: 1, more: undefined });
});

it('nothing more is offered behind the final test, or after the last episode', () => {
  const one = new Learner(withControls(), START);
  one.does('teach-1', 'names-a-control').answersAll();
  expect(one.plan).toMatchObject({ finalTest: ['test-90', 'test-1'], more: undefined });
  one.answers(inTest('test-90', 90, 'final-test')).answers(inTest('test-1', 1, 'final-test'));
  expect(one.plan.more).toEqual({ episode: 'closing' });
  expect(one.goesOn().answersAll().plan.more).toBeUndefined();
});

it('an episode dated tomorrow, by a clock or a journey, gives new decisions no more time', () => {
  const one = new Learner(manyDecisions(9), NEXT).does('teach-9').on(START);
  one.does(...Array.from({ length: 8 }, (_, i) => `teach-${i + 1}`)).answersAll();
  expect(one.history.answers).toHaveLength(8);
});

// The controls and the tests

const withControls = (weekZero = ['test-90'], final = ['test-90', 'test-1']) =>
  deckWith({
    decisions: [decision(1), decision(90, 3)],
    notes: [{ id: 'control-facts', decisions: [90] }],
    scenarios: [
      ...forks(1, 3),
      ...forks(90, 3),
      ...forks('control-facts', 3),
      scenario('test-90', 90),
      scenario('test-1', 1),
    ],
    episodes: [
      // The content check refuses this one: it names a control before the closing unit.
      { ...episode('names-a-control', 2, 90), notes: ['control-facts'] },
      episode('teach-1', 1, 1),
      { ...episode('closing', 1, 90, 3), notes: ['control-facts'] },
    ],
    course: {
      units: [
        { number: 1, title: 'FIXTURE: first', kind: 'normal' },
        { number: 2, title: 'FIXTURE: capstone', kind: 'capstone' },
        { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
      ],
      tests: { weekZero, final },
    },
  });

const inTest = (id: string, topic: number, part: 'week-zero-test' | 'final-test') =>
  ({ topic, scenario: id, card: 'fork', part }) as const;

it('a control is never scheduled before the closing unit, whatever names it', () => {
  const one = new Learner(withControls(), START).answers(
    inTest('test-90', 90, 'week-zero-test'),
    'wrong',
  );
  one.endsSession(90).does('teach-1').on(NEXT).does('names-a-control').on('2026-12-24');
  one.answers(inTest('test-90', 90, 'final-test'), 'wrong');
  for (const day of ['2026-12-24', '2026-12-25', '2027-06-01']) {
    const { fresh, reviews, messy } = one.on(day).plan;
    expect(topicsOf([...fresh, ...reviews]).filter((topic) => topic !== 1)).toEqual([]);
    expect(messy).toBeUndefined();
  }
});

it('a note that also serves a taught decision is not a control', () => {
  const deck = deckWith({
    decisions: [decision(1), decision(90, 3)],
    notes: [{ id: 'facts', decisions: [1, 90] }],
    scenarios: forks('facts', 3),
    episodes: [episode('shows', 1, 'facts'), later],
  });
  expect(topicsOf(new Learner(deck, START).does('shows').plan.fresh)).toEqual(['facts']);
});

it('the closing unit waits for every earlier episode and for the final test', () => {
  const one = new Learner(withControls(), START);
  one.answers(inTest('test-90', 90, 'week-zero-test'));
  one.does('teach-1').on(NEXT);
  expect(one.plan).toMatchObject({ episode: 'names-a-control', finalTest: [] });
  one.does('names-a-control').on('2026-12-24');
  expect(one.plan).toMatchObject({ episode: undefined, finalTest: ['test-90', 'test-1'] });
  one.answers(inTest('test-90', 90, 'final-test'));
  expect(one.plan).toMatchObject({ episode: undefined, finalTest: ['test-1'] });
  one.answers(inTest('test-1', 1, 'final-test'));
  expect(one.plan).toMatchObject({ episode: 'closing', finalTest: [] });
  one.does('closing');
  expect(topicsOf(one.plan.fresh)).toContain(90);
  expect(topicsOf(one.plan.fresh)).toContain('control-facts');
});

it('the scenarios of the two tests are never practice', () => {
  const deck = withControls(['test-90'], ['test-1']);
  const cards = deck.topics.flatMap((topic) => topic.cards.map(({ id }) => id));
  expect(cards).toContain('1-1');
  expect(cards.filter((id) => id.startsWith('test-'))).toEqual([]);
});

it('test answers do not count against the day or move a topic', () => {
  const one = allDue(40);
  const before = one.plan;
  one.answers(inTest('some-test', 1, 'final-test'), 'wrong');
  one.answers({ ...inTest('messy-test', 1, 'final-test'), card: 'messy' });
  expect(one.plan).toEqual(before);
});

it('a scenario added to the final test after the closing unit began does not hold it up', () => {
  const deck = (final: string[]) =>
    deckWith({
      episodes: [
        episode('first', 1),
        episode('c-1', 1, undefined, 3),
        episode('c-2', 2, undefined, 3),
      ],
      course: {
        units: [
          { number: 1, title: 'FIXTURE: first', kind: 'normal' },
          { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
        ],
        tests: { weekZero: [], final },
      },
    });
  const one = new Learner(deck([]), START).does('first').on(NEXT).does('c-1');
  const after = new Learner(deck(['added']), '2026-12-24');
  after.history = one.history;
  expect(after.plan).toMatchObject({ episode: 'c-2', finalTest: [] });
});

it('a decision that no episode teaches is not practised', () => {
  const deck = deckWith({ decisions: [decision(1)], scenarios: forks(1, 3), episodes: [later] });
  expect(new Learner(deck, START).meets(1, '1-1').on(NEXT).plan.reviews).toEqual([]);
});

// Travel and wrong clocks

it('a learner who flies west into the day before is not given tomorrow early', () => {
  const one = allDue(1).answers({ topic: 1, scenario: '1-2', card: 'fork', part: 'review' });
  expect(one.on(START).plan.reviews).toEqual([]);
  expect(one.on('2026-12-27').plan.reviews).toHaveLength(1);
});

it('answers from a clock that was far ahead do not keep a topic away', () => {
  const one = allDue(1).on('2027-12-23').meets(1, '1-2').endsSession(1).does('later');
  one.on('2026-12-24');
  expect(scenariosOf(one.plan.reviews)).toEqual(['1-2']);
  expect(one.plan.episode).toBe('later');
  // Two days ahead is still a wrong clock; one day ahead counts, since a flight west does that.
  expect(scenariosOf(one.on('2027-12-21').plan.reviews)).toEqual(['1-2']);
  one.on('2027-12-22');
  expect(one.plan.reviews).toEqual([]);
  expect(one.plan.episode).toBeUndefined();
});

it('a final test answered on a clock that was far ahead is not asked for again', () => {
  const one = new Learner(withControls([], ['test-1']), '2027-12-23');
  one.answers(inTest('test-1', 1, 'final-test'));
  one.on(START).does('teach-1', 'names-a-control');
  expect(one.on(NEXT).plan).toMatchObject({ episode: 'closing', finalTest: [] });
});
