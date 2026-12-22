// @vitest-environment node
import { createHash } from 'node:crypto';
import type { Scenario, Session } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import { ask, cards, contestedFork, fork, library, messy } from '../cards/fixture.ts';
import { questionOf } from '../cards/question.ts';
import { askPrompt } from './ask.ts';
import { DEFEND_VERSION, canDefend, defendPrompt, defendResult } from './defend.ts';
import { FLAWS, PITCHES, PITCH_FLAWS, course } from './fixture.ts';
import { FRAME, promptVersion, sessionPrompt } from './prompt.ts';

const kindOf = (kind: Session['kind']): Session => {
  const session = course.sessions.find((one) => one.kind === kind);
  if (!session) throw new Error(`the fixture has no ${kind}`);
  return session;
};
const boss = kindOf('boss-fight');
const promptOf = (session: Session) => sessionPrompt(session, course.decisions);
const hash = (texts: string[]) =>
  createHash('sha256').update(texts.join('\n\n')).digest('hex').slice(0, 12);

describe('the prompt of a session', () => {
  const prompt = promptOf(boss);

  it('has the persona, the case, the hidden flaws and every line of the guide', () => {
    for (const part of [boss.persona, boss.case ?? '?', ...FLAWS]) expect(prompt).toContain(part);
    for (const { dimension, scores } of boss.guide) {
      expect(prompt).toContain(dimension);
      for (const text of scores) expect(prompt).toContain(text);
    }
  });

  it('tells the chat to keep the flaws to itself until the grading', () => {
    expect(prompt).toMatch(/Keep this to yourself until the grading/);
    expect(promptOf(kindOf('teach-back'))).not.toContain('Keep this to yourself');
  });

  it('grades as a separate step that quotes the learner’s words', () => {
    expect(prompt.indexOf('# Grading')).toBeGreaterThan(prompt.indexOf('# The case'));
    expect(prompt).toMatch(/separate step/);
    expect(prompt).toMatch(/quote my words/);
  });

  it('asks for this session’s own code, with a place for each score', () => {
    expect(prompt).toContain('\nTR1-S02-_._._._-W_-K_\n');
    expect(promptOf(kindOf('mock-review'))).toContain('\nTR1-S01-_._._._._-W_-K_\n');
  });

  it('names the decisions that can be weak by number and question, and says when none can', () => {
    expect(prompt).toContain(`Decision 13: ${library.decisions[0]?.question ?? '?'}`);
    expect(prompt).not.toContain('Decision 14');
    expect(promptOf(kindOf('challenge-drill'))).toContain('after W write 0');
  });

  it('of a mock review lets the learner ask for the numbers', () => {
    const mock = promptOf(kindOf('mock-review'));
    expect(mock).toContain('without the numbers and the awkward facts');
    expect(mock).toContain('only when I ask for it');
  });

  it('is the same each time, and every kind has its own way to go', () => {
    expect(promptOf(boss)).toBe(prompt);
    const flows = course.sessions.map((session) => {
      const lines = promptOf(session).split('\n');
      return lines[lines.indexOf('# How it goes') + 1];
    });
    expect(new Set(flows).size).toBe(course.sessions.length);
  });

  it('leaves the content two thirds of the 6,000 characters', () => {
    const own = [
      boss.persona,
      boss.case ?? '?',
      ...FLAWS,
      ...boss.guide.flatMap((one) => one.scores),
    ];
    expect(prompt.length - own.join('').length).toBeLessThan(2300);
  });
});

