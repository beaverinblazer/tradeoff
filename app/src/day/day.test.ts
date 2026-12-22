// @vitest-environment node
import type { Session } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import { found } from '../cards/library.ts';
import { fixtureContent } from '../content/fixture.ts';
import { deckOf } from '../schedule/deck.ts';
import {
  type Answer,
  type History,
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from '../schedule/history.ts';
import { aboutMinutes, dayOf, totals } from './day.ts';

const content = fixtureContent();
const deck = deckOf(content);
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
const day = (history: History, now: Date, due?: Session) => dayOf(content, deck, history, now, due);
const ids = (history: History, now: Date, due?: Session) =>
  day(history, now, due).parts.map(({ id }) => id);
const part = (history: History, now: Date, id: string, due?: Session) =>
  day(history, now, due).parts.find((one) => one.id === id);

describe('what the day holds', () => {
  it('comes in order: reviews, messy case, episode, new decisions', () => {
    const history = recordAnswer(begun(), answer({}), at(2));
    expect(ids(history, at(5))).toEqual(['reviews', 'episode', 'new']);
    expect(day(history, at(5)).next?.part).toBe('reviews');
    // 13 is mastered after four rights, each when it is due, and today is before its next review.
    let mastered = begun();
    for (const [i, on] of [2, 3, 6, 13].entries()) {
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
  it('takes the place of the episode, and of what that would open', () => {
    const history = begun();
    expect(part(history, at(5), 'episode')).toBeDefined();
    expect(day(history, at(5), session).parts.map(({ id }) => id)).not.toContain('episode');
    expect(part(history, at(5), 'session', session)).toMatchObject({
      left: 1,
      secondsLeft: 15 * 60,
    });
    expect(day(begun(), at(5), session).next).toEqual({ part: 'session', session });
  });

  it('waits for another day once an episode was done', () => {
    expect(ids(begun(), at(2), session)).not.toContain('session');
  });

  it('stands for the day’s episode once it is done, and no second one comes', () => {
    const history = recordSession(begun(), session.number, [], at(5));
    expect(ids(history, at(5), { ...session, number: 7 })).not.toContain('episode');
    expect(part(history, at(5), 'session')).toMatchObject({ done: 1, left: 0 });
    expect(day(history, at(5), { ...session, number: 7 }).next?.part).not.toBe('session');
    expect(ids(history, at(6))).toContain('episode');
  });

  it('that is a mock review is extra: the episode follows it', () => {
    const mock: Session = { ...session, kind: 'mock-review', checkpoint: 0 };
    const withMock = { ...content, sessions: [mock] };
    const history = recordSession(begun(), mock.number, [], at(5));
    const parts = dayOf(withMock, deck, history, at(5)).parts.map(({ id }) => id);
    expect(parts).toContain('episode');
    expect(
      dayOf(withMock, deck, begun(), at(5), mock).parts.find(({ id }) => id === 'session'),
    ).toMatchObject({ secondsLeft: 30 * 60 });
  });
});

describe('the end of the course', () => {
  const all = (but: number) =>
    deck.episodes
      .slice(0, deck.episodes.length - but)
      .reduce((history, { id }, i) => recordEpisode(history, id, at(i + 1)), emptyHistory());

  it('says that the closing unit waits for the final test', () => {
    expect(day(all(1), at(20)).waitsForTest).toBe(true);
    expect(ids(all(1), at(20))).not.toContain('episode');
    expect(day(all(2), at(20)).waitsForTest).toBe(false);
  });

  it('is there when every episode is done', () => {
    expect(day(all(1), at(20)).isCourseDone).toBe(false);
    expect(day(all(0), at(20)).isCourseDone).toBe(true);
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
