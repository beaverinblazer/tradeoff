import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { fixtureContent } from '../content/fixture.ts';
import { ProgressStore } from '../progress/store.ts';
import {
  type History,
  type Part,
  emptyHistory,
  recordAnswer,
  recordEpisode,
} from '../schedule/history.ts';
import { whatItAsks } from './Offers.tsx';

const content = fixtureContent();
const QUESTIONS = content.course.tests.weekZero;
const CONTROL_UNIT = content.course.units.at(-1)?.number ?? 0;
const BEFORE_LAST = content.episodes.filter(({ unit }) => unit !== CONTROL_UNIT);
/** An episode with no decision's ladder. */
const TEACHES_NOTHING = 'fixture-outage';
let store: ProgressStore;

const page = () => document.body.textContent;
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const answersIn = (part: Part) =>
  store.state.history.answers.filter((answer) => answer.part === part);

/** The app at a screen, with the log read, as after a reload. */
async function open(hash = '#/today', its = content) {
  location.hash = hash;
  store = new ProgressStore();
  await store.load();
  render(<App store={store} content={Promise.resolve(its)} />);
  await waitFor(() => {
    expect(page()).not.toMatch(/Loading|One moment/);
  });
}
async function close() {
  cleanup();
  await store.record(emptyHistory());
  store.close();
}
async function goTo(hash: string) {
  location.hash = hash;
  await waitFor(() => {
    expect(page()).not.toMatch(/Loading|One moment/);
    expect(routeShown()).toBe(true);
  });
  function routeShown() {
    return hash.startsWith('#/test') ? /test/i.test(title()) : title() === 'Today';
  }
}
/** Puts a log in the browser before the app opens. */
async function seed(log: History) {
  const own = new ProgressStore();
  await own.load();
  await own.record(log);
  own.close();
}
const course = (upTo = BEFORE_LAST, day = new Date(2026, 11, 1, 8)) =>
  upTo.reduce((log, { id }) => recordEpisode(log, id, day), emptyHistory());

/** Picks an answer by the keys, and says how sure. */
function answerIt() {
  for (const key of ['a', '1']) press(key);
  press('m');
}
/** Answers questions, each with Next. */
function answers(count: number) {
  for (let i = 0; i < count; i++) {
    answerIt();
    press('Enter');
  }
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('scrollTo', () => undefined);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
  Element.prototype.scrollIntoView = () => undefined;
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 9) });
});
afterEach(async () => {
  await close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  location.hash = '';
});

describe('the offer of the first test', () => {
  const OFFER = 'Before you start: a first test';

  it('says before the first episode what it is for and how long it takes', async () => {
    await open();
    expect(screen.getByRole('heading', { name: OFFER })).toBeTruthy();
    expect(page()).toContain('see how far you have come');
    expect(page()).toContain('7 questions, about 7 minutes');
    fireEvent.click(screen.getByRole('link', { name: 'Take the first test' }));
    await waitFor(() => {
      expect(title()).toBe('First test: question 1 of 7');
    });
  });

  it('never says that some questions are on what the course leaves out', async () => {
    await open();
    expect(page()).not.toMatch(/control|never mention|not mention|left out|untaught/i);
    await goTo('#/test/first');
    answers(QUESTIONS.length);
    expect(page()).not.toMatch(/control|never mention|not mention|left out|untaught/i);
  });

  it('put off, it is one small card with a way in, also after a reload', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    const line = () => screen.getByRole('link', { name: 'Take it: 7 questions' });
    const card = line().closest('.test-line.panel');
    expect(card?.contains(document.activeElement)).toBe(true);
    // Its ways are buttons like everywhere else.
    expect(card?.querySelectorAll('.actions > .button')).toHaveLength(2);
    await close();
    await open();
    expect(screen.queryByRole('heading', { name: OFFER })).toBeNull();
    fireEvent.click(line());
    await waitFor(() => {
      expect(title()).toContain('question 1');
    });
  });

  it('skipped for good, it can be taken back at once, and later there is not a word of it', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Skip it for good' }));
    expect(page()).toContain('Skipped for good');
    expect(page()).toContain('but not how far you have come');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('link', { name: /Take it/ })).toBeTruthy();
    localStorage.setItem('tradeoff-first-test', '"never"');
    for (const day of [1, 2, 5]) {
      vi.setSystemTime(new Date(2026, 11, day, 9));
      await close();
      await open();
      expect(page()).not.toMatch(/first test|skipped/i);
    }
  });

  it('put off, it can still be skipped for good', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip it for good' }));
    expect(document.activeElement?.textContent).toContain('Skipped for good');
    await close();
    await open();
    expect(page()).not.toMatch(/first test|skipped/i);
  });

  it('skipped after some answers, it says that those will still be compared', async () => {
    await open('#/test/first');
    answers(4);
    await goTo('#/today');
    fireEvent.click(screen.getByRole('button', { name: 'Skip it for good' }));
    expect(page()).toContain('compare it with the 4 questions you answered here');
    expect(page()).not.toContain('not how far you have come');
  });

  it('is only one line once the course has begun, and gone after the first week', async () => {
    await seed(course(BEFORE_LAST.filter(({ id }) => id === TEACHES_NOTHING)));
    await open();
    expect(screen.queryByRole('heading', { name: OFFER })).toBeNull();
    expect(screen.getByRole('link', { name: /Take it/ })).toBeTruthy();
    vi.setSystemTime(new Date(2026, 11, 8, 9));
    await close();
    await open();
    expect(page()).not.toMatch(/first test/i);
    await goTo('#/test/first');
    expect(page()).toContain('The first test is not open');
  });

  it('the day can be started without a word on it', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await waitFor(() => {
      expect(title()).toMatch(/^Episode/);
    });
  });
});

