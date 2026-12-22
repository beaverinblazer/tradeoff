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
import { emptyHistory, recordAnswer, recordEpisode } from '../schedule/history.ts';
import { checkDigit } from '../sessions/code.ts';
import { changeMemo, readMemo } from '../sessions/memo.ts';
import { dayOf } from './day.ts';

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
  changeMemo({ chat: undefined, putOff: {}, asked: undefined, defend: undefined });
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
    const did = document.querySelector('section ul')?.textContent;
    expect(did).toContain('2 cards on new decisions');
    expect(did).not.toMatch(/minute/);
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

const UNIT = ['fixture-lunch', 'fixture-weak-point', 'fixture-busy-second', 'fixture-outage'];

describe('one more episode', () => {
  const more = () => screen.getByRole('button', { name: 'One more episode' });
  /** The first day done, and the next episode asked for. */
  async function askForMore() {
    await open();
    await start();
    await doTheRest();
    fireEvent.click(more());
    await screen.findByRole('progressbar');
    expect(title()).toBe('Episode 1.2');
  }

  it('is offered when the day is done, and never on the way there', async () => {
    await open();
    expect(screen.queryByRole('button', { name: 'One more episode' })).toBeNull();
    await start();
    await doTheRest();
    expect(page()).toContain('That’s it for today');
    expect(page()).toContain('If you want to go on now, next is Episode 1.2');
    // An offer, not the button of the day.
    expect(more().classList.contains('main')).toBe(false);
  });

  it('comes at once with what it opens, and then the next one is on offer', async () => {
    await askForMore();
    await doTheRest();
    expect(store.state.history.episodes).toHaveLength(2);
    expect(store.state.history.answers.some(({ topic }) => topic === 13)).toBe(true);
    expect(page()).toContain('next is Episode 1.3');
    fireEvent.click(more());
    await screen.findByRole('progressbar');
    expect(title()).toBe('Episode 1.3');
  });

  it('is still there after a reload, on a day that counts as done', async () => {
    await askForMore();
    await reload();
    expect(title()).toBe('Episode 1.2');
    location.hash = '#/today';
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    await reload();
    expect(page()).toContain('That’s it for today');
    expect(page()).toContain('You can go on with Episode 1.2');
    expect(screen.getByRole('button', { name: 'Go on' }).classList.contains('main')).toBe(false);
    expect(document.querySelector('section ul')?.textContent).not.toContain('Episode 1.2');
    await start('Go on');
    expect(title()).toBe('Episode 1.2');
  });

  it('that was left is the next day’s episode, and that day is as usual', async () => {
    await askForMore();
    location.hash = '#/today';
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    await nextMorning(2);
    expect(page()).toContain('Today takes');
    await start();
    await doTheRest();
    expect(store.state.history.episodes).toHaveLength(2);
    expect(more()).toBeTruthy();
  });

  it('says after the episode, too, that its cards may be gone on with', async () => {
    await askForMore();
    await store.record(recordEpisode(emptyHistory(), 'fixture-weak-point', new Date()));
    location.hash = '#/today';
    await waitFor(() => {
      expect(page()).toContain('You can go on where you left off, about');
    });
  });

  it('that is taken after midnight, or gone on with, shows the new day and starts nothing', async () => {
    await open();
    await start();
    await doTheRest();
    vi.setSystemTime(new Date(2026, 11, 2, 0, 3));
    fireEvent.click(more());
    await waitFor(() => {
      expect(page()).toContain('Today takes');
    });
    expect(location.hash).toBe('#/today');
    expect(readMemo().asked).toBeUndefined();

    // The same for an episode that was left halfway.
    await start();
    await doTheRest();
    fireEvent.click(more());
    await screen.findByRole('progressbar');
    location.hash = '#/today';
    const goOn = await screen.findByRole('button', { name: 'Go on' });
    vi.setSystemTime(new Date(2026, 11, 3, 0, 3));
    fireEvent.click(goOn);
    await waitFor(() => {
      expect(page()).toContain('Today takes');
    });
    expect(location.hash).toBe('#/today');
  });

  it('comes after an AI session that waits, which is offered first', async () => {
    await seed(...UNIT, 'fixture-short');
    await open('#/day');
    await doTheRest();
    expect(screen.queryByRole('button', { name: 'One more episode' })).toBeNull();
    expect(page()).toContain('next is AI session: FIXTURE: a boss fight, about 15 minutes');
    fireEvent.click(screen.getByRole('link', { name: 'To the AI session' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Not now' }));
    await waitFor(() => {
      expect(page()).toContain('next is Episode 2.1');
    });
    expect(more()).toBeTruthy();
  });
});

describe('the AI session that is due', () => {
  const CODE = 'TR1-S01-4.3.2.4-W13-K9';
  /** The morning after the last episode of the unit, on which its boss fight comes first. */
  async function toSession() {
    await seed(...UNIT, 'fixture-short');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open();
    expect(page()).toContain('AI session: FIXTURE: a boss fight');
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }));
    await waitFor(() => {
      expect(location.hash).toBe('#/session/1');
      expect(title()).toBe('FIXTURE: a boss fight');
    });
  }

  it('comes in its turn, at its own address, and its code leads on through the day', async () => {
    await toSession();
    const answer = { topic: 13, scenario: 'fixture-fork', card: 'fork', part: 'new' } as const;
    const given = { ...answer, result: 'right', confidence: 'high' } as const;
    await store.record(recordAnswer(emptyHistory(), given, new Date(2026, 11, 1, 10)));
    fireEvent.click(screen.getByRole('button', { name: 'Claude' }));
    fireEvent.input(screen.getByLabelText('Paste result'), { target: { value: CODE } });
    expect(title()).toBe('FIXTURE: a boss fight: done');
    expect(store.state.history.sessions).toMatchObject([{ session: 1, weak: [13] }]);
    const next = dayOf(content, deckOf(content), store.state.history, new Date(2026, 11, 3, 9));
    expect(next.next).toMatchObject({ part: 'reviews', card: { topic: 13 } });
    fireEvent.click(screen.getByRole('link', { name: 'Go on with today' }));
    await waitFor(() => {
      expect(title()).toContain('New decisions');
    });
  });

  it('is there again after a reload', async () => {
    await toSession();
    await reload();
    expect(title()).toBe('FIXTURE: a boss fight');
  });

  it('put off, it lets the day go on with the episode, and stays in the list', async () => {
    await toSession();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await waitFor(() => {
      expect(title()).toBe('Episode 2.1');
    });
    location.hash = '#/today';
    fireEvent.click(await screen.findByRole('link', { name: 'All AI sessions' }));
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'FIXTURE: a boss fight' })).toBeTruthy();
    });
  });
});

