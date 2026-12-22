// @vitest-environment node
import { expect, it } from 'vitest';
import { found } from '../cards/library.ts';
import { Learner, deckWith, episode, scenario, session } from '../schedule/fixture.ts';
import { course } from './fixture.ts';
import { placeOf, putOffWords } from './place.ts';

const START = '2026-12-22';
const NEXT = '2026-12-23';
const boss = found(
  course.sessions.find(({ kind }) => kind === 'boss-fight'),
  'boss fight',
);

/** What putting off session 1 is said to lead to, the day after these episodes. */
function said(sessions: ReturnType<typeof session>[], done: string[], isTested = true) {
  const deck = deckWith({
    scenarios: [scenario('asked', 1)],
    episodes: [episode('one', 1), episode('two', 2), episode('last', 1, undefined, 3)],
    sessions,
    ...(isTested && {
      course: {
        units: [
          { number: 1, title: 'FIXTURE: first', kind: 'normal' },
          { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
        ],
        tests: { weekZero: [], final: ['asked'] },
      },
    }),
  });
  const { history } = new Learner(deck, START).does(...done);
  return putOffWords(boss, placeOf(1, deck, history, NEXT, {}));
}

it('putting off a session names the episode only where an episode comes next', () => {
  expect(said([session(1, 'one')], ['one'])).toContain('go on with the next episode.');
});

it('putting off the session before the final test names the final test', () => {
  const words = said([session(1, 'two')], ['one', 'two']);
  expect(words).toContain('go on with the final test.');
  expect(words).not.toContain('episode');
});

it('putting off one of two sessions that wait names the other', () => {
  const two = [session(1, 'one'), session(2, 'one')];
  expect(said(two, ['one'])).toContain('go on with another AI session.');
});

it('putting off a session with nothing after it leads back to the day', () => {
  expect(said([session(1, 'last')], ['one', 'two', 'last'], false)).toContain(
    'go on with your day.',
  );
});
