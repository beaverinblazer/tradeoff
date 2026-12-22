// @vitest-environment node
import { Episode, type Exercise, Ladder } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import type { Feedback } from '../cards/feedback.ts';
import { found } from '../cards/library.ts';
import { fixtureContent } from '../content/fixture.ts';
import {
  answersAt,
  exerciseFeedback,
  exerciseQuestion,
  marksOf,
  partName,
  partsOf,
  stepFeedback,
  stepQuestion,
  stillFits,
  tappable,
} from './parts.ts';

const content = fixtureContent();
const episode = (id: string) =>
  found(
    content.episodes.find((one) => one.id === `fixture-${id}`),
    id,
  );
const lunch = episode('lunch');
const weakPoint = episode('weak-point');
const busiest = episode('busy-second');
const outage = episode('outage');
const [company] = content.diagrams;
const rows = ({ groups }: Feedback) => groups.flatMap((group) => group.rows);
const text = (feedback: Feedback, label: string) =>
  rows(feedback).find((row) => row.label === label)?.text;

const steps = (of: Episode) =>
  partsOf(of, content).flatMap((part) => (part.is === 'step' ? part : []));
const step = (of: Episode, i: number) => found(steps(of)[i], 'step');

describe('the parts of an episode', () => {
  it('are the exercise, then each of its ladder steps, then the notes', () => {
    expect(partsOf(lunch, content).map(({ is }) => is)).toEqual([
      'exercise',
      'step',
      'step',
      'notes',
    ]);
    expect(steps(weakPoint).map((one) => one.step)).toEqual([3, 4]);
    expect(partsOf(episode('short'), content)).toEqual([{ is: 'exercise' }]);
  });
});

describe('grading an exercise', () => {
  const result = (of: Episode, picks: string[], more = {}) =>
    exerciseFeedback(of, { picks, ...more }, content).result;

  it('a fork takes the choice and its reason, as a card does', () => {
    expect(result(lunch, ['keep-longer'], { reason: 'crowd' })).toBe('right');
    expect(result(lunch, ['keep-longer'], { reason: 'cheap' })).toBe('partial');
    expect(result(lunch, ['more-servers'], { reason: 'cheap' })).toBe('partial');
    expect(result(lunch, ['no-cache'], { reason: 'crowd' })).toBe('wrong');
  });

  it('a flaw takes the part that was tapped, and names parts in words', () => {
    expect(result(weakPoint, ['payment-provider'])).toBe('right');
    expect(result(weakPoint, ['server-payment-provider'])).toBe('partial');
    const wrong = exerciseFeedback(weakPoint, { picks: ['app-server'] }, content);
    expect(wrong.result).toBe('wrong');
    expect(text(wrong, 'You chose')).toBe('App to Server: places an order');
  });

  it('an estimate is right within its range, ends included, and says how it misses', () => {
    const said = (number: string) => {
      const feedback = exerciseFeedback(busiest, { picks: [], number }, content);
      return [feedback.result, rows(feedback)[0]?.detail];
    };
    expect(said('60k')).toEqual(['right', undefined]);
    expect(said('100 000')).toEqual(['right', undefined]);
    expect(said('59,999')).toEqual(['wrong', 'Too low']);
    expect(said('1 million')).toEqual(['wrong', 'Too high']);
    const feedback = exerciseFeedback(busiest, { picks: [], number: '80k' }, content);
    expect(text(feedback, 'What counts as right')).toBe('60,000 to 100,000 requests a second');
  });

  it('an outage has one cause, and the real report behind it', () => {
    const feedback = exerciseFeedback(outage, { picks: ['disk'] }, content);
    expect(feedback.result).toBe('wrong');
    expect(feedback.sourcesTitle).toBe('The real report');
    expect(feedback.sources.map(({ id }) => id)).toEqual(['fixture-postmortem']);
    expect(result(outage, ['links'])).toBe('right');
  });

  it('says why experts split, where the key does', () => {
    const { exercise } = lunch;
    if (exercise.kind !== 'fork') throw new Error('not a fork');
    const contested = {
      ...lunch,
      exercise: { ...exercise, key: { ...exercise.key, contested: { why: 'Some would not.' } } },
    };
    const given = { picks: ['no-cache'], reason: 'crowd' };
    expect(exerciseFeedback(contested, given, content).contested).toBe('Some would not.');
    expect(exerciseFeedback(lunch, given, content).contested).toBeUndefined();
  });
});

