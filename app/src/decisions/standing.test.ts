// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Learner } from '../schedule/fixture.ts';
import {
  CONTROLS,
  FULLEST,
  LATE_NOTE,
  PLAIN,
  after,
  course,
  testCard,
  upToFinalTest,
} from './fixture.ts';
import { standingOf, whenItComes } from './standing.ts';

const standing = ({ history, day }: Learner, content = course) => standingOf(content, history, day);
const listedOf = (one: Learner, number: number, content = course) => {
  const found = standing(one, content).listed.find(({ decision }) => decision.number === number);
  if (!found) throw new Error(`decision ${number} is not listed`);
  return found;
};
const tested = () =>
  upToFinalTest().answers(testCard('test-90', 90)).answers(testCard('test-1', FULLEST));

it('a decision is open once its episodes are done, and no other is', () => {
  const open = standing(after('teach-1')).listed.filter(({ isOpen }) => isOpen);
  expect(open.map(({ decision }) => decision.number)).toEqual([FULLEST]);
});

it('a decision whose ladder is taught in two episodes opens with the last of them', () => {
  const [first, second] = course.episodes;
  if (!first || !second) throw new Error('no episodes');
  const content = {
    ...course,
    episodes: [first, { ...second, id: 'more', ladder: first.ladder }, ...course.episodes.slice(2)],
  };
  expect(listedOf(after('teach-1'), FULLEST, content)).toMatchObject({
    isOpen: false,
    episodesLeft: 1,
  });
  expect(listedOf(after('teach-1', 'more'), FULLEST, content).isOpen).toBe(true);
});

it('an episode on a clock that was far ahead opens nothing before its day', () => {
  const { history } = after('teach-1');
  expect(standingOf(course, history, '2026-11-01').listed.some(({ isOpen }) => isOpen)).toBe(false);
});

it('a decision not open yet says its unit and how many episodes away it is', () => {
  expect(whenItComes(listedOf(after('teach-1'), PLAIN))).toBe(
    'It comes in unit 1, Scale and choosing, with your next episode.',
  );
  expect(whenItComes(listedOf(after('teach-1'), 3))).toBe(
    'It comes in unit 1, Scale and choosing, 2 episodes from now.',
  );
});

it('a decision no episode teaches yet says its unit alone', () => {
  const content = { ...course, episodes: [] };
  expect(whenItComes(listedOf(after(), PLAIN, content))).toBe(
    'It comes in unit 1, Scale and choosing.',
  );
});

it('decisions are listed by unit, whatever order the files come in', () => {
  const { listed } = standing(after(), { ...course, decisions: [...course.decisions].reverse() });
  const units = listed.map(({ unit }) => unit.number);
  expect(units).toEqual([...units].sort((a, b) => a - b));
  expect(listed).toHaveLength(82);
});

it('a control is not listed before the final test is done, however far the course is', () => {
  const numbers = (one: Learner) => standing(one).listed.map(({ decision }) => decision.number);
  const isNamed = (one: Learner) => numbers(one).some((number) => CONTROLS.includes(number));
  expect(isNamed(after())).toBe(false);
  expect(isNamed(upToFinalTest())).toBe(false);
  expect(isNamed(upToFinalTest().answers(testCard('test-90', 90)))).toBe(false);
  expect(numbers(tested())).toEqual(expect.arrayContaining(CONTROLS));
});

it('after the final test a control is listed, and opens with its own episode', () => {
  expect(listedOf(tested(), 90)).toMatchObject({ isOpen: false, episodesLeft: 1 });
  expect(listedOf(tested().does('teach-90'), 90).isOpen).toBe(true);
});

it('a decision is settled from the 16-day interval on', () => {
  const one = after('teach-1');
  for (const [i, day] of ['2026-12-23', '2026-12-24', '2026-12-27'].entries()) {
    one.on(day).meets(FULLEST, `d-1-${i + 1}`);
  }
  expect(listedOf(one, FULLEST).isSettled).toBe(false);
  expect(listedOf(one.on('2027-01-03').meets(FULLEST, 'd-1-4'), FULLEST).isSettled).toBe(true);
});

describe('a concept note', () => {
  const late = course.notes.find(({ title }) => title === LATE_NOTE);
  if (!late) throw new Error('no late note');
  /** The note, serving a taught decision and a control, shown by these episodes alone. */
  const shared = { ...late, id: 'shared', decisions: [FULLEST, 90] };
  const shownBy = (...ids: string[]) => ({
    ...course,
    episodes: course.episodes.map((episode) =>
      ids.includes(episode.id) ? { ...episode, notes: ['shared'] } : episode,
    ),
  });

  it('is met once an episode that shows it is done, or when no episode does', () => {
    expect(standing(after('teach-1')).noteState(late)).toBe('later');
    expect(standing(after('teach-1', 'teach-30')).noteState(late)).toBe('met');
    expect(standing(after('teach-1')).noteState({ ...late, id: 'shown-by-none' })).toBe('met');
  });

  it('that only the closing unit shows is not even named before the final test is done', () => {
    const content = shownBy('teach-90', 'teach-91');
    expect(standing(after('teach-1'), content).noteState(shared)).toBe('unnamed');
    expect(standing(upToFinalTest(), content).noteState(shared)).toBe('unnamed');
    expect(standing(tested(), content).noteState(shared)).toBe('later');
    expect(standing(tested().does('teach-90'), content).noteState(shared)).toBe('met');
  });

  it('of a control that no episode shows is not named before the final test either', () => {
    expect(standing(after('teach-1')).noteState(shared)).toBe('unnamed');
    expect(standing(tested()).noteState(shared)).toBe('met');
  });

  it('that an earlier episode shows too is named as any other', () => {
    const content = shownBy('teach-30', 'teach-90');
    expect(standing(after('teach-1'), content).noteState(shared)).toBe('later');
  });
});