describe('an answered card in the day', () => {
  /** A day whose first card is a fork or a messy case, answered. */
  async function answeredFork() {
    await seed('fixture-lunch', 'fixture-weak-point');
    await open('#/day');
    await screen.findByRole('progressbar');
    for (let i = 0; i < 30; i++) {
      answerIt();
      if (screen.queryByRole('button', { name: 'Defend it in the chat' })) return;
      press('Enter');
    }
    throw new Error('no card to defend came');
  }

  it('can be taken to the chat to ask why', async () => {
    await answeredFork();
    fireEvent.click(screen.getByRole('button', { name: 'Ask why' }));
    expect(page()).toContain('Nothing comes back here');
  });

  it('is offered no Defend once the day has no room left for one', async () => {
    await answeredFork();
    const defend = {
      topic: 99,
      scenario: 'fixture-other',
      card: 'defend',
      part: 'review',
    } as const;
    for (let i = 0; i < 9; i++) {
      const given = { ...defend, result: 'right', confidence: 'high' } as const;
      await store.record(recordAnswer(emptyHistory(), given, new Date(2026, 11, 1, 10, i)));
    }
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Defend it in the chat' })).toBeNull();
    });
    expect(screen.getByRole('button', { name: 'Ask why' })).toBeTruthy();
  });

  it('can be defended, with its own confidence, and the day goes on after it', async () => {
    await answeredFork();
    const before = store.state.history.answers.length;
    const last = found(store.state.history.answers.at(-1), 'answer');
    fireEvent.click(screen.getByRole('button', { name: 'Defend it in the chat' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Claude' }));
    const body = `TR1-D${last.topic}-4.3.3`;
    fireEvent.input(screen.getByLabelText('Paste result'), {
      target: { value: `${body}-K${checkDigit(body)}` },
    });
    const { answers } = store.state.history;
    expect(answers).toHaveLength(before + 1);
    expect(answers.at(-1)).toMatchObject({
      card: 'defend',
      scenario: last.scenario,
      confidence: last.confidence,
      result: 'right',
    });
    fireEvent.click(screen.getByRole('link', { name: 'Go on with today' }));
    await waitFor(() => {
      expect(location.hash).not.toBe('#/defend');
      expect(page()).not.toContain('Defend');
    });
    expect(hasFeedback()).toBe(false);
  });

  it('that was not defended after all is there again', async () => {
    await answeredFork();
    const asked = heading();
    fireEvent.click(screen.getByRole('button', { name: 'Defend it in the chat' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Leave it' }));
    await waitFor(() => {
      expect(hasFeedback()).toBe(true);
    });
    expect(heading()).toBe(asked);
  });
});