describe('a test that is half done', () => {
  const card = () => document.querySelector<HTMLElement>('.hero');
  const mains = () =>
    [...document.querySelectorAll('.button.main')].map((one) => one.textContent.trim());
  const width = () => card()?.querySelector('.track > span')?.getAttribute('style');

  it('is the blue card, with how much of it is done, and the day can still be started', async () => {
    await open('#/test/first');
    answers(3);
    await goTo('#/today');
    expect(card()?.querySelector('h2')?.textContent).toBe('The first test: 3 of 7 done');
    expect(width()).toMatch(/^width: 42\.8/);
    expect(mains()).toEqual(['Go on with the test']);
    expect(page()).not.toContain('Welcome');
    fireEvent.click(screen.getByRole('button', { name: 'Start the day' }));
    await waitFor(() => {
      expect(title()).toMatch(/^Episode/);
    });
  });

  it('put off, it gives the blue card back to the day, and says in its line how far it is', async () => {
    await open('#/test/first');
    answers(3);
    await goTo('#/today');
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(card()?.textContent).toContain('Welcome');
    const line = document.querySelector('.test-line');
    expect(line?.textContent).toContain('3 of 7 done');
    expect(line?.contains(document.activeElement)).toBe(true);
    expect(mains()).toEqual(['Start']);
  });

  it('put off before it was begun, it leads all the same, as beginning it ended that', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    fireEvent.click(screen.getByRole('link', { name: /Take it/ }));
    await waitFor(() => {
      expect(title()).toContain('question 1');
    });
    answers(3);
    await goTo('#/today');
    expect(card()?.querySelector('h2')?.textContent).toBe('The first test: 3 of 7 done');
    expect(mains()).toEqual(['Go on with the test']);
  });

  it('skipped for good, it stays so, also when it is opened by its address and answered', async () => {
    localStorage.setItem('tradeoff-first-test', '"never"');
    await open('#/test/first');
    answers(3);
    await goTo('#/today');
    expect(page()).not.toMatch(/first test/i);
  });

  it('stands beside the day once that is begun, which is half done as well', async () => {
    await open('#/test/first');
    answers(3);
    await goTo('#/today');
    fireEvent.click(screen.getByRole('button', { name: 'Start the day' }));
    await waitFor(() => {
      expect(title()).toMatch(/^Episode/);
    });
    answerIt();
    press('Enter');
    await goTo('#/today');
    expect(card()?.textContent).toMatch(/\d of \d parts done/);
    expect(document.querySelector('.offer')?.textContent).toContain('The first test: 3 of 7 done');
    expect(mains()).toEqual(['Go on']);
  });

  it('is the blue card for the final test too, also on a day with reviews', async () => {
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-02' } }));
    await seed(course());
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/test/final');
    answers(2);
    await goTo('#/today');
    expect(card()?.querySelector('h2')?.textContent).toBe('The final test: 2 of 7 done');
    expect(width()).toMatch(/^width: 28\.5/);
    expect(mains()).toEqual(['Go on with the final test']);
    expect(screen.getByRole('button', { name: 'Start the day' })).toBeTruthy();
  });
});

