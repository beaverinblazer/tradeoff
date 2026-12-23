import type { Session } from '@tradeoff/content/schema';
import { cleanup, render, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { after, afterTheCourse, course, testCard, upToFinalTest } from '../decisions/fixture.ts';
import { ProgressStore } from '../progress/store.ts';
import type { Learner } from '../schedule/fixture.ts';
import { type History, emptyHistory, recordSession } from '../schedule/history.ts';
import { course as sessionCourse } from '../sessions/fixture.ts';
import { COACHING } from '../sessions/words.ts';
import { Growth, GrowthView } from './Growth.tsx';

const show = ({ history, day }: Learner, content = course) =>
  render(<GrowthView content={content} history={history} today={day} />).container.textContent;

describe('how far the course is', () => {
  it('says the unit, the episodes done and the decisions open', () => {
    const text = show(after('teach-1', 'teach-2'));
    expect(text).toContain('You are in unit 1: Scale and choosing.');
    expect(text).toContain('2 of 138 episodes');
    expect(text).toContain('2 of 82 decisions open');
  });

  it('before the final test it says that is next, not what the closing unit is called', () => {
    const text = show(upToFinalTest());
    expect(text).toContain('The final test is next.');
    expect(text).not.toContain('What the test asked');
    expect(text).toContain('82 of 82 decisions open');
    cleanup();
    const tested = upToFinalTest().answers(testCard('test-90', 90)).answers(testCard('test-1', 1));
    expect(show(tested)).toContain('You are in unit 20');
  });

  it('says when every episode is done, and then advises nothing about new ones', () => {
    const one = after(...course.episodes.map(({ id }) => id));
    for (let i = 1; i <= 20; i++) one.meets(i, `d-${i}-1`, 'wrong');
    const text = show(one);
    expect(text).toContain('You have done every episode.');
    expect(text).toContain('going on with the reviews is what helps');
    expect(text).not.toContain('leave new episodes');
    // The last unit was begun before this version had a final test: there is no result of it.
    expect(text).not.toContain('The first test and the final test');
  });

  it('counts a decision as settled when it waits 16 days or more, not when it opens', () => {
    const one = after('teach-1', 'teach-2');
    for (const [i, day] of ['2026-12-23', '2026-12-24', '2026-12-28'].entries()) {
      one.on(day).meets(1, `d-1-${i + 1}`);
    }
    const text = show(one);
    expect(text).toContain('2 of 82 decisions open');
    expect(text).toMatch(/decisions open1 settled/);
  });

  it('begins with the ring and the figures, then the units, and leaves out no part after them', () => {
    show(after('teach-1'));
    const titles = [...(document.querySelector('.glance')?.parentElement?.children ?? [])].map(
      (one) => one.querySelector('h1, h2, .title')?.textContent ?? one.className,
    );
    expect(titles).toEqual(['glance', 'The course', 'Is it working?', 'Keep a copy']);
  });

  it('has each unit as a bar with its number, and a named check where all of it is done', () => {
    const own = course.episodes.filter(({ unit }) => unit === 1).map(({ id }) => id);
    show(after(...own, 'teach-6'));
    const [first, second, third] = document.querySelectorAll('.units li');
    expect(first?.textContent).toBe('1. Scale and choosing ');
    expect(first?.querySelector('svg')?.getAttribute('aria-label')).toBe('Done');
    expect(first?.querySelector('.track > span')?.getAttribute('style')).toMatch(/width: 100%/);
    expect(second?.textContent).toMatch(/1 of \d+$/);
    expect(second?.classList.contains('begun')).toBe(true);
    expect(third?.textContent).toMatch(/0 of \d+$/);
  });

  it('the last unit has its name only after the final test', () => {
    const last = () => [...document.querySelectorAll('.units li')].at(-1)?.textContent;
    show(upToFinalTest());
    expect(last()).toMatch(/^20\. The last unit, after the final test/);
    cleanup();
    show(upToFinalTest().answers(testCard('test-90', 90)).answers(testCard('test-1', 1)));
    expect(last()).toMatch(/^20\. What the test asked/);
  });

  it('says so plainly when there is no course yet', () => {
    expect(show(after(), { ...course, episodes: [] })).toContain('There is no course here yet');
  });
});

it('what a clock far ahead dated counts for nothing before its day', () => {
  const one = after('teach-1').on('2027-06-01').does('teach-2');
  for (let i = 1; i <= 20; i++) one.meets(i, `d-${i}-1`);
  const text = show(one.on('2026-12-23'));
  expect(text).toContain('1 of 138 episodes');
  expect(text).toContain('1 day learned');
  expect(text).toContain('there are none yet');
});

describe('the days learned', () => {
  it('a streak says what it forgives', () => {
    const text = show(after('teach-1').on('2026-12-26').does('teach-2'));
    expect(text).toContain('2 days in a row2 days learned');
    expect(text).toContain('through a break of up to 3 days');
  });

  it('a long break is not scolded or counted, and the days learned stay', () => {
    const text = show(after('teach-1', 'teach-2').on('2027-03-01'));
    expect(text).toContain('1 day learned');
    expect(text).toContain('What you learned waits for you');
    expect(text).not.toMatch(/streak|in a row|miss|lost|broke/i);
  });

  it('nobody has learned yet on the first day', () => {
    expect(show(after())).toContain('Your first day starts with Today.');
  });
});

describe('whether it works', () => {
  it('has the three figures, each too early to say at first and without empty bars', () => {
    const text = show(after());
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(text.match(/Too early to say/g)).toHaveLength(3);
    expect(text).not.toContain('too few to say');
  });

  it('a figure without enough answers shows how many there are, and no percentage', () => {
    const text = show(after('teach-1').meets(1, 'd-1-1').on('2026-12-24').meets(1, 'd-1-2'));
    expect(text).toContain('Right2 answers, too few to say');
    expect(text).not.toMatch(/\d%/);
  });

  it('in the middle of the course, too many wrong reviews advise leaving new episodes', () => {
    const one = after('teach-1');
    for (let i = 1; i <= 20; i++) one.meets(i, `d-${i}-1`, 'wrong');
    expect(show(one)).toContain('it helps to leave new episodes for a few days');
  });
});

describe('the scores of the AI sessions', () => {
  const [mock] = sessionCourse.sessions.filter(({ kind }) => kind === 'mock-review');
  const [boss] = sessionCourse.sessions.filter(({ kind }) => kind === 'boss-fight');
  const withSessions = { ...course, sessions: sessionCourse.sessions };
  const scored = (
    log: History,
    session: Session | undefined,
    day: number,
    scores: number[],
    source: 'code' | 'self' = 'code',
  ) =>
    recordSession(log, session?.number ?? 0, [], new Date(2026, 11, day, 9), {
      scores,
      chat: 'claude',
      prompt: '1.2',
      source,
    });
  const showLog = (history: History) =>
    render(<GrowthView content={withSessions} history={history} today="2026-12-24" />).container
      .textContent;

  it('are not mentioned while there are none', () => {
    const text = show(after('teach-1').endsSession(1), withSessions);
    expect(text).not.toMatch(/AI session|of \d+ points|coaching/i);
  });

  it('stand in the order the sessions were done, as points and a bar, as coaching notes', () => {
    const log = scored(scored(emptyHistory(), mock, 23, [3, 3, 3, 3, 3]), boss, 22, [1, 2, 2, 1]);
    const text = showLog(log);
    expect(text).toContain(`Boss fight: ${boss?.title}, 22 December 20266 of 16 points`);
    expect(text).toContain(`Mock review: ${mock?.title}, 23 December 202615 of 20 points`);
    expect(text.indexOf('Boss fight')).toBeLessThan(text.indexOf('Mock review'));
    expect(text).toContain(COACHING);
    const bars = [...document.querySelectorAll<HTMLElement>('.track > span')].slice(-2);
    expect(bars.map(({ style }) => style.width)).toEqual(['37.5%', '75%']);
  });

  it('count a code pasted twice once, and say which the learner tapped in', () => {
    const twice = scored(scored(emptyHistory(), boss, 22, [1, 2, 2, 1]), boss, 23, [1, 2, 2, 1]);
    expect(showLog(twice).match(/of 16 points/g)).toHaveLength(1);
    expect(document.body.textContent).not.toContain('tapped in by you');
    cleanup();
    expect(showLog(scored(twice, boss, 23, [4, 2, 2, 1], 'self'))).toContain(
      '23 December 2026, tapped in by you9 of 16 points',
    );
  });

  it('are folded but for the last five, however many there are', () => {
    let log = emptyHistory();
    for (let day = 1; day <= 5; day++) log = scored(log, boss, day, [1, 2, 2, 1], 'self');
    showLog(log);
    expect(document.querySelector('details')).toBeNull();
    cleanup();
    for (let day = 6; day <= 12; day++) log = scored(log, boss, day, [1, 2, 2, 1], 'self');
    showLog(log);
    const folded = document.querySelector('details');
    expect(folded?.open).toBe(false);
    expect(folded?.querySelector('summary')?.textContent).toBe('7 earlier sessions');
    expect(folded?.textContent).toContain(', 7 December 2026');
    const all = document.body.textContent;
    expect(all.match(/of 16 points/g)).toHaveLength(12);
    expect(folded?.textContent).not.toContain(', 8 December 2026');
    expect(all).toContain(', 8 December 2026');
  });

  it('leave out a session that is no longer in the course, and one dated far ahead', () => {
    const gone = scored(emptyHistory(), undefined, 22, [1, 2, 2, 1]);
    expect(showLog(scored(gone, boss, 30, [1, 2, 2, 1]))).not.toMatch(/\d points/);
  });
});

describe('the questions of the final test with their answers', () => {
  const LATER = 'Once every episode is done, the progress screen also has the questions';
  const tested = () =>
    upToFinalTest().answers(testCard('test-90', 90)).answers(testCard('test-1', 1));
  const closing = () => course.episodes.filter(({ unit }) => unit === 20).map(({ id }) => id);
  const folded = () => [...document.querySelectorAll('.test-answers details.card')];

  it('stay closed after the final test, and it is said when they open', () => {
    const text = show(tested());
    expect(text).toContain(LATER);
    expect(text).not.toMatch(/The best answer|with the answers/);
    expect(folded()).toHaveLength(0);
  });

  it('stay closed until the last episode of the closing unit is done', () => {
    expect(show(tested().does(...closing().slice(0, -1)))).toContain(LATER);
    cleanup();
    expect(show(tested().does(...closing()))).not.toContain(LATER);
    expect(folded()).toHaveLength(2);
  });

  it('stay closed to an imported log that holds the closing unit and not the course before it', () => {
    const one = after(...closing())
      .answers(testCard('test-90', 90))
      .answers(testCard('test-1', 1));
    expect(show(one)).toContain(LATER);
    expect(folded()).toHaveLength(0);
  });

  it('are folded after the course, each with the learner’s answer, the best one and why', () => {
    const text = show(afterTheCourse());
    expect(text).toContain('2 questions of the final test, with the answers');
    expect(document.querySelector<HTMLDetailsElement>('.test-answers')?.open).toBe(false);
    const [taught, control] = folded().map((one) => one.textContent);
    expect(taught).toMatch(/Not right.*You chose.*Write-through.*Your reason/);
    expect(taught).toMatch(/The best answer: A\. Cache-aside.*Why/);
    expect(control).toMatch(/Right.*You chose.*Cache-aside.*Why/);
    expect(control).not.toMatch(/The best answer/);
    expect(document.querySelectorAll('.test-answers button.next')).toHaveLength(0);
  });

  it('answered before choices were saved, each says how good it was, and shows the best one', () => {
    show(tested().does(...closing()));
    const [taught] = folded().map((one) => one.textContent);
    expect(taught).toContain('Your answer was right. Which one it was is not saved');
    expect(taught).toMatch(/The best answer: A\. Cache-aside.*The reason that decides it.*Why/);
    expect(taught).not.toContain('You chose');
  });

  it('a choice that is no longer on the card is said to be gone', () => {
    const chosen = { ...testCard('test-90', 90), picks: ['Z'], reason: 'first' };
    show(
      upToFinalTest()
        .answers(chosen)
        .does(...closing()),
    );
    const control = folded()[1]?.textContent;
    expect(control).toContain('Your answer was right. The one you chose is no longer on the card.');
    expect(control).toContain('The best answer');
  });

  it('each names its domain while folded, for two may ask the same', () => {
    show(afterTheCourse());
    const summaries = folded().map((one) => one.querySelector('summary')?.textContent);
    expect(summaries[1]).toMatch(/control 90\? · FIXTURE 1$/);
  });

  it('a question that is new since the test is said to have no answer', () => {
    show(
      upToFinalTest()
        .answers(testCard('test-90', 90))
        .does(...closing()),
    );
    const [taught] = folded().map((one) => one.textContent);
    expect(taught).toContain('You did not answer this question.');
    expect(taught).toContain('The best answer');
  });

  it('a card that has changed since says that it would count differently', () => {
    const chosen = { ...testCard('test-90', 90), picks: ['A'], reason: 'first' };
    show(
      upToFinalTest()
        .answers(chosen, 'wrong')
        .does(...closing()),
    );
    const control = folded()[1]?.textContent;
    expect(control).toContain('Your answer was not right. The card has changed since');
  });
});

it('nothing is counted before the saved log is open', async () => {
  const store = new ProgressStore();
  render(<Growth store={store} content={course} />);
  expect(screen.getByText('Opening your progress…')).toBeTruthy();
  expect(screen.queryByText('days learned')).toBeNull();
  void store.load();
  await waitFor(() => {
    expect(screen.getByText('days learned')).toBeTruthy();
  });
  store.close();
});
