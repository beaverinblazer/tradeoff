// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { addDays } from './days.ts';
import { Learner, decision, deckWith, episode, forks, later, session } from './fixture.ts';
import { recordSession } from './history.ts';
import { BASELINE_DAYS, PUT_OFF_DAYS } from './rules.ts';
import { waitingSessions } from './sessions.ts';

const DAY = '2026-12-22';
const day = (n: number) => addDays(DAY, n);

const episodes = [episode('one', 1, 1), episode('two', 2), episode('three', 3), later];
const sessions = [session(30, 'two', 'mock-review'), session(20, 'two'), session(10, 'one')];
const deck = deckWith({ decisions: [decision(1)], scenarios: forks(1, 9), episodes, sessions });
const learner = () => new Learner(deck, DAY);

describe('the AI session that is due', () => {
  it('is none before the episode it follows', () => {
    const { plan } = learner();
    expect(plan.session).toBeUndefined();
    expect(plan.episode).toBe('one');
  });

  it('comes the day after its episode, in the place of the next one', () => {
    const one = learner().does('one');
    expect(one.plan.session).toBeUndefined();
    one.on(day(1));
    expect(one.plan.session).toBe(10);
    expect(one.plan.episode).toBeUndefined();
  });

  it('leaves no episode for the day it is done, and the next one for the day after', () => {
    const one = learner().does('one').on(day(1)).doesSession();
    expect(one.plan.session).toBeUndefined();
    expect(one.plan.episode).toBeUndefined();
    one.on(day(2));
    expect(one.plan.session).toBeUndefined();
    expect(one.plan.episode).toBe('two');
  });

  it('comes before the final test, which waits for it', () => {
    const end = deckWith({
      course: { units: deckUnits, tests: { weekZero: [], final: ['kept'] } },
      episodes: [episode('last', 1), episode('closing', 1, undefined, 3)],
      sessions: [session(9, 'last')],
    });
    const one = new Learner(end, DAY).does('last');
    expect(one.plan.finalTest).toEqual([]);
    one.on(day(1));
    expect(one.plan.session).toBe(9);
    expect(one.plan.finalTest).toEqual([]);
    expect(one.doesSession().plan.finalTest).toEqual(['kept']);
  });

  it('a code saved again on a later day, from another device, leaves that day its episode', () => {
    const one = new Learner(deckWith({ episodes }), DAY).does('one').on(day(1)).pastesCode();
    expect(one.plan.episode).toBeUndefined();
    one.on(day(2)).does('two').on(day(3));
    expect(one.plan.episode).toBe('three');
    expect(one.pastesCode().plan.episode).toBe('three');
  });

  it('counts in the day’s time with its own length', () => {
    for (const [kind, minutes] of [
      ['boss-fight', 15],
      ['your-design', 15],
      ['teach-back', 10],
      ['challenge-drill', 10],
      ['field-mission', 10],
    ] as const) {
      const start = deckWith({ episodes, sessions: [session(10, 'one', kind)] });
      const one = new Learner(start, DAY).does('one').on(day(1));
      expect(one.plan.session, kind).toBe(10);
      expect(one.plan.seconds, kind).toBe(minutes * 60);
    }
  });
});

const deckUnits = [
  { number: 1, title: 'FIXTURE: first', kind: 'normal' as const },
  { number: 2, title: 'FIXTURE: capstone', kind: 'capstone' as const },
  { number: 3, title: 'FIXTURE: closing', kind: 'closing' as const },
];

it('a session done on a clock that was far ahead is still due, and done once that day is near', () => {
  const one = learner().does('one').on('2030-01-01').doesSession().on(day(1));
  expect(one.history.sessions).toHaveLength(1);
  expect(one.plan.session).toBe(10);
  one.on('2030-01-01');
  expect(one.plan.session).toBeUndefined();
});

describe('a session put off', () => {
  const putOff = () => learner().does('one').on(day(1)).putsOff(10);

  it('lets the next episode come at once', () => {
    const { plan } = putOff();
    expect(plan.session).toBeUndefined();
    expect(plan.episode).toBe('two');
  });

  it('comes up again after a week, not before', () => {
    const one = putOff();
    expect(one.on(day(PUT_OFF_DAYS)).plan.session).toBeUndefined();
    expect(one.on(day(1 + PUT_OFF_DAYS)).plan.session).toBe(10);
  });

  it('stays among those that wait, and a later one can be due meanwhile', () => {
    const one = putOff().does('two').on(day(2));
    expect(one.plan.session).toBe(20);
    expect(waitingSessions(deck, one.history).map(({ number }) => number)).toEqual([10, 20, 30]);
  });

  it('by a clock that was far ahead is not put off', () => {
    const one = learner().does('one').on('2030-01-01').putsOff(10).on(day(1));
    expect(one.plan.session).toBe(10);
  });
});

