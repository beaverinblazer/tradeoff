// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { addDays } from './days.ts';
import type { Deck } from './deck.ts';
import { Learner, decision, deckWith, episode, forks, session, SECONDS } from './fixture.ts';
import { INTERVAL_DAYS, MONTH_DAYS, PUT_OFF_DAYS } from './rules.ts';

const DAY = '2026-12-22';
const day = (n: number) => addDays(DAY, n);
const range = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

/** Each decision n has its episode, and session n after it is about it. */
const courseOf = (count: number, sessions = count, more: ReturnType<typeof session>[] = []): Deck =>
  deckWith({
    decisions: range(count).map((n) => decision(n)),
    scenarios: range(count).flatMap((n) => forks(n, 9)),
    episodes: range(count).map((n) => episode(`e${n}`, n, n)),
    sessions: [...range(sessions).map((n) => session(n, `e${n}`, 'boss-fight', [n])), ...more],
  });

/** Every episode done on day 0, after which a decision with `ups` right answers stands in that box. */
function finished(deck: Deck, ups: Record<number, number> = {}) {
  const one = new Learner(deck, DAY).does(...deck.episodes.map(({ id }) => id));
  const waits = INTERVAL_DAYS.slice(1);
  for (const [topic, count] of Object.entries(ups)) {
    let on = 0;
    for (const wait of waits.slice(0, count)) {
      one.on(day(on)).meets(Number(topic), `${topic}-1`);
      on += wait;
    }
  }
  return one;
}
/** Sessions done a day apart from day 1 on, with this many points of 4. */
function did(one: Learner, points: Record<number, number | undefined>, order: number[]) {
  order.forEach((number, i) => {
    const score = points[number];
    one.on(day(1 + i)).didSession(number, score === undefined ? undefined : [score]);
  });
  return one;
}

describe('the session of the month', () => {
  const deck = courseOf(3);
  const done = () => did(finished(deck), { 1: 3, 2: 3, 3: 3 }, [1, 2, 3]);

  it('is offered a month after the last AI session, not before', () => {
    const one = done();
    expect(one.on(day(3 + MONTH_DAYS - 1)).plan.monthly).toBeUndefined();
    expect(one.on(day(3 + MONTH_DAYS)).plan.monthly).toBe(1);
  });

  it('is there until it is done, and the next one a month after that', () => {
    const one = done().on(day(50));
    expect(one.plan.monthly).toBe(1);
    one.didSession(1, [4]);
    expect(one.plan.monthly).toBeUndefined();
    expect(one.on(day(50 + MONTH_DAYS - 1)).plan.monthly).toBeUndefined();
    expect(one.on(day(50 + MONTH_DAYS)).plan.monthly).toBeDefined();
  });

  it('counts the month from the last episode where that came later', () => {
    const one = new Learner(deck, DAY).does('e1', 'e2').didSession(1).didSession(2);
    one.on(day(20)).does('e3').putOff = { 3: day(21) };
    expect(one.on(day(20 + MONTH_DAYS - 1)).plan.monthly).toBeUndefined();
    expect(one.on(day(20 + MONTH_DAYS)).plan.monthly).toBeDefined();
  });

  it('is beside the day: in none of its time, which stays 10 minutes at most', () => {
    const large = courseOf(30, 3);
    const met = Object.fromEntries(range(30).map((n) => [n, 1]));
    const one = did(finished(large, met), { 1: 3, 2: 3, 3: 3 }, [1, 2, 3]).on(day(40));
    expect(one.plan).toMatchObject({ monthly: 1, session: undefined, episode: undefined });
    expect(one.plan.seconds).toBeLessThanOrEqual(10 * 60);
    expect(one.plan.seconds).toBeGreaterThan(10 * 60 - SECONDS.fork);
  });

  it('is not there while an episode is still to do, and not when the course has grown', () => {
    const one = done().on(day(40));
    expect(one.plan.monthly).toBe(1);
    const grown = new Learner(courseOf(4), day(40));
    grown.history = one.history;
    expect(grown.plan).toMatchObject({ episode: 'e4', monthly: undefined });
    grown.does('e4').on(day(41));
    expect(grown.plan).toMatchObject({ session: 4, monthly: undefined });
    grown.doesSession();
    expect(grown.on(day(41 + MONTH_DAYS)).plan.monthly).toBeDefined();
  });

  it('put off, is quiet for a week, and no other comes in its place', () => {
    const one = done().on(day(40)).putsOff(1);
    for (const n of [0, 1, PUT_OFF_DAYS - 1]) {
      expect(one.on(day(40 + n)).plan.monthly).toBeUndefined();
    }
    expect(one.on(day(40 + PUT_OFF_DAYS)).plan.monthly).toBeDefined();
  });

  it('put off by a clock that was far ahead, it is still offered', () => {
    const one = done().on('2030-01-01').putsOff(1).on(day(40));
    expect(one.plan.monthly).toBe(1);
  });

  it('stays the same session while the learner is away in the chat, whatever is answered meanwhile', () => {
    const one = done().on(day(40));
    expect(one.plan.monthly).toBe(1);
    one.meets(2, '2-1', 'wrong').on(day(41)).meets(1, '1-1').on(day(42)).meets(1, '1-2');
    expect(one.plan.monthly).toBe(1);
  });
});

