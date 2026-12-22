import type { Session } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { found } from '../cards/library.ts';
import { fixtureContent } from '../content/fixture.ts';
import { readSaved } from '../progress/database.ts';
import { ProgressStore } from '../progress/store.ts';
import { deckOf } from '../schedule/deck.ts';
import { emptyHistory, recordAnswer, recordEpisode, recordSession } from '../schedule/history.ts';
import { dayOf } from './day.ts';
import { DayRun } from './DayRun.tsx';
import type { Sessions } from './sessions.ts';
import { Today } from './Today.tsx';

const content = fixtureContent();
let store: ProgressStore;

const show = () => render(<App store={store} content={Promise.resolve(content)} />);
/** The app at a screen, with the log read; again after a cleanup it is as after a reload. */
async function open(hash = '#/today') {
  location.hash = hash;
  store = new ProgressStore();
  await store.load();
  show();
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => {
    expect(page()).not.toMatch(/Loading|One moment/);
  });
}
const reload = async () => {
  await store.record(emptyHistory());
  cleanup();
  store.close();
  await open(location.hash);
};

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
  cleanup();
  // All saved, or it would land in the next test's database.
  await store.record(emptyHistory());
  store.close();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  location.hash = '';
});

const page = () => document.body.textContent;
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const heading = () => document.querySelector('.card h2')?.textContent;
const hasFeedback = () => document.querySelector('.feedback') !== null;
const start = async (name: 'Start' | 'Go on' = 'Start') => {
  fireEvent.click(await screen.findByRole('button', { name }));
  await screen.findByRole('progressbar');
};

/** The tab that was left open is looked at again. */
async function nextMorning(day: number) {
  vi.setSystemTime(new Date(2026, 11, day, 9));
  await waitFor(() => {
    fireEvent(window, new Event('focus'));
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
  });
}
/** A log in which only these episodes are done, today. */
async function seed(...episodes: string[]) {
  const log = new ProgressStore();
  await log.load();
  await log.record(
    episodes.reduce((all, id) => recordEpisode(all, id, new Date()), emptyHistory()),
  );
  log.close();
}
/** The card on the screen, answered right. */
function plannedNow() {
  const { next } = dayOf(content, deckOf(content), store.state.history, new Date());
  if (!next || !('card' in next)) throw new Error('no card is next');
  return { ...next.card, result: 'right', confidence: 'high' } as const;
}

