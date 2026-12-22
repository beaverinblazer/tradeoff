// @vitest-environment node
// New episodes, cards and sessions come online while somebody is in the middle of the course.
import { describe, expect, it } from 'vitest';
import { placesOf } from './boxes.ts';
import { addDays } from './days.ts';
import type { Content, Deck } from './deck.ts';
import {
  Learner,
  SECONDS,
  decision,
  deckWith,
  episode,
  forks,
  session,
  topicsOf,
  EPISODE_SECONDS,
} from './fixture.ts';
import { firstTestOf } from './first-test.ts';
import type { TopicId } from './history.ts';
import { DAY_SECONDS, NEW_SECONDS, PUT_OFF_DAYS, SESSION_SECONDS } from './rules.ts';
import { waitingSessions } from './sessions.ts';

const DAY = '2026-12-22';
const day = (n: number) => addDays(DAY, n);

/** The same learner, with the same log, once the course has become another one. */
function grown(learner: Learner, deck: Deck): Learner {
  const after = new Learner(deck, learner.day);
  after.history = learner.history;
  after.putOff = learner.putOff;
  after.asked = learner.asked;
  return after;
}

const placeOf = ({ deck, history }: Learner, topic: TopicId) => {
  const place = placesOf(deck, history).get(topic);
  return place && { box: place.box, due: place.due, weakFrom: place.weakFrom };
};

/** A course with some decisions, each with nine forks. */
const courseOf = (numbers: number[], content: Partial<Content>) =>
  deckWith({
    decisions: numbers.map((number) => decision(number)),
    scenarios: numbers.flatMap((number) => forks(number, 9)),
    ...content,
  });

describe('a decision or note in practice', () => {
  const old = courseOf([1], { episodes: [episode('b', 5, 1)] });
  /** Another episode about decision 1, at a place of its own. */
  const withMore = (place: number) =>
    courseOf([1], { episodes: [episode('b', 5, 1), episode('more', place, 1)] });

  it('stands where it stood when the course gains an episode about it, before and after that is done', () => {
    for (const place of [2, 8]) {
      const one = new Learner(old, DAY).does('b').answersAll();
      one.on(day(1)).answersAll().on(day(5)).answersAll().on(day(6));
      const before = placeOf(one, 1);
      expect(before?.box).toBe(3);
      const after = grown(one, withMore(place));
      expect(placeOf(after, 1)).toEqual(before);
      expect(placeOf(after.does('more'), 1)).toEqual(before);
    }
  });

  it('is still weak when an episode about it was added and done after the session that found it so', () => {
    const one = new Learner(old, DAY).does('b').answersAll().on(day(1)).endsSession(1);
    const before = placeOf(one, 1);
    expect(before?.weakFrom).toBe(day(2));
    expect(placeOf(grown(one, withMore(2)).does('more'), 1)).toEqual(before);
  });

  it('waits, before its first card, for all its episodes, wherever the course grew', () => {
    for (const place of [2, 8]) {
      const one = grown(new Learner(old, DAY).does('b'), withMore(place)).on(day(1));
      expect(placeOf(one, 1)).toBeUndefined();
      expect(topicsOf(one.plan.fresh)).toEqual([]);
      expect(placeOf(one.does('more'), 1)?.due).toBe(day(1));
    }
  });

  it('that is a note stays open when an earlier episode shows it too', () => {
    const facts = (episodes: Content['episodes']) =>
      deckWith({ notes: [{ id: 'facts', decisions: [] }], scenarios: forks('facts', 4), episodes });
    const one = new Learner(facts([episode('b', 5, 'facts')]), DAY).does('b');
    const after = grown(one, facts([episode('a', 2, 'facts'), episode('b', 5, 'facts')]));
    expect(placeOf(after, 'facts')).toEqual(placeOf(one, 'facts'));
    after.answersAll().on(day(1));
    const before = placeOf(after, 'facts');
    expect(placeOf(after.does('a'), 'facts')).toEqual(before);
  });

  it('that is a note counts from the first episode that showed it, not from one done since', () => {
    const facts = deckWith({
      notes: [{ id: 'facts', decisions: [] }],
      scenarios: forks('facts', 4),
      episodes: [episode('a', 2, 'facts'), episode('b', 5, 'facts')],
    });
    const one = new Learner(facts, DAY).does('a').on(day(3)).does('b');
    expect(placeOf(one, 'facts')?.due).toBe(DAY);
  });

  it('that is a note keeps its place in the course by the first episode that shows it', () => {
    const { topics } = courseOf([1], {
      notes: [{ id: 'facts', decisions: [] }],
      scenarios: [...forks(1, 2), ...forks('facts', 2)],
      episodes: [episode('a', 1, 'facts'), episode('b', 2, 1), episode('c', 3, 'facts')],
    });
    expect(topics.map(({ id }) => id)).toEqual(['facts', 1]);
  });

  it('gets the new cards before any it has seen', () => {
    const cards = (count: number) =>
      deckWith({
        decisions: [decision(1)],
        scenarios: forks(1, count),
        episodes: [episode('b', 1, 1)],
      });
    const one = new Learner(cards(3), DAY).does('b').answersAll().on(day(1));
    expect(one.plan.reviews.map(({ scenario }) => scenario)).toEqual(['1-1']);
    expect(grown(one, cards(5)).plan.reviews.map(({ scenario }) => scenario)).toEqual(['1-4']);
  });

  it('that had no card yet comes with its first ones, as many a day as a new one', () => {
    const numbers = Array.from({ length: 12 }, (_, i) => i + 1);
    const episodes = numbers.map((number) => episode(`teach-${number}`, number, number));
    const none = deckWith({ decisions: numbers.map((number) => decision(number)), episodes });
    const one = new Learner(none, DAY).does(...episodes.map(({ id }) => id)).on(day(30));
    const after = grown(one, courseOf(numbers, { episodes }));
    const seconds = after.plan.fresh.reduce((sum, { card }) => sum + SECONDS[card], 0);
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThanOrEqual(NEW_SECONDS);
  });
});

