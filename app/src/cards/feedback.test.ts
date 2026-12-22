// @vitest-environment node
import type { Scenario } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import { type Feedback, type Row, feedbackOf } from './feedback.ts';
import {
  ask,
  cards,
  compare,
  contestedFork,
  fork,
  library,
  messy,
  note,
  price,
  shift,
} from './fixture.ts';
import type { Given } from './grade.ts';
import { questionOf } from './question.ts';

const after = (scenario: Scenario, given: Given) => feedbackOf(scenario, given, library);
const rowsOf = ({ groups }: Feedback): Row[] => groups.flatMap(({ rows }) => rows);
const texts = (feedback: Feedback, label: string) =>
  rowsOf(feedback)
    .filter((row) => row.label === label)
    .map(({ text }) => text);
const labels = (feedback: Feedback) => feedback.groups.map(({ rows }) => rows.map((r) => r.label));
const titles = ({ groups }: Feedback) => groups.map(({ title }) => title);

describe('a right answer', () => {
  it('says why, what it costs and what would flip it, and no other answer’s case', () => {
    const feedback = after(fork, { picks: ['B'], reason: 'apart' });
    expect(feedback.result).toBe('right');
    expect(labels(feedback)).toEqual([
      ['You chose', 'Your reason', 'Also holds'],
      ['Why', 'What it costs', 'What would flip it'],
    ]);
    expect(texts(feedback, 'Why')).toEqual([fork.key.why]);
    expect(texts(feedback, 'What it costs')).toEqual([fork.key.cost]);
    expect(texts(feedback, 'What would flip it')).toEqual([fork.key.whatFlips]);
    expect(titles(feedback)).toEqual([undefined, undefined]);
  });

  it('names the accepted answers that were not chosen', () => {
    expect(texts(after(fork, { picks: ['B'], reason: 'apart' }), 'Also holds')).toEqual([
      'C. Event log',
    ]);
    expect(texts(after(fork, { picks: ['C'], reason: 'again' }), 'Also holds')).toEqual([]);
    expect(texts(after(price, { picks: ['order'] }), 'Also holds')).toEqual([
      'Knowing at once that the others have it',
    ]);
  });
});

describe('the reason', () => {
  const reasonOf = (option: string, reason: string) => {
    const feedback = after(fork, { picks: [option], reason });
    const sign = rowsOf(feedback).find(({ label }) => label === 'Your reason')?.sign;
    return [sign, ...texts(feedback, 'The reason that decides it')];
  };
  const [apart, again] = fork.reasons.map(({ text }) => text);

  it('of a right option is held against the key’s, which is told if it was another', () => {
    expect(reasonOf('B', 'apart')).toEqual(['right']);
    expect(reasonOf('B', 'again')).toEqual(['wrong', apart]);
  });

  it('of an accepted option is held against that option’s own', () => {
    expect(reasonOf('C', 'again')).toEqual(['right', apart]);
    expect(reasonOf('C', 'apart')).toEqual(['wrong', again]);
  });

  it('of a wrong option is held against the key’s', () => {
    expect(reasonOf('A', 'apart')).toEqual(['right']);
    expect(reasonOf('A', 'waits')).toEqual(['wrong', apart]);
  });
});

describe('the sign of the option', () => {
  it('is its own: the right option stays right next to a wrong reason', () => {
    const feedback = after(fork, { picks: ['B'], reason: 'again' });
    expect(feedback.result).toBe('partial');
    expect(feedback.groups[0]?.rows.slice(0, 2).map(({ sign }) => sign)).toEqual([
      'right',
      'wrong',
    ]);
  });
});

describe('another answer than the best', () => {
  it('that holds too makes its own case after the best one’s', () => {
    const feedback = after(fork, { picks: ['C'], reason: 'again' });
    const [own] = fork.key.accepted;
    expect(titles(feedback)).toEqual([undefined, 'The best answer: B. Queue', 'Your answer']);
    expect(texts(feedback, 'Why')).toEqual([fork.key.why, own?.why]);
    expect(texts(feedback, 'What it costs')).toEqual([fork.key.cost, own?.cost]);
    expect(texts(feedback, 'What would flip it')).toEqual([fork.key.whatFlips, own?.whatFlips]);
    expect(texts(after(price, { picks: ['now'] }), 'Why')).toEqual([
      price.key.why,
      price.key.accepted[0]?.why,
    ]);
  });

  it('that is a wrong option says when it would win', () => {
    const feedback = after(fork, { picks: ['A'], reason: 'waits' });
    expect(feedback.groups[0]?.rows[0]).toEqual({
      label: 'You chose',
      text: 'A. Direct call',
      sign: 'wrong',
    });
    expect(texts(feedback, 'When it would win')).toEqual(['The caller needs the answer now']);
  });

  it('that is a wrong choice is followed by the best one and why', () => {
    for (const [scenario, pick, best] of [
      [compare, 'fast', 'The work goes on while the other side is away'],
      [note, 'all', 'It has missed the first 2 days'],
      [shift, 'more', 'Much less suitable'],
    ] as const) {
      const feedback = after(scenario, { picks: [pick] });
      expect(titles(feedback)).toEqual([undefined, `The best answer: ${best}`]);
      expect(texts(feedback, 'Why')).toEqual([scenario.key.why]);
    }
  });
});

