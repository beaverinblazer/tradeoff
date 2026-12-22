// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { addDays } from './days.ts';
import { Learner, decision, deckWith, episode, forks, later, session } from './fixture.ts';
import { EPISODE_SECONDS, MOCK_REVIEW_SECONDS, PUT_OFF_DAYS, SESSION_SECONDS } from './rules.ts';
import { waitingSessions } from './sessions.ts';

const DAY = '2026-12-22';
const day = (n: number) => addDays(DAY, n);

const episodes = [episode('one', 1, 1), episode('two', 2), episode('three', 3), later];
const deck = deckWith({
  decisions: [decision(1)],
  scenarios: forks(1, 9),
  episodes,
  sessions: [session(30, 'two', 'mock-review'), session(20, 'two'), session(10, 'one')],
});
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

  it('a mock review comes after the session that follows the same episode, a day later', () => {
    const one = learner().does('one').on(day(1)).doesSession().on(day(2)).does('two');
    one.on(day(3));
    expect(one.plan.session).toBe(20);
    one.doesSession();
    expect(one.plan.session).toBeUndefined();
    one.on(day(4));
    expect(one.plan.session).toBe(30);
  });

  it('a mock review is extra: its day has its episode, before and after it is done', () => {
    const start = deckWith({ episodes, sessions: [session(5, undefined, 'mock-review')] });
    const one = new Learner(start, DAY);
    expect(one.plan).toMatchObject({ session: 5, episode: 'one' });
    one.doesSession();
    expect(one.plan).toMatchObject({ session: undefined, episode: 'one' });
    one.does('one');
    expect(one.plan).toMatchObject({ session: undefined, episode: undefined });
  });

  it('a last mock review does not open the closing unit before the final test', () => {
    const end = deckWith({
      course: { units: deckUnits, tests: { weekZero: [], final: ['kept'] } },
      episodes: [episode('last', 1), episode('closing', 1, undefined, 3)],
      sessions: [session(9, 'last', 'mock-review')],
    });
    const one = new Learner(end, DAY).does('last').on(day(1));
    expect(one.plan).toMatchObject({ session: 9, episode: undefined, finalTest: [] });
    one.doesSession();
    expect(one.plan).toMatchObject({ episode: undefined, finalTest: ['kept'] });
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

  it('counts in the day’s time, a mock review with twice as much', () => {
    const start = deckWith({
      episodes,
      sessions: [session(5, undefined, 'mock-review'), session(10, 'one')],
    });
    const one = new Learner(start, DAY);
    expect(one.plan.seconds).toBe(MOCK_REVIEW_SECONDS + EPISODE_SECONDS);
    one.doesSession().does('one').on(day(1));
    expect(one.plan.seconds).toBe(SESSION_SECONDS);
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

it('a weak decision of the session is first in the next day’s reviews', () => {
  const one = learner().does('one');
  one.answers(one.plan.fresh[0]).on(day(1)).doesSession(1).on(day(2));
  expect(one.plan.reviews[0]?.topic).toBe(1);
});