describe('the next episode', () => {
  const old = deckWith({ episodes: [episode('b', 5), episode('d', 5, undefined, 2)] });
  const larger = deckWith({
    episodes: ['a', 'b', 'c']
      .map((id, i) => episode(id, 4 + i))
      .concat([episode('d', 5, undefined, 2), episode('e', 6, undefined, 2)]),
  });

  it('is the first one not done, also in a unit that was finished', () => {
    const one = grown(new Learner(old, DAY).does('b').on(day(1)), larger);
    for (const [i, id] of ['a', 'c', 'd', 'e'].entries()) {
      one.on(day(1 + i));
      expect(one.plan.episode).toBe(id);
      one.does(id);
    }
  });

  it('comes to somebody who had done them all', () => {
    const one = new Learner(old, DAY).does('b', 'd').on(day(9));
    expect(one.plan.episode).toBeUndefined();
    expect(grown(one, larger).plan.episode).toBe('a');
  });

  it('asked for on top is replaced by the one that now comes first, on offer again', () => {
    const one = new Learner(old, DAY).does('b');
    one.asked = { day: DAY, episode: 'd' };
    expect(one.plan.episode).toBe('d');
    const { plan } = grown(one, larger);
    expect(plan).toMatchObject({ episode: undefined, more: { episode: 'a' } });
  });
});