describe('a shift', () => {
  it('says what was said, how good it was, and why', () => {
    const feedback = after(shift, { picks: ['much-less'] });
    expect(feedback.groups).toEqual([
      { rows: [{ label: 'You said', text: 'Much less suitable', sign: 'right' }] },
      { rows: [{ label: 'Why', text: shift.key.why }] },
    ]);
    expect(rowsOf(after(shift, { picks: ['less'] }))[0]?.sign).toBe('partial');
  });
});

describe('a messy case', () => {
  const next = (pick: string) => {
    const rows = rowsOf(after(messy, { picks: [pick], cost: 'my cost' }));
    const at = rows.findIndex(({ label }) => label === 'The cost you named');
    return rows.slice(at, at + 2).map(({ text }) => text);
  };

  it('puts the learner’s cost next to the cost of the option they chose', () => {
    expect(next('B')).toEqual(['my cost', messy.key.cost]);
    expect(next('C')).toEqual(['my cost', messy.key.accepted[0]?.cost]);
    expect(next('A')).toEqual(['my cost', 'If one is down, both are']);
  });
});

describe('an ask card', () => {
  const feedback = after(ask, { picks: ['again', 'many'] });

  it('opens the best and the chosen questions, by worth, and folds the others', () => {
    const [open, why, others] = feedback.groups;
    expect(open?.rows.map(({ label, isYours }) => [label, isYours])).toEqual([
      ['Decides it', false],
      ['Changes a lot', true],
      ['Changes little', true],
    ]);
    expect(why?.rows).toEqual([{ label: 'Why', text: ask.key.why }]);
    expect(others).toMatchObject({ title: 'The other questions', isFolded: true });
    expect(others?.rows.map(({ label }) => label)).toEqual(['Changes nothing']);
  });

  it('opens both of the best when neither was chosen', () => {
    const [open] = after(ask, { picks: ['many', 'language'] }).groups;
    expect(open?.rows.map(({ label, isYours }) => [label, isYours])).toEqual([
      ['Decides it', false],
      ['Changes a lot', false],
      ['Changes little', true],
      ['Changes nothing', true],
    ]);
  });

  it('says of each question why it is worth that', () => {
    expect(feedback.groups[0]?.rows[0]?.detail).toBe('If so, only a direct call will do.');
    expect(feedback.groups[2]?.rows[0]?.detail).toBe('All four work with any.');
  });

  it('folds nothing when every question is a best or a chosen one', () => {
    const questions = ask.questions.map((question) => ({ ...question, worth: 2 }));
    expect(after({ ...ask, questions }, { picks: ['again', 'many'] }).groups).toHaveLength(2);
  });
});

describe('the marks in the scenario', () => {
  const marks = (scenario: Scenario, pick: string) => after(scenario, { picks: [pick] }).marks;

  it('on a fork are the words that decide it, with those of an accepted answer that was chosen', () => {
    expect(marks(fork, 'B')?.quotes).toEqual(fork.key.decidedBy);
    expect(marks(fork, 'A')?.quotes).toEqual(fork.key.decidedBy);
    expect(marks(fork, 'C')?.quotes).toEqual([...fork.key.decidedBy, '300 parcels a second']);
    expect(marks(fork, 'C')?.caption).not.toBe(marks(fork, 'B')?.caption);
  });

  it('on a messy case are its constraints, and other cards have none', () => {
    expect(marks(messy, 'A')?.quotes).toEqual(messy.constraints);
    expect(marks(price, 'now')).toBeUndefined();
  });
});

describe('every card', () => {
  it('says that experts split, and why, only where they do', () => {
    for (const scenario of cards) {
      const [first] = questionOf(scenario, library).items;
      const feedback = after(scenario, { picks: [first?.id ?? ''] });
      expect(feedback.contested, scenario.id).toBe(scenario.key.contested?.why);
    }
    expect(after(contestedFork, { picks: ['B'], reason: 'apart' }).contested).toBeTruthy();
  });

  it('names each of its sources once', () => {
    const { sources } = after(contestedFork, { picks: ['B'] });
    expect(sources.map(({ id }) => id)).toEqual(['fixture-docs', 'fixture-paper']);
  });

  it('about something fast-moving says when it was last checked', () => {
    expect(after(contestedFork, { picks: ['B'] }).checked).toBe('2026-12-01');
    expect(after(note, { picks: ['all'] }).checked).toBe('2026-11-30');
    expect(after(fork, { picks: ['B'] }).checked).toBeUndefined();
  });

  it('that points at nothing is refused, by the name of what is missing', () => {
    expect(() => feedbackOf(fork, { picks: ['B'] }, { ...library, sources: [] })).toThrow(
      'the content has no source "fixture-docs"',
    );
  });
});
