// @vitest-environment node
import type { Session } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import { found } from '../cards/library.ts';
import { fixtureContent } from '../content/fixture.ts';
import { deckOf } from '../schedule/deck.ts';
import { times } from '../schedule/fixture.ts';
import {
  type Answer,
  type History,
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from '../schedule/history.ts';
import { type Day, aboutMinutes, dayOf, newSince, totals } from './day.ts';

const content = fixtureContent();
const deck = deckOf(content, times);
const [boss] = content.sessions;
const session = found(boss, 'session');

/** An hour of a day in December. */
const at = (day: number, hour = 9) => new Date(2026, 11, day, hour);
const answer = (more: Partial<Answer>): Omit<Answer, 'at' | 'day'> => ({
  topic: 13,
  scenario: 'fixture-fork',
  card: 'fork',
  part: 'review',
  result: 'right',
  confidence: 'medium',
  ...more,
});
/** The first two episodes are done: 13 has been open since the second. */
const begun = (): History =>
  recordEpisode(recordEpisode(emptyHistory(), 'fixture-lunch', at(1)), 'fixture-weak-point', at(2));
const day = (history: History, now: Date) => dayOf(content, deck, history, now);
const ids = (history: History, now: Date) => day(history, now).parts.map(({ id }) => id);
const part = (history: History, now: Date, id: string) =>
  day(history, now).parts.find((one) => one.id === id);

describe('what the day holds', () => {
  it('comes in order: reviews, messy case, episode, new decisions', () => {
    const history = recordAnswer(begun(), answer({}), at(2));
    expect(ids(history, at(5))).toEqual(['reviews', 'episode', 'new']);
    expect(day(history, at(5)).next?.part).toBe('reviews');
    // 13 is mastered after three rights, each when it is due, and today is before its next review.
    let mastered = begun();
    for (const [i, on] of [2, 3, 7].entries()) {
      mastered = recordAnswer(mastered, answer({ scenario: `fixture-price-${i}` }), at(on));
    }
    expect(ids(mastered, at(15))).toEqual(['messy', 'episode', 'new']);
    expect(day(mastered, at(15)).next?.part).toBe('messy');
  });

  it('holds what the episode will open, before it is open', () => {
    const first = day(emptyHistory(), at(1));
    expect(first.parts.map(({ id, left }) => [id, left])).toEqual([
      ['episode', 1],
      ['new', 2],
    ]);
    expect(totals(first).secondsLeft).toBe(6 * 60 + 2 * 15);
    expect(first.next).toMatchObject({ part: 'episode', episode: { id: 'fixture-lunch' } });
    const after = day(recordEpisode(emptyHistory(), 'fixture-lunch', at(1)), at(1));
    expect(after.parts.map(({ id, done, left }) => [id, done, left])).toEqual([
      ['episode', 1, 0],
      ['new', 0, 2],
    ]);
    expect(after.next?.part).toBe('new');
  });

  it('names a review that comes back after a wrong answer, and no other', () => {
    const next = (result: 'right' | 'wrong') => {
      let history = begun();
      for (const scenario of ['fixture-fork', 'fixture-shift']) {
        history = recordAnswer(history, answer({ scenario }), at(2));
      }
      expect(day(history, at(5)).next).toMatchObject({ part: 'reviews', isAgain: false });
      history = recordAnswer(history, answer({ scenario: 'fixture-price', result }), at(5));
      return day(history, at(5)).next;
    };
    expect(next('wrong')).toMatchObject({ part: 'reviews', isAgain: true });
    expect(next('right')).not.toMatchObject({ isAgain: true });
  });

  it('counts what is done today in its own part: a messy case as one, a Defend and a test in none', () => {
    let history = begun();
    for (const one of [
      answer({}),
      answer({ card: 'messy', scenario: 'fixture-messy' }),
      answer({ part: 'new', card: 'note', topic: 'fixture-log', scenario: 'fixture-note' }),
      answer({ card: 'defend' }),
      answer({ part: 'final-test' }),
    ]) {
      history = recordAnswer(history, one, at(5));
    }
    expect(part(history, at(5), 'reviews')?.done).toBe(1);
    expect(part(history, at(5), 'messy')?.done).toBe(1);
    expect(part(history, at(5), 'new')?.done).toBe(1);
    expect(totals(day(history, at(5))).secondsDone).toBe(30 + 60 + 15);
    expect(totals(day(history, at(6))).done).toBe(0);
  });
});

describe('an AI session that is due', () => {
  /** The day of a course whose one session follows the second episode. */
  const withSession = (history: History, now: Date, more: Partial<Session> = {}, putOff = {}) => {
    const one: Session = { ...session, after: 'fixture-weak-point', ...more };
    const course = { ...content, sessions: [one] };
    return dayOf(course, deckOf(course, times), history, now, putOff);
  };
  const idsOf = ({ parts }: Day) => parts.map(({ id }) => id);

  it('takes the place of the episode, and of what that would open', () => {
    expect(ids(begun(), at(5))).toContain('episode');
    const due = withSession(begun(), at(5));
    expect(idsOf(due)).not.toContain('episode');
    expect(due.parts.find(({ id }) => id === 'session')).toMatchObject({
      left: 1,
      secondsLeft: 15 * 60,
    });
    expect(due.next).toMatchObject({ part: 'session', session: { number: session.number } });
  });

  it('waits for another day once an episode was done', () => {
    expect(idsOf(withSession(begun(), at(2)))).not.toContain('session');
  });

  it('leaves the episode its place when it is put off', () => {
    const day5 = withSession(begun(), at(5), {}, { [session.number]: '2026-12-05' });
    expect(idsOf(day5)).toContain('episode');
    expect(idsOf(day5)).not.toContain('session');
  });

  it('stands for the day’s episode once it is done', () => {
    const history = recordSession(begun(), session.number, [], at(5));
    const after = withSession(history, at(5));
    expect(idsOf(after)).not.toContain('episode');
    expect(after.parts.find(({ id }) => id === 'session')).toMatchObject({ done: 1, left: 0 });
    expect(idsOf(withSession(history, at(6)))).toContain('episode');
  });

  it('is not of a day on which only its code came again', () => {
    const scoring = { scores: [1], chat: 'claude', prompt: '1.1', source: 'code' } as const;
    const paste = (history: History, on: number) =>
      recordSession(history, session.number, [], at(on), { ...scoring, scores: [1] });
    const again = withSession(paste(paste(begun(), 5), 6), at(6));
    expect(idsOf(again)).not.toContain('session');
    expect(idsOf(again)).toContain('episode');
  });

  it('that is a mock review is beside the day: in none of its parts or times, also once it is done', () => {
    const mock = { kind: 'mock-review', checkpoint: 1 } as const;
    const due = withSession(begun(), at(5), mock);
    expect(due.mockReview).toMatchObject({ session: { number: session.number }, seconds: 30 * 60 });
    const done = withSession(recordSession(begun(), session.number, [], at(5)), at(5), mock);
    expect(done.mockReview).toBeUndefined();
    for (const { parts, next } of [due, done]) {
      expect(parts).toEqual(day(begun(), at(5)).parts);
      expect(next?.part).toBe('episode');
    }
  });
});

describe('the count of the cards', () => {
  /** Goes through a day's cards; each topic's first answer is wrong so many times. */
  const through = (start: History, on: number, wrongs: number) => {
    let history = start;
    const seen: { topic: Answer['topic']; count: number; isAgain: boolean }[] = [];
    const lost = new Map<unknown, number>();
    for (;;) {
      const now = day(history, at(on));
      const { next } = now;
      if (!next || !('card' in next)) return { seen, history, end: now };
      const own = found(
        now.parts.find(({ id }) => id === next.part),
        'part',
      );
      const { topic } = next.card;
      seen.push({ topic, count: own.done + own.left, isAgain: next.isAgain });
      const times = lost.get(topic) ?? 0;
      lost.set(topic, times + 1);
      const result = times < wrongs ? 'wrong' : 'right';
      history = recordAnswer(history, { ...next.card, result, confidence: 'low' }, at(on));
    }
  };

  it('of new decisions does not grow when one is wrong: it comes back as once more', () => {
    const start = recordEpisode(emptyHistory(), 'fixture-lunch', at(1));
    const { seen, end } = through(start, 1, 1);
    expect(seen.map(({ count }) => count)).toEqual(seen.map(() => 2));
    expect(seen.map(({ isAgain }) => isAgain)).toEqual([false, false, true]);
    expect(end.parts.find(({ id }) => id === 'new')).toMatchObject({ done: 2, left: 0, again: 0 });
  });

  it('of new decisions all right has none that comes once more', () => {
    const { seen } = through(begun(), 2, 0);
    expect(seen.length).toBeGreaterThan(1);
    expect(seen.every(({ isAgain }) => !isAgain)).toBe(true);
  });

  it('of a new decision’s own first cards, one after a wrong answer is not once more', () => {
    const { seen } = through(begun(), 2, 1);
    expect(new Set(seen.map(({ count }) => count)).size).toBe(1);
    expect(seen.filter(({ isAgain }) => !isAgain)).toHaveLength(seen[0]?.count ?? 0);
    const own = seen.filter(({ topic }) => topic === 13).map(({ isAgain }) => isAgain);
    expect(own.slice(0, 3)).toEqual([false, false, false]);
  });

  it('of reviews does not grow either', () => {
    const episodes = deck.episodes.map(({ id }) => id);
    const start = episodes.reduce((all, id) => recordEpisode(all, id, at(1)), emptyHistory());
    const { seen } = through(through(start, 1, 0).history, 4, 1);
    expect(seen.some(({ isAgain }) => isAgain)).toBe(true);
    expect(new Set(seen.map(({ count }) => count)).size).toBe(1);
  });
});

describe('the count of reviews when a decision also has a messy case or a Defend', () => {
  /** 13 is mastered and due, and a note is due with it. */
  const due = () => {
    let history = begun();
    for (const [i, on] of [2, 3, 7].entries()) {
      history = recordAnswer(history, answer({ scenario: `fixture-price-${i}` }), at(on));
    }
    return history;
  };
  const DAY = 31;
  const whole = (history: History) => {
    const reviews = part(history, at(DAY), 'reviews');
    return { all: (reviews?.done ?? 0) + (reviews?.left ?? 0), again: reviews?.again ?? 0 };
  };
  const messy = answer({ card: 'messy', scenario: 'fixture-messy' });

  it('stays when the messy case is wrong: its decision comes once more', () => {
    const before = whole(due());
    const after = recordAnswer(due(), { ...messy, result: 'wrong' }, at(DAY));
    expect(whole(after)).toEqual({ ...before, again: 1 });
    const again = recordAnswer(after, answer({ scenario: 'fixture-shift' }), at(DAY, 10));
    expect(whole(again)).toEqual(before);
  });

  it('stays when a Defend is wrong, after the messy case or after a review', () => {
    const defend = answer({ card: 'defend', result: 'wrong' });
    for (const first of [messy, answer({ scenario: 'fixture-shift' })]) {
      const right = recordAnswer(due(), first, at(DAY));
      const lost = recordAnswer(right, { ...defend, scenario: first.scenario }, at(DAY, 10));
      expect(whole(lost).again).toBe(1);
      expect(whole(lost).all).toBe(whole(right).all);
    }
  });

  it('has its part of the day also when nothing is left but what comes once more', () => {
    const only = { ...content, scenarios: content.scenarios.filter((one) => one.card !== 'note') };
    const lost = recordAnswer(due(), { ...messy, result: 'wrong' }, at(DAY));
    const { parts, next } = dayOf(only, deckOf(only, times), lost, at(DAY, 10));
    expect(next).toMatchObject({ part: 'reviews', isAgain: true });
    expect(parts.find(({ id }) => id === 'reviews')).toMatchObject({ done: 0, left: 0, again: 1 });
  });
});

describe('one more episode', () => {
  const ask = (episode: string, on = 5) => ({ day: `2026-12-0${on}`, episode });
  /** An episode is done at that hour of the 5th, and so are all the cards after it. */
  const upTo = (start: History, episode: string, hour: number) => {
    let history = recordEpisode(start, episode, at(5, hour));
    for (;;) {
      const { next } = day(history, at(5, hour));
      if (!next || !('card' in next)) return history;
      const given = { ...next.card, result: 'right', confidence: 'high' } as const;
      history = recordAnswer(history, given, at(5, hour));
    }
  };
  const over = () => upTo(emptyHistory(), 'fixture-lunch', 10);

  it('is on offer once the day is done, with the time of what it opens', () => {
    expect(day(emptyHistory(), at(5))).toMatchObject({ more: undefined, isOnTop: false });
    const { next, more, isOnTop } = day(over(), at(5, 11));
    expect({ next, isOnTop }).toEqual({ next: undefined, isOnTop: false });
    expect(more).toMatchObject({ part: 'episode', episode: { id: 'fixture-weak-point' } });
    const asked = dayOf(content, deck, over(), at(5, 11), {}, ask('fixture-weak-point'));
    expect(asked).toMatchObject({ next: { part: 'episode' }, more: undefined, isOnTop: true });
    expect(more?.seconds).toBe(totals(asked).secondsLeft);
  });

  it('is part of its own day only', () => {
    const next = dayOf(content, deck, over(), at(6), {}, ask('fixture-weak-point'));
    expect(next.isOnTop).toBe(false);
    expect(next).toEqual(day(over(), at(6)));
  });

  it('gives way to an AI session that waits, with its time', () => {
    const history = deck.episodes
      .slice(1, 5)
      .reduce((all, { id }, i) => upTo(all, id, 11 + i), over());
    const { more } = day(history, at(5, 20));
    expect(more).toMatchObject({ part: 'session', session: { number: 1 }, seconds: 15 * 60 });
  });
});

describe('the end of the course', () => {
  /** Every episode but the last ones, and the one AI session. */
  const all = (but: number) =>
    deck.episodes
      .slice(0, deck.episodes.length - but)
      .reduce(
        (history, { id }, i) => recordEpisode(history, id, at(i + 1)),
        recordSession(emptyHistory(), session.number, [], at(1)),
      );

  it('says that the closing unit waits for the final test', () => {
    expect(day(all(1), at(20)).waitsForTest).toBe(true);
    expect(ids(all(1), at(20))).not.toContain('episode');
    expect(day(all(2), at(20)).waitsForTest).toBe(false);
  });

  it('the session of the month is not said to be done on a day far ahead, from a clock that was wrong', () => {
    const wrong = recordSession(all(0), session.number, [], new Date(2030, 0, 1, 9));
    expect(day(wrong, at(70)).monthly?.last?.day).toBe('2026-12-01');
  });

  it('is there when every episode is done', () => {
    expect(day(all(1), at(20)).isCourseDone).toBe(false);
    expect(day(all(0), at(20)).isCourseDone).toBe(true);
  });

  it('is not there by an episode that a clock far ahead had dated', () => {
    const { id } = found(deck.episodes.at(-1), 'episode');
    const early = recordEpisode(all(1), id, new Date(2030, 0, 1, 9));
    expect(day(early, at(20)).isCourseDone).toBe(false);
  });

  it('is new until something is done on a later day, also for who comes back only then', () => {
    const last = deck.episodes.length;
    expect(day(all(1), at(last)).isJustFinished).toBe(false);
    expect(day(all(0), at(last)).isJustFinished).toBe(true);
    expect(day(all(0), at(last + 9)).isJustFinished).toBe(true);
    const later = recordSession(all(0), session.number, [], at(last + 1));
    expect(day(later, at(last + 1)).isJustFinished).toBe(false);
    expect(day(later, at(last + 1)).isCourseDone).toBe(true);
  });

  it('new episodes since then are counted, until one of them is done', () => {
    const count = (finished?: number, done = 8) =>
      newSince({ episodes: { done, all: 10 } }, finished);
    expect(count(8)).toBe(2);
    expect(count(8, 9)).toBe(0);
    expect(count(10, 10)).toBe(0);
    // Somebody who never got further looks the same in the log.
    expect(count()).toBe(0);
  });
});

it('a time is told in whole minutes, and never as none', () => {
  expect([10, 60, 100, 900].map(aboutMinutes)).toEqual([
    'about 1 minute',
    'about 1 minute',
    'about 2 minutes',
    'about 15 minutes',
  ]);
});