describe('a test', () => {
  it('shows no answer, only that it is in, and saves each as the test’s own', async () => {
    await open('#/test/first');
    const asked = new Set<string | null | undefined>();
    for (let i = 0; i < QUESTIONS.length; i++) {
      asked.add(document.querySelector('.scene')?.textContent);
      answerIt();
      expect(document.querySelector('.feedback h3')?.textContent).toBe('Your answer is in');
      expect(page()).not.toMatch(/Right|Wrong|Partly|Ask why|Source/);
      expect(document.querySelector('mark')).toBeNull();
      // The kinds have names that nobody knows before the course.
      expect(document.querySelector('.about')?.textContent).not.toMatch(/Fork|Shift|Price/);
      expect(document.querySelector('.about')?.textContent).not.toBe('');
      expect(answersIn('week-zero-test')).toHaveLength(i + 1);
      expect(answersIn('week-zero-test').at(-1)?.picks?.length).toBeGreaterThan(0);
      press('Enter');
    }
    expect(title()).toBe('First test: done');
    expect(document.activeElement?.textContent).toBe('First test: done');
    expect(page()).not.toMatch(/\d of \d/);
    const { answers: all } = store.state.history;
    expect(all.map(({ scenario }) => scenario).sort()).toEqual([...QUESTIONS].sort());
    for (const { scenario, topic, card } of all) {
      expect(content.scenarios.find(({ id }) => id === scenario)).toMatchObject({
        decision: topic,
        card,
      });
    }
  });

  it('left halfway, it goes on with the answers given, after a reload too', async () => {
    await open('#/test/first');
    answers(3);
    answerIt();
    await close();
    await open('#/test/first');
    expect(title()).toBe('First test: question 5 of 7');
    await goTo('#/today');
    expect(page()).toContain('The first test: 4 of 7 done');
    expect(page()).toContain('3 questions, about 3 minutes');
    fireEvent.click(screen.getByRole('link', { name: 'Go on with the test' }));
    await waitFor(() => {
      expect(title()).toBe('First test: question 5 of 7');
    });
    answers(3);
    expect(title()).toBe('First test: done');
    expect(answersIn('week-zero-test')).toHaveLength(7);
  });

  it('begun before midnight on its last day, it can be ended', async () => {
    await seed(course(BEFORE_LAST.filter(({ id }) => id === TEACHES_NOTHING)));
    vi.setSystemTime(new Date(2026, 11, 7, 23, 59));
    await open('#/test/first');
    answers(1);
    vi.setSystemTime(new Date(2026, 11, 8, 0, 5));
    answers(6);
    expect(title()).toBe('First test: done');
    expect(answersIn('week-zero-test')).toHaveLength(7);
  });

  it('records a question that another tab has answered meanwhile once', async () => {
    await open('#/test/first');
    const other = QUESTIONS.reduce(
      (log, scenario) =>
        recordAnswer(
          log,
          {
            topic: 90,
            scenario,
            card: 'price',
            part: 'week-zero-test',
            result: 'right',
            confidence: 'low',
          },
          new Date(),
        ),
      emptyHistory(),
    );
    await store.record(other);
    answers(1);
    expect(answersIn('week-zero-test')).toHaveLength(7);
    expect(title()).toBe('First test: done');
  });

  it('is asked only once the log is read', async () => {
    location.hash = '#/test/first';
    store = new ProgressStore();
    render(<App store={store} content={Promise.resolve(content)} />);
    await screen.findByText('One moment…');
    expect(screen.getByRole('link', { name: 'Back to Today' })).toBeTruthy();
    expect(document.querySelector('.card')).toBeNull();
    await store.load();
    await waitFor(() => {
      expect(title()).toContain('question 1');
    });
  });
});