describe('which session it is', () => {
  /** Six sessions: 1 and 2 were done longest ago, 5 and then 4 worst, and 6 last. */
  const six = (ups: Record<number, number>) =>
    did(finished(courseOf(6), ups), { 1: 4, 2: 4, 3: 4, 4: 1, 5: 0, 6: 4 }, range(6)).on(day(70))
      .plan.monthly;

  it('of those done longest ago and those done worst, it is the one on the weakest decisions', () => {
    expect(six({ 2: 3, 4: 3, 5: 3 })).toBe(1);
    expect(six({ 1: 3, 4: 3, 5: 3 })).toBe(2);
    expect(six({ 1: 3, 2: 3, 5: 3 })).toBe(4);
    expect(six({ 1: 3, 2: 3, 4: 3 })).toBe(5);
  });

  it('is not one done well not long ago, however weak its decisions are', () => {
    expect(six({ 1: 1, 2: 2, 4: 2, 5: 2 })).toBe(1);
  });

  it('is the one done longest ago where the decisions stand alike', () => {
    expect(six({})).toBe(1);
  });

  it('is never the one done last, however badly that went', () => {
    const one = did(finished(courseOf(3), { 1: 3, 2: 3 }), { 1: 4, 2: 4, 3: 0 }, range(3));
    expect(one.on(day(70)).plan.monthly).toBe(1);
  });

  it('is the only one there is, where there is no other', () => {
    const one = did(finished(courseOf(1)), { 1: 4 }, [1]);
    expect(one.on(day(70)).plan.monthly).toBe(1);
  });

  it('with equal scores goes by age, so that the two on the weakest decisions do not take turns', () => {
    const strong = Object.fromEntries(range(12).map((n) => [n, n === 5 || n === 9 ? 1 : 3]));
    const same = Object.fromEntries(range(12).map((n) => [n, 3]));
    const one = did(finished(courseOf(12), strong), same, range(12));
    const came = range(12).map((month) => {
      const { monthly } = one.on(day(70 + month * MONTH_DAYS)).plan;
      if (monthly !== undefined) one.didSession(monthly, [3]);
      return monthly;
    });
    expect(came).toContain(5);
    expect(came).toContain(9);
    for (const from of range(7)) expect(new Set(came.slice(from - 1, from + 5)).size).toBe(6);
  });

  it('is not the same one twice running when a mock review was done in between', () => {
    const mock = session(9, 'e1', 'mock-review');
    const one = did(finished(courseOf(2, 2, [mock]), { 1: 3 }), { 1: 4, 2: 0, 9: 4 }, [1, 2, 9]);
    expect(one.on(day(70)).plan.monthly).toBe(1);
  });

  it('counts one never done as done longest ago', () => {
    const one = finished(courseOf(4)).putsOff(4);
    did(one, { 1: 4, 2: 4, 4: 4 }, [1, 2, 4]);
    expect(one.on(day(70)).plan.monthly).toBe(3);
  });

  it('for a learner who never did one, is the one on the weakest decisions, a month after the course', () => {
    const one = finished(courseOf(4), { 1: 3, 2: 3, 4: 2 }).putsOff(4);
    expect(one.on(day(MONTH_DAYS - 1)).plan.monthly).toBeUndefined();
    expect(one.on(day(MONTH_DAYS)).plan.monthly).toBe(3);
  });

  it('takes one saved without scores by its age alone', () => {
    const one = did(finished(courseOf(3), { 1: 3 }), { 1: 4, 2: undefined, 3: 4 }, [1, 2, 3]);
    expect(one.on(day(70)).plan.monthly).toBe(1);
  });

  it('is never a mock review, whose problem is new only once', () => {
    const mock = session(9, 'e1', 'mock-review', [1]);
    const one = did(finished(courseOf(2, 2, [mock]), { 2: 3 }), { 9: 0, 1: 4, 2: 4 }, [9, 1, 2]);
    expect(one.on(day(70)).plan.monthly).toBe(1);
    const only = did(finished(courseOf(1, 0, [mock])), { 9: 0 }, [9]);
    expect(only.on(day(70)).plan.monthly).toBeUndefined();
  });
});

describe('after the course nothing else comes more often', () => {
  it('the last episode’s own session still comes, and put off it is left to the month', () => {
    const one = finished(courseOf(2)).on(day(1));
    expect(one.plan.session).toBe(2);
    one.putsOff(2);
    for (let n = 1; n < MONTH_DAYS; n++) {
      expect(one.on(day(n)).plan, `day ${n}`).toMatchObject({
        session: undefined,
        monthly: undefined,
      });
    }
    expect(one.on(day(MONTH_DAYS)).plan).toMatchObject({ session: undefined, monthly: 1 });
  });

  it('one put off on the last day comes up again in a week, as was announced, and then only by the month', () => {
    const one = new Learner(courseOf(3), DAY).does('e1', 'e2').didSession(1).on(day(1));
    expect(one.plan.session).toBe(2);
    one.putsOff(2).does('e3').on(day(2)).doesSession();
    const back = 1 + PUT_OFF_DAYS;
    expect(one.on(day(back - 1)).plan.session).toBeUndefined();
    expect(one.on(day(back)).plan.session).toBe(2);
    // It waits for a learner who stays away, and comes once.
    expect(one.on(day(back + 60)).plan.session).toBe(2);
    one.putsOff(2);
    for (let n = 1; n <= MONTH_DAYS; n++) {
      expect(one.on(day(back + 60 + n)).plan.session, `day ${n}`).toBeUndefined();
    }
    expect(one.plan.monthly).toBeDefined();
  });

  it('a mock review is offered for a month, and then leaves its place to the session of the month', () => {
    const one = finished(courseOf(1, 1, [session(9, 'e1', 'mock-review')])).on(day(1));
    one.doesSession();
    expect(one.on(day(2)).plan.mockReview).toBe(9);
    expect(one.on(day(MONTH_DAYS - 1)).plan.mockReview).toBe(9);
    expect(one.on(day(MONTH_DAYS)).plan.mockReview).toBeUndefined();
    expect(one.on(day(1 + MONTH_DAYS)).plan).toMatchObject({ mockReview: undefined, monthly: 1 });
  });
});