describe('an AI session that joined the course late', () => {
  const names = Array.from({ length: 30 }, (_, i) => `e${i + 1}`);
  const episodes = names.map((id, i) => episode(id, i + 1));
  const old = deckWith({ episodes });
  /** After each of the first eight episodes a session, all of them behind the learner. */
  const late = Array.from({ length: 8 }, (_, i) => session(i + 1, `e${i + 1}`));
  const larger = deckWith({ episodes, sessions: late });
  const behind = () => grown(new Learner(old, DAY).does(...names.slice(0, 12)).on(day(1)), larger);

  it('takes an episode’s place once a week at most, however many there are', () => {
    const one = behind();
    const sessionDays: number[] = [];
    for (let n = 1; n <= 20; n++) {
      const { session: due, episode: next } = one.on(day(n)).plan;
      if (due !== undefined) {
        sessionDays.push(n);
        one.doesSession();
      } else if (next !== undefined) one.does(next);
      expect(due ?? next).toBeDefined();
    }
    expect(sessionDays).toEqual([1, 1 + PUT_OFF_DAYS, 1 + 2 * PUT_OFF_DAYS]);
  });

  it('put off, brings no other late one in its place', () => {
    const one = behind();
    expect(one.plan.session).toBe(1);
    expect(one.putsOff(1).plan).toMatchObject({ session: undefined, episode: 'e13' });
    expect(one.on(day(PUT_OFF_DAYS)).plan.session).toBeUndefined();
    expect(one.on(day(1 + PUT_OFF_DAYS)).plan.session).toBe(1);
  });

  it('stays in the list all the time', () => {
    const one = behind().doesSession();
    expect(waitingSessions(larger, one.history)).toHaveLength(7);
  });

  it('after a finished course, those put off before come one a week, not all before the first new episode', () => {
    const sixth = deckWith({ episodes: episodes.slice(0, 6), sessions: late.slice(0, 6) });
    const one = new Learner(sixth, DAY).does(...names.slice(0, 6)).on(day(1));
    for (let number = 1; number <= 6; number++) one.putsOff(number);
    const after = grown(one.on(day(61)), deckWith({ episodes, sessions: late.slice(0, 6) }));
    const sessionDays: number[] = [];
    for (let n = 61; n <= 80; n++) {
      const { session: due, episode: next } = after.on(day(n)).plan;
      if (due !== undefined) {
        sessionDays.push(n);
        after.putsOff(due);
      }
      if (next !== undefined) after.does(next);
      else after.does(...[after.plan.episode].flatMap((id) => id ?? []));
    }
    expect(after.history.episodes).toHaveLength(6 + 20);
    for (const [i, on] of sessionDays.entries()) {
      expect(on - (sessionDays[i - 1] ?? 0)).toBeGreaterThanOrEqual(PUT_OFF_DAYS);
    }
    expect(sessionDays.length).toBeGreaterThan(1);
  });

  it('gives way to one whose turn it is', () => {
    const deck = deckWith({ episodes, sessions: [...late, session(20, 'e13')] });
    const one = grown(behind().putsOff(1).does('e13'), deck).on(day(2));
    expect(one.plan.session).toBe(20);
    one.doesSession().on(day(3));
    expect(one.plan).toMatchObject({ session: undefined, episode: 'e14' });
  });

  it('is not what one put off in its time is: that comes back in a week, whatever was done since', () => {
    const deck = deckWith({ episodes, sessions: [session(1, 'e1'), session(2, 'e2')] });
    const one = new Learner(deck, DAY).does('e1').on(day(1)).putsOff(1).does('e2');
    one
      .on(day(4))
      .doesSession()
      .does('e3')
      .on(day(1 + PUT_OFF_DAYS));
    expect(one.plan.session).toBe(1);
  });

  it('does not hold up the final test for longer than itself', () => {
    const units = [
      { number: 1, title: 'FIXTURE: first', kind: 'normal' as const },
      { number: 2, title: 'FIXTURE: closing', kind: 'closing' as const },
    ];
    const deck = deckWith({
      course: { units, tests: { weekZero: [], final: ['kept'] } },
      episodes: [...episodes.slice(0, 12), episode('closing', 1, undefined, 2)],
      sessions: late,
    });
    const one = grown(behind(), deck);
    expect(one.plan).toMatchObject({ session: 1, finalTest: [] });
    expect(one.doesSession().plan.finalTest).toEqual(['kept']);
  });

  it('is in time when the last of its decisions has only now been taught', () => {
    const sessions = [session(2, 'first'), session(1, 'b', 'boss-fight', [1])];
    const first = episode('first', 1);
    const small = courseOf([1], { episodes: [first, episode('b', 5, 1)], sessions });
    const one = new Learner(small, DAY).does('first').on(day(1)).doesSession().does('b');
    const two = [first, episode('a', 2, 1), episode('b', 5, 1)];
    const after = grown(one, courseOf([1], { episodes: two, sessions }));
    expect(after.on(day(2)).does('a').on(day(3)).plan.session).toBe(1);
  });

  it('waits while a decision it is about is still ahead, and stays in the list', () => {
    const about = [session(1, 'b', 'boss-fight', [1])];
    const small = courseOf([1], { episodes: [episode('b', 5, 1)], sessions: about });
    const one = new Learner(small, DAY).does('b').answersAll().on(day(1));
    expect(one.plan.session).toBe(1);
    const two = [episode('a', 2, 1), episode('b', 5, 1)];
    const after = grown(one, courseOf([1], { episodes: two, sessions: about }));
    expect(after.plan).toMatchObject({ session: undefined, episode: 'a' });
    expect(waitingSessions(after.deck, after.history)).toHaveLength(1);
    expect(after.does('a').on(day(2)).plan.session).toBe(1);
  });
});