describe('a mock review', () => {
  const [START, LAST] = [5, 30];
  const course = deckWith({
    decisions: [decision(1)],
    scenarios: forks(1, 9),
    episodes,
    sessions: [session(START, undefined, 'mock-review'), ...sessions],
  });
  const starts = () => new Learner(course, DAY);
  /** The morning after the episode that a session and a mock review follow. */
  const bothWait = () => starts().does('one').putsOff(10).does('two').on(day(1));

  it('is never the session of the day, nor in its time, and its day has its episode', () => {
    const one = starts().does('one').putsOff(10).on(day(1));
    expect(one.plan).toMatchObject({ mockReview: START, session: undefined, episode: 'two' });
    const without = new Learner(deck, DAY).does('one').putsOff(10).on(day(1));
    expect(one.plan.seconds).toBe(without.plan.seconds);
    one.doesMock();
    expect(one.plan).toMatchObject({ mockReview: undefined, session: undefined, episode: 'two' });
    expect(one.plan.seconds).toBe(without.plan.seconds);
  });

  it('done on a day with an AI session, it leaves the session in its place', () => {
    const one = starts().does('one').on(day(1));
    expect(one.plan.session).toBe(10);
    one.history = recordSession(one.history, START, [], new Date(`${day(1)}T10:00`));
    expect(one.plan.session).toBe(10);
  });

  it('that of week 0 is on offer from the day after the first episode, never on the first day', () => {
    const one = starts();
    expect(one.plan.mockReview).toBeUndefined();
    expect(one.on(day(3)).plan.mockReview).toBeUndefined();
    one.does('one').putsOff(10);
    expect(one.plan.mockReview).toBeUndefined();
    expect(one.on(day(4)).plan.mockReview).toBe(START);
  });

  it('that of week 0 is on offer in the first week only', () => {
    const one = starts().does('one');
    one.putOff = { 10: day(3) };
    expect(one.on(day(BASELINE_DAYS - 1)).plan.mockReview).toBe(START);
    expect(one.on(day(BASELINE_DAYS)).plan.mockReview).toBeUndefined();
  });

  it('that of week 0 is no first measurement once an AI session was done', () => {
    const one = starts().does('one').on(day(1)).doesSession().on(day(2));
    expect(one.plan.mockReview).toBeUndefined();
    expect(waitingSessions(course, one.history).map(({ number }) => number)).toContain(START);
  });

  it('done on a clock that was far ahead is still on offer', () => {
    const one = starts().does('one').putsOff(10).on(day(1));
    one.history = recordSession(one.history, START, [], new Date('2030-01-01T10:00'));
    expect(one.plan.mockReview).toBe(START);
  });

  it('leaves its day to an AI session, due or done, and comes after it', () => {
    const one = bothWait();
    expect(one.plan).toMatchObject({ session: 20, mockReview: undefined });
    one.doesSession();
    expect(one.plan).toMatchObject({ session: undefined, mockReview: undefined });
    expect(one.on(day(2)).plan.mockReview).toBe(LAST);
  });

  it('comes at once when that session is put off, and is not on offer the day of its episode', () => {
    expect(bothWait().putsOff(20).plan.mockReview).toBe(LAST);
    const one = starts().on(day(-20)).does('one').on(DAY).putsOff(10).does('two').putsOff(20);
    expect(one.plan.mockReview).toBeUndefined();
  });

  it('put off, comes up again after a week; that of week 0 does not', () => {
    const one = bothWait().doesSession().on(day(2)).putsOff(LAST).putsOff(10);
    expect(one.plan.mockReview).toBeUndefined();
    one.putOff = { [LAST]: day(2), 10: day(5) };
    expect(one.on(day(1 + PUT_OFF_DAYS)).plan.mockReview).toBeUndefined();
    expect(one.on(day(2 + PUT_OFF_DAYS)).plan.mockReview).toBe(LAST);
    for (let first = 1; first < BASELINE_DAYS; first++) {
      const early = starts().does('one').on(day(first)).putsOff(START);
      expect(early.on(day(first + PUT_OFF_DAYS)).plan.mockReview).toBeUndefined();
    }
  });

  it('only the last one the learner has come to is on offer; the others stay in the list', () => {
    const later = deckWith({
      episodes,
      sessions: [session(6, 'one', 'mock-review'), session(7, 'two', 'mock-review')],
    });
    const one = new Learner(later, DAY).does('one').on(day(1));
    expect(one.plan.mockReview).toBe(6);
    one.does('two').on(day(2));
    expect(one.plan.mockReview).toBe(7);
    one.doesMock();
    expect(one.on(day(3)).plan.mockReview).toBeUndefined();
    expect(waitingSessions(later, one.history).map(({ number }) => number)).toEqual([6]);
  });

  describe('at the end of the course', () => {
    const end = deckWith({
      course: { units: deckUnits, tests: { weekZero: [], final: ['kept'] } },
      episodes: [episode('last', 1), episode('closing', 1, undefined, 3)],
      sessions: [session(9, 'last', 'mock-review')],
    });
    const atEnd = () => new Learner(end, DAY).does('last').on(day(1));

    it('holds up neither the final test nor, after it, the closing unit: untouched, put off or done', () => {
      const ways = [atEnd(), atEnd().putsOff(9), atEnd().doesMock()];
      for (const one of ways) {
        expect(one.plan).toMatchObject({ finalTest: ['kept'], episode: undefined });
        one.answers({ topic: 1, scenario: 'kept', card: 'fork', part: 'final-test' });
        expect(one.plan).toMatchObject({ finalTest: [], episode: 'closing' });
      }
    });

    it('does not stand before one more episode', () => {
      const one = bothWait().putsOff(20).does('three');
      expect(one.plan.mockReview).toBe(LAST);
      expect(one.answersAll().plan.more).toEqual({ episode: 'later' });
      expect(one.goesOn().history.episodes).toHaveLength(4);
    });
  });
});

it('a weak decision of the session is first in the next day’s reviews', () => {
  const one = learner().does('one');
  one.answers(one.plan.fresh[0]).on(day(1)).doesSession(1).on(day(2));
  expect(one.plan.reviews[0]?.topic).toBe(1);
});