/** Gives any whole answer to what is asked, by the keyboard, and does not go on yet. */
function answerIt() {
  const number = document.querySelector('.typed input');
  if (number) fireEvent.input(number, { target: { value: '5' } });
  const part = document.querySelector('.canvas button');
  if (part && !document.querySelector('.choice')) fireEvent.click(part);
  for (const key of ['a', 'b', '1', '2']) press(key);
  press('m');
  if (!hasFeedback()) press('Enter');
}
/** Goes through everything that is left, up to Today. */
async function doTheRest() {
  for (let i = 0; i < 60 && screen.queryByRole('progressbar'); i += 1) {
    if (screen.queryByRole('button', { name: /Finish the episode/ })) press('Enter');
    else {
      answerIt();
      expect(hasFeedback(), page()).toBe(true);
      press('Enter');
    }
    // Leaving the day goes by the address, which takes a moment.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  }
  await waitFor(() => {
    expect(title()).toBe('Today');
  });
}

describe('a day', () => {
  it('is planned only once the log is read', async () => {
    location.hash = '#/today';
    store = new ProgressStore();
    show();
    await screen.findByText('One moment…');
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    cleanup();
    location.hash = '#/day';
    show();
    await screen.findByText('One moment…');
    expect(screen.queryByRole('progressbar')).toBeNull();
    await act(() => store.load());
    await screen.findByRole('progressbar');
  });

  it('says before it starts what it holds and about how long it takes', async () => {
    await open();
    expect(page()).toContain('Today takes about 7 minutes.');
    const parts = [...document.querySelectorAll('.parts li')].map((one) => one.textContent);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toContain('twelve o’clock');
    expect(parts[1]).toContain('2 cards');
  });

  it('is done from start to finish by keys, and again on the next days', async () => {
    await open();
    for (const day of [1, 2, 3, 4]) {
      await nextMorning(day);
      await start();
      await doTheRest();
      expect(page()).toContain('That’s it for today');
      expect(store.state.history.episodes).toHaveLength(day);
    }
    expect(new Set(store.state.history.episodes.map((one) => one.episode)).size).toBe(4);
    expect(store.state.history.answers.some((one) => one.part === 'review')).toBe(true);
  });

  it('keeps every answer at once, before Next', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    answerIt();
    await waitFor(async () => {
      expect((await readSaved()).lists.answers).toHaveLength(1);
    });
    expect(hasFeedback()).toBe(true);
  });

  it('shows the answer to a card again after a reload, until Next', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    const bar = () => document.querySelector('.bar')?.textContent;
    const [asked, before] = [heading(), bar()];
    answerIt();
    const answer = document.querySelector('.feedback')?.textContent;
    await reload();
    expect(document.querySelector('.feedback')?.textContent).toBe(answer);
    expect([heading(), bar()]).toEqual([asked, before]);
    expect(store.state.history.answers).toHaveLength(1);
    press('Enter');
    expect(hasFeedback()).toBe(false);
    await reload();
    expect(hasFeedback()).toBe(false);
    expect(store.state.history.answers).toHaveLength(1);
  });

  it('shows a kept answer on its own day only, and only while the log has it', async () => {
    // With no episode left, the same card would be the first one on the next day too.
    await seed(...content.episodes.map(({ id }) => id));
    await open('#/day');
    answerIt();
    const kept = localStorage.getItem('tradeoff-card') ?? '';
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await reload();
    expect(hasFeedback()).toBe(false);
    vi.setSystemTime(new Date(2026, 11, 1, 10));
    localStorage.setItem('tradeoff-card', kept.replace(/"at":"[^"]+"/, '"at":"another"'));
    await reload();
    expect(hasFeedback()).toBe(false);
  });

  it('records a card or an episode that another tab has ended meanwhile only once', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    const scenario = plannedNow();
    await store.record(recordAnswer(emptyHistory(), scenario, new Date()));
    answerIt();
    expect(hasFeedback()).toBe(true);
    expect(store.state.history.answers).toHaveLength(1);

    vi.setSystemTime(new Date(2026, 11, 2, 9));
    cleanup();
    store.close();
    await open('#/day');
    while (!document.querySelector('.bar')?.textContent.startsWith('Episode')) {
      answerIt();
      press('Enter');
    }
    await store.record(recordEpisode(emptyHistory(), 'fixture-weak-point', new Date()));
    for (let i = 0; i < 3; i += 1) {
      answerIt();
      press('Enter');
    }
    expect(store.state.history.episodes).toHaveLength(2);
  });

  it('that is over leads from its address to Today, where Start works the next morning', async () => {
    await open();
    await start();
    await doTheRest();
    // All saved, before the page is closed.
    await store.record(emptyHistory());
    cleanup();
    store.close();
    await open('#/day');
    await waitFor(() => {
      expect(location.hash).toBe('#/today');
      expect(page()).toContain('That’s it for today');
    });
    await nextMorning(2);
    await start();
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('that is over is not where Back leads', async () => {
    await open();
    await start();
    const screens = history.length;
    await doTheRest();
    expect(location.hash).toBe('#/today');
    expect(history.length).toBe(screens);
  });

  it('says at its end what was done, and no time that is not the learner’s', async () => {
    await open();
    await start();
    await doTheRest();
    expect(page()).toContain('You did:');
    expect(page()).not.toMatch(/minute/);
  });

  it('goes on after a reload where the learner was', async () => {
    await open();
    await start();
    answerIt();
    press('Enter');
    expect(page()).toContain('Step 1 of 4');
    await reload();
    expect(page()).toContain('Step 1 of 4');
    location.hash = '#/today';
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    await start();
    expect(page()).toContain('Step 1 of 4');
  });

  it('shows how far the learner is, inside an episode too', async () => {
    await open();
    await start();
    const bar = () => screen.getByRole<HTMLProgressElement>('progressbar');
    // In seconds, as the time next to it: the episode is 360 of them, the two new cards 30.
    expect([bar().value, bar().max]).toEqual([0, 390]);
    answerIt();
    press('Enter');
    expect([bar().value, bar().max]).toEqual([90, 390]);
    expect(page()).toContain('about 5 minutes left');
  });

  it('that crosses midnight stops at Today, and starts no other day by itself', async () => {
    await open();
    await start();
    vi.setSystemTime(new Date(2026, 11, 2, 0, 5));
    for (let i = 0; i < 4 && !screen.queryByRole('button', { name: /Finish/ }); i += 1) {
      answerIt();
      press('Enter');
    }
    press('Enter');
    await waitFor(() => {
      expect(location.hash).toBe('#/today');
    });
  });

  it('never scolds, however long the learner was away', async () => {
    store = new ProgressStore();
    await store.load();
    await store.record(recordEpisode(emptyHistory(), 'fixture-lunch', new Date(2026, 8, 1)));
    store.close();
    await open();
    expect(page()).toContain('Today takes');
    expect(page()).not.toMatch(/miss|late\b|overdue|behind|streak|away|lost|days ago/i);
  });
});

describe('the AI session that is due', () => {
  const session: Session = found(content.sessions[0], 'session');
  const sessions: Sessions = {
    due: (_, history) => (history.sessions.length === 0 ? session : undefined),
    Screen: ({ session: { number }, store: log, onNext }) => (
      <button
        type="button"
        onClick={() => {
          void log.record(recordSession(emptyHistory(), number, [], new Date()));
          onNext();
        }}
      >
        Session {number}
      </button>
    ),
  };

  it('has its own screen in the day, in the place of the episode', async () => {
    store = new ProgressStore();
    await store.load();
    const { unmount } = render(<Today content={content} store={store} sessions={sessions} />);
    expect(page()).toContain('about 15 minutes');
    expect(page()).not.toContain('twelve o’clock');
    unmount();
    location.hash = '#/day';
    render(<DayRun content={content} store={store} sessions={sessions} />);
    expect(title()).toBe('AI session');
    fireEvent.click(screen.getByRole('button', { name: 'Session 1' }));
    await waitFor(() => {
      expect(location.hash).toBe('#/today');
    });
    expect(store.state.history.sessions).toHaveLength(1);
  });
});