describe('a mock review in a course that grew', () => {
  const episodes = ['a', 'b', 'c'].map((id, i) => episode(id, i + 1));
  const mocks = [session(1, 'a', 'mock-review'), session(2, 'c', 'mock-review')];

  it('is one offer, however many came late', () => {
    const one = new Learner(deckWith({ episodes }), DAY).does('a', 'b', 'c').on(day(1));
    const after = grown(one, deckWith({ episodes, sessions: mocks }));
    expect(after.plan.mockReview).toBe(2);
    expect(after.doesMock().on(day(2)).plan.mockReview).toBeUndefined();
  });

  it('is the one the learner came to last, also when one further on is done', () => {
    const one = new Learner(
      deckWith({ episodes: episodes.slice(2), sessions: mocks.slice(1) }),
      DAY,
    );
    one.does('c').on(day(1)).doesMock();
    const after = grown(one, deckWith({ episodes, sessions: mocks }))
      .does('a')
      .on(day(2));
    expect(after.plan.mockReview).toBe(1);
  });
});

it('the first test does not ask what an episode has taught already, when questions are added', () => {
  const tests = (weekZero: string[]) => ({
    units: [{ number: 1, title: 'FIXTURE', kind: 'normal' as const }],
    tests: { weekZero, final: [] },
  });
  const deck = (weekZero: string[]) =>
    courseOf([1, 2], {
      course: tests(weekZero),
      episodes: [episode('one', 1, 1), episode('two', 2, 2)],
    });
  const one = new Learner(deck(['1-1']), DAY);
  one.answers({ topic: 1, scenario: '1-1', card: 'fork', part: 'week-zero-test' }).does('one');
  const after = deck(['1-1', '1-2', '2-1']);
  expect(firstTestOf(after, one.history, day(1))).toEqual({ answered: ['1-1'], left: ['2-1'] });
});

it('a whole course that grows three times on the way leaves no day without an end, and nothing out', () => {
  /** Unit by unit: decision n is taught by two episodes, and a session closes each unit. */
  const place = (n: number) => ({ unit: Math.ceil(n / 6), at: ((n - 1) % 6) + 1 });
  const all = Array.from({ length: 60 }, (_, i) => i + 1);
  const larger = (has: (n: number) => boolean) => {
    const numbers = all.filter((n) => n % 2 === 1 && (has(n) || has(n + 1)));
    const episodes = all
      .filter(has)
      .map((n) => episode(`e${n}`, place(n).at, n % 2 ? n : n - 1, place(n).unit));
    const sessions = all
      .filter((n) => has(n) && n % 6 === 0)
      .map((n) => session(n, `e${n}`, 'boss-fight', has(n - 1) ? [n - 1] : []));
    const units = Array.from({ length: 10 }, (_, i) => ({
      number: i + 1,
      title: 'FIXTURE',
      kind: 'normal' as const,
    }));
    return courseOf(numbers, {
      course: { units, tests: { weekZero: [], final: [] } },
      episodes,
      sessions,
    });
  };
  const steps = [
    larger((n) => [1, 2, 3, 15, 16, 48, 55, 56].includes(n)),
    larger((n) => n <= 24 || n >= 48),
    larger((n) => n <= 30 || n >= 48),
    larger(() => true),
  ];
  let one = new Learner(steps[0] ?? larger(() => true), DAY);
  let cards = 0;
  let days = 0;
  for (; days < 200; days++) {
    const deck = steps[days / 5];
    if (deck) {
      const before = placesOf(one.deck, one.history);
      one = grown(one, deck);
      const after = placesOf(deck, one.history);
      for (const [topic, was] of before) expect(after.get(topic), String(topic)).toEqual(was);
    }
    one.on(day(days));
    let seconds = 0;
    for (let i = 0; ; i++) {
      expect(i, `day ${days} ends`).toBeLessThan(60);
      const { reviews, messy, session: due, episode: next, fresh } = one.plan;
      const card = reviews[0] ?? messy ?? (due || next ? undefined : fresh[0]);
      if (card) {
        // Every sixth answer is wrong.
        one.answers(card, ++cards % 6 === 0 ? 'wrong' : 'right');
        seconds += SECONDS[card.card];
      } else if (due !== undefined) {
        one.doesSession();
        seconds += SESSION_SECONDS['boss-fight'];
      } else if (next !== undefined) {
        const firstLeft = one.deck.episodes.find(
          ({ id }) => !one.history.episodes.some((had) => had.episode === id),
        );
        expect(next).toBe(firstLeft?.id);
        one.does(next);
        seconds += EPISODE_SECONDS;
      } else break;
    }
    expect(seconds).toBeLessThanOrEqual(DAY_SECONDS);
    if (one.history.episodes.length === 60) break;
  }
  expect(one.history.episodes).toHaveLength(60);
  expect(new Set(one.history.sessions.map((had) => had.session)).size).toBeGreaterThanOrEqual(9);
  expect(placesOf(one.deck, one.history).size).toBe(30);
});