describe('the final test', () => {
  it('is not open before the capstone is done, also at its address', async () => {
    await seed(course(BEFORE_LAST.slice(0, -1)));
    await open();
    expect(page()).not.toMatch(/final test/i);
    await goTo('#/test/final');
    expect(page()).toContain('opens once you have done everything before the last unit');
    expect(document.querySelector('.card')).toBeNull();
  });

  it('comes after the capstone, shows both results at its end, and the answers after the last unit', async () => {
    await open('#/test/first');
    answers(QUESTIONS.length);
    await store.record(course(BEFORE_LAST, new Date(2026, 11, 1, 10)));
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await goTo('#/today');
    // The boss fight that waits comes first.
    expect(page()).not.toContain('The final test');
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-02' } }));
    await close();
    await open();
    expect(page()).toContain('It asks the same questions as the first test');
    expect(page()).not.toContain('Nothing is due today');
    location.hash = '#/progress';
    await screen.findByText('Is it working?');
    expect(page()).toContain('The final test is next.');
    expect(page()).not.toContain('The first test and the final test');
    await goTo('#/today');
    // The cards of the day come first, so there is one main button.
    expect([...document.querySelectorAll('.button.main')].map((one) => one.textContent)).toEqual([
      'Start',
    ]);
    fireEvent.click(screen.getByRole('link', { name: 'Start the final test' }));
    await waitFor(() => {
      expect(title()).toBe('Final test: question 1 of 7');
    });
    answers(QUESTIONS.length - 1);
    expect(page()).not.toContain('Decisions the course taught');
    answers(1);
    expect(title()).toBe('Final test: done');
    for (const words of ['Decisions the course taught', 'First test', 'of 2 right', 'of 5 right']) {
      expect(page()).toContain(words);
    }
    expect(page()).toContain(
      'Once every episode is done, the progress screen also has the questions',
    );
    location.hash = '#/progress';
    await screen.findByText('Is it working?');
    expect(page()).toContain('Decisions the course taught');
    expect(document.querySelector('.test-answers')).toBeNull();
    await store.record(course([...content.episodes], new Date(2026, 11, 2, 10)));
    await waitFor(() => {
      expect(document.querySelectorAll('.test-answers details.card')).toHaveLength(7);
    });
    expect(page()).not.toContain('You did not answer this question');
    expect(page()).not.toContain('is not saved');
  });

  it('opens the last unit', async () => {
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-01' } }));
    await seed(course());
    await open('#/test/final');
    answers(QUESTIONS.length);
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await goTo('#/today');
    expect(page()).toContain('Episode 3.1');
    expect(page()).not.toMatch(/final test/i);
  });

  it('on a day with nothing else, it is what there is to do', async () => {
    const kept = content.scenarios.filter(({ id }) => QUESTIONS.includes(id));
    await seed(course());
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', { ...content, scenarios: kept, sessions: [] });
    expect(document.querySelector('.hero h2')?.textContent).toBe('The final test');
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    expect(page()).not.toMatch(/Nothing is due|What comes next/);
    expect([...document.querySelectorAll('.button.main')].map((one) => one.textContent)).toEqual([
      'Start the final test',
    ]);
  });

  it('is there beside a mock review that nobody has touched', async () => {
    const [boss] = content.sessions;
    const last = BEFORE_LAST.at(-1)?.id;
    if (!boss || !last) throw new Error('the made-up course is too small');
    const mock = { ...boss, kind: 'mock-review' as const, checkpoint: 3, after: last };
    await seed(course());
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', { ...content, sessions: [mock] });
    expect(screen.getByRole('link', { name: 'To the mock review' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Start the final test' }));
    await waitFor(() => {
      expect(title()).toBe('Final test: question 1 of 7');
    });
  });

  it('stands before the last unit also for a learner who asks for one more episode', async () => {
    const kept = content.scenarios.filter(({ id }) => QUESTIONS.includes(id));
    await seed(course(BEFORE_LAST, new Date(2026, 11, 1, 8)));
    await open('#/today', { ...content, scenarios: kept, sessions: [] });
    expect(page()).toContain('That’s it for today');
    expect(screen.queryByRole('button', { name: 'One more episode' })).toBeNull();
    await goTo('#/test/final');
    answers(QUESTIONS.length);
    await goTo('#/today');
    expect(page()).toContain('next is Episode 3.1');
    expect(screen.getByRole('button', { name: 'One more episode' })).toBeTruthy();
  });

  it('left halfway, it keeps the answers, and the last unit stays closed', async () => {
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-01' } }));
    await seed(course());
    await open('#/test/final');
    answers(2);
    await close();
    await open();
    expect(page()).toContain('The final test: 2 of 7 done');
    expect(page()).not.toContain('Episode 3.1');
    fireEvent.click(screen.getByRole('link', { name: 'Go on with the final test' }));
    await waitFor(() => {
      expect(title()).toBe('Final test: question 3 of 7');
    });
  });

  it('promises the same questions only where they are, and else says how many are', async () => {
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-01' } }));
    await open('#/test/first');
    answers(1);
    await store.record(course(BEFORE_LAST, new Date(2026, 11, 1, 10)));
    await goTo('#/today');
    expect(page()).toContain(
      'It asks the 1 question you answered in the first test, and 6 others. The last unit opens',
    );
    expect(page()).not.toContain('the same questions');
  });

  it('promises to show how far they have come only to who meets enough questions again', () => {
    const promise = 'so you can see how far you have come';
    expect(whatItAsks(20, 0)).toContain(promise);
    expect(whatItAsks(10, 10)).toContain(promise);
    expect(whatItAsks(9, 11)).not.toContain(promise);
    expect(whatItAsks(0, 20)).not.toContain(promise);
  });

  it('without the first test it promises no comparison, and says at the end what is missing', async () => {
    localStorage.setItem('tradeoff-sessions', JSON.stringify({ putOff: { 1: '2026-12-01' } }));
    await seed(course());
    await open();
    expect(page()).not.toMatch(/same questions|how far you have come/);
    await goTo('#/test/final');
    answers(QUESTIONS.length);
    expect(page()).toContain('There is no first test to compare this with');
  });
});