describe('what an exercise asks', () => {
  it('mixes the choices, so that their place in the file says nothing', () => {
    const mixed = Array.from({ length: 12 }, (_, i) =>
      exerciseQuestion({ ...outage, id: `fixture-${i}` })
        .items.map(({ id }) => id)
        .join(),
    );
    expect(new Set(mixed).size).toBeGreaterThan(2);
  });

  it('two choices about one part of the diagram are two choices, and a tap there means both', () => {
    const { exercise } = lunch;
    expect(answersAt(exercise, 'menu-cache')).toEqual(['keep-longer', 'no-cache']);
    expect(answersAt(exercise, 'server')).toEqual(['more-servers']);
    const texts = exerciseQuestion(lunch).items.map((item) => item.text);
    expect(new Set(texts).size).toBe(4);
  });

  it('a flaw can be any part that is there at the step, a fork only what its choices name', () => {
    const diagram = found(company, 'diagram');
    expect(tappable(weakPoint, diagram)).toEqual(
      expect.arrayContaining(['payment-provider', 'app-server', 'app']),
    );
    expect(tappable(weakPoint, diagram)).not.toContain('kitchen');
    expect([...new Set(tappable(lunch, diagram))].sort()).toEqual(['menu-cache', 'server']);
    expect(partName(diagram, 'menu-cache')).toBe('Menu cache');
  });
});

describe('the marks on the diagram', () => {
  const marks = (exercise: Exercise, pick: string, isAnswered: boolean) =>
    marksOf(exercise, { picks: [pick] }, isAnswered);

  it('show only the learner’s own part before the answer', () => {
    expect(marks(lunch.exercise, 'more-servers', false)).toEqual({ server: 'selected' });
    expect(marksOf(weakPoint.exercise, { picks: [] }, false)).toEqual({});
  });

  it('show after it the best part, and the learner’s own as wrong only if it earns nothing', () => {
    expect(marks(weakPoint.exercise, 'app', true)).toEqual({
      'payment-provider': 'right',
      app: 'wrong',
    });
    expect(marks(lunch.exercise, 'more-servers', true)).toEqual({
      'menu-cache': 'right',
      server: 'selected',
    });
    expect(marks(weakPoint.exercise, 'payment-provider', true)).toEqual({
      'payment-provider': 'right',
    });
  });

  it('call a part neither right nor wrong when another answer about it was best', () => {
    expect(marks(lunch.exercise, 'no-cache', true)).toEqual({ 'menu-cache': 'selected' });
  });
});

describe('a ladder step', () => {
  it('is asked as a what-if, with only the steps before it told', () => {
    const question = stepQuestion(step(weakPoint, 0));
    expect(question.about).toBe('The review asks: and what if…? · Step 3 of 4');
    expect(question.soFar?.map(({ best }) => best)).toEqual(['A. Direct call', 'B. Queue']);
    expect(question.fact?.text).toContain('read last month’s orders');
    expect(JSON.stringify(question)).not.toContain('without being announced');
  });

  it('says why, the price, and when a wrong option would win', () => {
    const feedback = stepFeedback(step(lunch, 0), { picks: ['B'] }, content);
    expect(feedback.result).toBe('wrong');
    expect(text(feedback, 'What it costs')).toBe('If the kitchen is down, the order fails.');
    expect(text(feedback, 'When it would win')).toBe('Nobody waits for the answer');
    expect(stepFeedback(step(lunch, 0), { picks: ['A'] }, content).result).toBe('right');
  });

  it('on which experts split calls no other option plainly wrong', () => {
    const feedback = stepFeedback(step(weakPoint, 0), { picks: ['B'] }, content);
    expect(feedback.contested).toContain('warehouse');
    expect(feedback.result).toBe('partial');
    expect(rows(feedback)[0]?.sign).toBe('partial');
  });

  it('shows when fast-moving content was last checked', () => {
    const feedback = stepFeedback(step(busiest, 0), { picks: ['A'] }, content);
    expect(feedback.checked).toBe('2026-12-01');
  });

  it('a ladder with a missing step is said, not shown empty', () => {
    const { ladder, ...part } = step(lunch, 0);
    const short = Ladder.parse({ ...ladder, steps: ladder.steps.slice(0, 2) });
    expect(() => stepQuestion({ ...part, ladder: short, step: 3 })).toThrow(/step 3/);
  });
});

describe('an answer kept from before', () => {
  it('fits only while its choices are still there and it is whole', () => {
    const question = exerciseQuestion(lunch);
    expect(stillFits(question, { picks: ['no-cache'], reason: 'crowd' }, [])).toBe(true);
    expect(stillFits(question, { picks: ['gone'], reason: 'crowd' }, [])).toBe(false);
    expect(stillFits(question, { picks: ['no-cache'], reason: 'gone' }, [])).toBe(false);
    expect(stillFits(question, { picks: ['no-cache'] }, [])).toBe(false);
    expect(stillFits(exerciseQuestion(weakPoint), { picks: ['app'] }, ['app'])).toBe(true);
    expect(stillFits(exerciseQuestion(weakPoint), { picks: ['app'] }, ['server'])).toBe(false);
  });
});
