// @vitest-environment node
import type { Episode, Scenario } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import type { Content } from '../content/content.ts';
import { fixtureContent } from '../content/fixture.ts';
import { loadContent } from '../content/load.ts';
import {
  DAY_SECONDS,
  DIAGRAM_SECONDS,
  NEW_SECONDS,
  RECKON_SECONDS,
  THINK_SECONDS,
  TYPICAL,
  WORDS_A_MINUTE,
} from '../schedule/rules.ts';
import { feedbackOf } from './feedback.ts';
import { found } from './library.ts';
import { questionOf } from './question.ts';
import { cardSeconds, episodeSeconds, timesOf, wordsIn, wordsOf } from './reading.ts';

const content = fixtureContent();
const card = <K extends Scenario['card']>(kind: K) =>
  found(
    content.scenarios.find((one): one is Extract<Scenario, { card: K }> => one.card === kind),
    kind,
  );
const words = (count: number) => Array.from({ length: count }, () => 'word').join(' ');

it('a word is what stands between spaces and is more than a sign', () => {
  expect(wordsIn('It’s 1,300 writes – a second.')).toBe(5);
  expect(wordsIn('')).toBe(0);
});

describe('the time of a card', () => {
  it('grows with the words before the answer, and with those after it', () => {
    const fork = card('fork');
    const time = cardSeconds(fork, content);
    const minute = words(WORDS_A_MINUTE);
    const longer = { ...fork, text: `${fork.text} ${minute}` };
    expect(cardSeconds(longer, content) - time).toBeCloseTo(60);
    const told = { ...fork, key: { ...fork.key, why: `${fork.key.why} ${minute}` } };
    expect(cardSeconds(told, content) - time).toBeCloseTo(60);
  });

  it('has a little time to think for each thing it asks for', () => {
    for (const [kind, things] of [
      ['fork', 2],
      ['ask', 2],
      ['messy', 2],
      ['note', 1],
      ['shift', 1],
    ] as const) {
      const one = card(kind);
      const best =
        one.card === 'ask'
          ? [...one.questions]
              .sort((a, b) => b.worth - a.worth)
              .slice(0, 2)
              .map(({ id }) => id)
          : [one.key.answer];
      const given = { picks: best, ...(one.card === 'fork' ? { reason: one.key.reason } : {}) };
      const read = wordsOf(questionOf(one, content), feedbackOf(one, given, content));
      expect(cardSeconds(one, content, given), kind).toBeCloseTo(
        (60 * read) / WORDS_A_MINUTE + things * THINK_SECONDS,
      );
    }
  });

  it('does not count again what was read before the answer, nor what is folded', () => {
    const question = {
      about: 'Note',
      heading: 'one two',
      scenes: [{ text: 'three' }],
      label: 'four',
      items: [{ id: 'a', text: 'five six' }],
      lettered: false,
      picks: 1,
      asksCost: false,
    } as const;
    const feedback = {
      result: 'right',
      contested: undefined,
      marks: undefined,
      sources: [],
      checked: undefined,
      groups: [
        { rows: [{ label: 'You', text: 'A. five six' }] },
        { rows: [{ label: 'Rest', text: 'seven eight' }], isFolded: true },
      ],
    } as const;
    expect(wordsOf(question, feedback)).toBe(6 + 1);
  });
});

describe('the time of an episode', () => {
  const [first] = content.episodes;
  const episode = found(first, 'episode');

  it('has its story, each step, its notes and a look at the diagram in it', () => {
    const time = episodeSeconds(episode, content);
    const minute = words(WORDS_A_MINUTE);
    expect(
      episodeSeconds({ ...episode, story: `${episode.story} ${minute}` }, content) - time,
    ).toBeCloseTo(60);
    const { diagram, ...plain } = episode;
    expect(diagram).toBeDefined();
    expect(time - episodeSeconds(plain, content)).toBeCloseTo(DIAGRAM_SECONDS);
    const without = { ...episode, notes: [] };
    expect(episodeSeconds(without, content)).toBeLessThan(time);
    expect(episodeSeconds({ ...episode, ladder: undefined }, content)).toBeLessThan(time);
  });

  it('gives a number that must be worked out longer than a choice', () => {
    const estimate = (one: Episode) => one.exercise.kind === 'estimate';
    const one = content.episodes.find(estimate);
    expect(RECKON_SECONDS).toBeGreaterThan(THINK_SECONDS);
    if (one) expect(episodeSeconds(one, content)).toBeGreaterThan(RECKON_SECONDS);
  });
});

it('what has left the course still has a time: a typical one', () => {
  const times = timesOf(content);
  expect(times.card({ scenario: 'gone', card: 'fork' })).toBe(TYPICAL.fork);
  expect(times.episode('gone')).toBe(TYPICAL.episode);
  const { id } = card('fork');
  expect(times.card({ scenario: id, card: 'fork' })).toBe(
    Math.round(cardSeconds(card('fork'), content)),
  );
  // It is about a card, not the card.
  expect(times.card({ scenario: id, card: 'defend' })).toBe(TYPICAL.defend);
});

describe('the course as it is', () => {
  const real = async (): Promise<Content> => found(await loadContent(), 'course');

  it('has no episode that leaves its first cards no time within a day', async () => {
    const course = await real();
    for (const episode of course.episodes) {
      expect(episodeSeconds(episode, course), episode.id).toBeLessThanOrEqual(
        DAY_SECONDS - NEW_SECONDS,
      );
    }
  });

  it('takes about the typical time for each kind of card', async () => {
    const course = await real();
    for (const kind of ['fork', 'shift', 'ask', 'price', 'compare', 'note', 'messy'] as const) {
      const times = course.scenarios
        .filter((one) => one.card === kind)
        .map((one) => cardSeconds(one, course))
        .sort((a, b) => a - b);
      const middle = times[Math.floor(times.length / 2)] ?? 0;
      expect(Math.abs(middle - TYPICAL[kind]), `${kind}: ${middle}`).toBeLessThanOrEqual(10);
    }
  });
});