describe('the prompt of a drill', () => {
  const prompt = promptOf(kindOf('challenge-drill'));

  it('has its three pitches in their order, each with its own flaw', () => {
    PITCHES.forEach((pitch, i) => {
      expect(prompt).toContain(`\n# Pitch ${i + 1}\n${pitch}\n`);
      expect(prompt).toContain(`\n${i + 1}. ${PITCH_FLAWS[i] ?? '?'}\n`);
    });
    expect(prompt).not.toContain('# The case');
    expect(prompt).not.toContain('undefined');
  });

  it('gives each pitch 90 seconds, one more question and a true answer', () => {
    expect(prompt).toContain('Pitch the designs one at a time');
    expect(prompt).toContain('You have 90 seconds. Your best question?');
    expect(prompt).toContain('One more?');
    expect(prompt).toContain('Answer my question truthfully');
  });

  it('says nothing about how good a question was until the grading', () => {
    expect(prompt).toContain('with the facts alone, as an owner who still believes in the design');
    expect(prompt).toContain('Until the grading never say or show how good a question was');
  });

  it('gives one grade over all three, which no other kind speaks of', () => {
    expect(prompt).toContain('Give one score a line for all 3 pitches together');
    expect(prompt.match(/^TR1-S06-.*$/gm)).toEqual(['TR1-S06-_._._._-W_-K_']);
    for (const one of course.sessions.filter(({ kind }) => kind !== 'challenge-drill')) {
      expect(promptOf(one), one.kind).not.toMatch(/pitch(es)? together|# Pitch/);
    }
  });
});

describe('Defend', () => {
  const choice = { option: 'B', reason: 'apart' };
  const prompt = defendPrompt(fork, choice, library);

  it('is for forks and messy cases only', () => {
    const kinds = cards.filter((one: Scenario) => canDefend(one)).map(({ card }) => card);
    expect(new Set(kinds)).toEqual(new Set(['fork', 'messy']));
  });

  it('has the scenario, the choice with its reason or its cost, and the guide’s three lines', () => {
    expect(prompt).toContain(fork.text);
    expect(prompt).toContain('# My choice\nQueue\nMy reason: One slow reader');
    expect(defendPrompt(messy, { option: 'B', cost: 'a broker' }, library)).toContain(
      'in my words: a broker',
    );
    for (const line of ['1. Constraint:', '2. Cost:', '3. Flip:']) expect(prompt).toContain(line);
    expect(prompt).toContain('\nTR1-D13-_._._-K_\n');
  });

  it('judges a choice that earns credit by its own case, and says when another is the answer', () => {
    const accepted = defendPrompt(fork, { option: 'C' }, library);
    expect(accepted).toContain('If the team can’t look after a log');
    expect(accepted).not.toContain('The course’s answer is another');
    const other = defendPrompt(fork, { option: 'A' }, library);
    expect(other).toContain('The course’s answer is another: Queue');
    expect(other).toContain('If one is down, both are');
  });

  it('says so where experts split', () => {
    const split = 'Experts split on this one';
    expect(defendPrompt(contestedFork, choice, library)).toContain(split);
    expect(prompt).not.toContain(split);
  });

  it('fits the length a chat link can carry', () => {
    for (const card of cards.filter(canDefend)) {
      expect(defendPrompt(card, choice, library).length).toBeLessThan(6000);
    }
  });

  it('is right when every line is good, wrong under half of the points, else partly right', () => {
    expect(defendResult([3, 3, 3])).toBe('right');
    expect(defendResult([4, 4, 4])).toBe('right');
    expect(defendResult([4, 4, 2])).toBe('partial');
    expect(defendResult([2, 2, 2])).toBe('partial');
    expect(defendResult([4, 1, 0])).toBe('wrong');
  });
});

describe('Ask why', () => {
  it.each(cards.map((card) => [card.id, card] as const))('%s goes with its context', (_, card) => {
    const { items } = questionOf(card, library);
    const picks = items.slice(0, 1).map(({ id }) => id);
    const prompt = askPrompt(card, { picks }, library);
    expect(prompt).toContain(card.key.why);
    expect(prompt).toContain('https://example.com/docs');
    for (const { text } of items) expect(prompt).toContain(text);
    expect(prompt).not.toMatch(/undefined|\[object/);
    expect(prompt.length).toBeLessThan(6000);
  });

  it('says what I picked, on every card', () => {
    for (const card of cards.filter((one) => one.card !== 'ask')) {
      const [first] = questionOf(card, library).items;
      const prompt = askPrompt(card, { picks: [first?.id ?? ''] }, library);
      expect(prompt, card.id).toMatch(/\nYou (chose|said): /);
      expect(prompt.split(/\nYou (?:chose|said): /)[1], card.id).toContain(first?.text ?? '?');
    }
    const prompt = askPrompt(ask, { picks: ['waits', 'many'] }, library);
    const mine = prompt.split('\n').filter((line) => line.endsWith('[my pick]'));
    expect(mine).toHaveLength(2);
    expect(mine.join()).toMatch(/Does anybody wait.*How many changes/);
  });

  it('says where experts split, and why', () => {
    const given = { picks: ['B'], reason: 'apart' };
    expect(askPrompt(contestedFork, given, library)).toContain(
      `Experts split on this one: ${contestedFork.key.contested?.why ?? '?'}`,
    );
    expect(askPrompt(fork, given, library)).not.toContain('Experts split');
  });

  it('asks for no result code: nothing comes back', () => {
    expect(askPrompt(fork, { picks: ['B'] }, library)).not.toContain('TR1-');
  });
});

/** Scores saved months apart are compared by these versions, so the words can't change under them. */
describe('the version is raised with the words', () => {
  it('of a session’s prompt: with new words, raise FRAME and put its new hash here', () => {
    expect([FRAME, hash(course.sessions.map(promptOf))]).toEqual([3, '2ff8fcc37efc']);
    expect(promptVersion(3)).toBe(`3.${FRAME}`);
  });

  it('of a Defend’s prompt: with new words, raise its VERSION and put its new hash here', () => {
    const prompts = [fork, messy, contestedFork].flatMap((card) =>
      ['A', 'B'].map((option) => defendPrompt(card, { option }, library)),
    );
    expect([DEFEND_VERSION, hash(prompts)]).toEqual(['1.3', '04ececd05f87']);
  });
});
