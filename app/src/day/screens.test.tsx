import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { found } from '../cards/library.ts';
import { KIND_LINES } from '../cards/question.ts';
import { timesOf } from '../cards/reading.ts';
import type { Content } from '../content/content.ts';
import { fixtureContent } from '../content/fixture.ts';
import * as home from '../home.ts';
import { readSaved } from '../progress/database.ts';
import { ProgressStore } from '../progress/store.ts';
import { deckOf, topicOf } from '../schedule/deck.ts';
import {
  type Scoring,
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from '../schedule/history.ts';
import { AFTER_COURSE_SECONDS } from '../schedule/rules.ts';
import { checkDigit } from '../sessions/code.ts';
import { changeMemo, readMemo } from '../sessions/memo.ts';
import { aboutMinutes, dayOf } from './day.ts';

const content = fixtureContent();
let store: ProgressStore;

const show = (its = content) => render(<App store={store} content={Promise.resolve(its)} />);
/** The app at a screen, with the log read; again after a cleanup it is as after a reload. */
async function open(hash = '#/today', its = content) {
  location.hash = hash;
  store = new ProgressStore();
  await store.load();
  show(its);
  await screen.findByRole('heading', { level: 1 });
  await waitFor(() => {
    expect(page()).not.toMatch(/Loading|One moment/);
  });
}
const reload = async (its = content) => {
  await store.record(emptyHistory());
  cleanup();
  store.close();
  await open(location.hash, its);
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
  changeMemo({
    chat: undefined,
    putOff: {},
    asked: undefined,
    finished: undefined,
    defend: undefined,
  });
  localStorage.clear();
  location.hash = '';
});

const page = () => document.body.textContent;
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const heading = () => document.querySelector('.card h2')?.textContent;
/** In an offer: the reminder to back up has one too. */
const notNow = () => {
  const offer = document.querySelector<HTMLElement>('.offer');
  return within(found(offer ?? undefined, 'offer')).getByRole('button', { name: 'Not now' });
};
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

/** The next day of a course with 40 decisions more, all begun yesterday: more reviews than fit in a day. */
async function withManyReviews(): Promise<Content> {
  const many = Array.from({ length: 40 }, (_, i) => 40 + i);
  const [fork] = content.scenarios.filter((one) => one.card === 'fork');
  const [decision] = content.decisions;
  const [first] = content.episodes;
  const large: Content = {
    ...content,
    decisions: [
      ...content.decisions,
      ...many.map((number) => ({ ...found(decision, 'decision'), number, confusedWith: [] })),
    ],
    ladders: [
      ...content.ladders,
      ...many.map((decision) => ({ ...found(content.ladders[0], 'ladder'), decision })),
    ],
    scenarios: [
      ...content.scenarios,
      ...many.flatMap((decision) =>
        [1, 2, 3].map((n) => ({
          ...found(fork, 'fork'),
          id: `many-${decision}-${n}`,
          decision,
        })),
      ),
    ],
    episodes: [
      ...content.episodes,
      ...many.map((decision, i) => ({
        ...found(first, 'episode'),
        id: `many-${decision}`,
        place: 100 + i,
        ladder: { decision, steps: [1] },
        notes: [],
      })),
    ],
  };
  const log = new ProgressStore();
  await log.load();
  let history = emptyHistory();
  for (const topic of many) {
    history = recordEpisode(history, `many-${topic}`, new Date());
    const card = { topic, scenario: `many-${topic}-1`, card: 'fork', part: 'new' } as const;
    history = recordAnswer(history, { ...card, result: 'right', confidence: 'low' }, new Date());
  }
  await log.record(history);
  log.close();
  vi.setSystemTime(new Date(2026, 11, 2, 9));
  return large;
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
    // No tabs there, so there is a way out already.
    expect(screen.getByRole('link', { name: 'Back to Today' })).toBeTruthy();
    await act(() => store.load());
    await screen.findByRole('progressbar');
  });

  it('says before it starts what it holds and about how long it takes', async () => {
    await open();
    expect(page()).toContain('Today takes about 3 minutes.');
    const parts = [...document.querySelectorAll('.parts li')].map((one) => one.textContent);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toMatch(/twelve o’clock.*2 min$/);
    expect(parts[1]).toMatch(/2 cards.*1 min$/);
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
    for (let i = 0; i < 30 && !title().startsWith('Episode'); i += 1) {
      answerIt();
      press('Enter');
    }
    expect(title()).toMatch(/^Episode/);
    await store.record(recordEpisode(emptyHistory(), 'fixture-weak-point', new Date()));
    for (let i = 0; i < 3; i += 1) {
      answerIt();
      press('Enter');
    }
    expect(store.state.history.episodes).toHaveLength(2);
  });

  it('saves an episode again that a clock far ahead had dated, and goes on to the next one', async () => {
    vi.setSystemTime(new Date(2027, 11, 1, 9));
    await seed('fixture-lunch');
    vi.setSystemTime(new Date(2026, 11, 1, 9));
    await open();
    await start();
    await doTheRest();
    const days = store.state.history.episodes.map(({ episode, day }) => `${episode} ${day}`);
    expect(days.sort()).toEqual(['fixture-lunch 2026-12-01', 'fixture-lunch 2027-12-01']);
    expect(page()).toContain('That’s it for today');
    await nextMorning(2);
    expect(document.querySelector('.parts')?.textContent).not.toContain('twelve o’clock');
  });

  it('saves a card again that a clock far ahead had dated', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    const early = { ...plannedNow(), confidence: 'low' } as const;
    await store.record(recordAnswer(emptyHistory(), early, new Date(2027, 11, 1, 9)));
    answerIt();
    const days = () => store.state.history.answers.map(({ scenario, day }) => [scenario, day]);
    expect(days()).toContainEqual([early.scenario, '2026-12-01']);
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
    const did = document.querySelector('.parts')?.textContent;
    expect(did).toContain('New decisions2 cardsDone');
    expect(did).not.toMatch(/min\b|minute/);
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
    await start('Go on');
    expect(page()).toContain('Step 1 of 4');
  });

  it('shows how far the learner is, inside an episode too', async () => {
    await open();
    await start();
    const bar = () => screen.getByRole<HTMLProgressElement>('progressbar');
    // In seconds, as the time next to it.
    const times = timesOf(content);
    const episode = times.episode('fixture-lunch');
    const whole = bar().max;
    expect(bar().value).toBe(0);
    expect(whole).toBeGreaterThan(episode);
    answerIt();
    press('Enter');
    // The first of its four parts.
    expect([bar().value, bar().max]).toEqual([episode / 4, whole]);
    expect(page()).toContain(`${aboutMinutes(whole - episode / 4)} left`);
  });

  it('explains a kind of card over the first one of it, and never again', async () => {
    await seed('fixture-lunch');
    await open();
    await start('Go on');
    // The two new cards of the first episode are both of the kind Note.
    expect(document.querySelector('.about')?.textContent).toMatch(/^Note/);
    expect(page()).toContain(KIND_LINES.note);
    answerIt();
    expect(page()).toContain(KIND_LINES.note);
    press('Enter');
    expect(document.querySelector('.about')?.textContent).toMatch(/^Note/);
    expect(page()).not.toContain(KIND_LINES.note);
  });

  it('that has no episode because many reviews wait says why', async () => {
    const large = await withManyReviews();
    await open('#/today', large);
    expect(page()).toContain('today is for them');
    expect(document.querySelector('.parts')?.textContent).not.toContain('Episode');
    expect(page()).toMatch(/Today takes about (19|20) minutes\./);
  });

  it.each([
    ['right', 0],
    ['wrong', 4],
  ] as const)(
    'says at its end that other reviews come another day only when what was announced did not fit: %s',
    async (first, wrongs) => {
      const large = await withManyReviews();
      const deck = deckOf(large, timesOf(large));
      const log = new ProgressStore();
      await log.load();
      let { history } = log.state;
      const planned = () => dayOf(large, deck, history, new Date());
      const announced = planned().parts.find(({ id }) => id === 'reviews')?.left ?? 0;
      let count = 0;
      for (let { next } = planned(); next && 'card' in next; { next } = planned()) {
        const result = count < wrongs ? first : 'right';
        history = recordAnswer(
          history,
          { ...next.card, result, confidence: 'high' },
          new Date(2026, 11, 2, 9, count),
        );
        count += 1;
      }
      const done = planned().parts.find(({ id }) => id === 'reviews')?.done ?? 0;
      expect(done < announced).toBe(first === 'wrong');
      await log.record(history);
      log.close();
      await open('#/today', large);
      expect(page()).toContain('That’s it for today');
      expect(page().includes('The day is full, so the other reviews come another day.')).toBe(
        first === 'wrong',
      );
    },
  );

  it('says so, too, when only the final test is left to do', async () => {
    const large = { ...(await withManyReviews()), sessions: [] };
    const last = large.course.units.at(-1)?.number;
    const deck = deckOf(large, timesOf(large));
    const log = new ProgressStore();
    await log.load();
    let history = large.episodes
      .filter(({ unit }) => unit !== last)
      .reduce(
        (all, { id }) => recordEpisode(all, id, new Date(2026, 11, 1, 10)),
        log.state.history,
      );
    const planned = () => dayOf(large, deck, history, new Date());
    let count = 0;
    for (let { next } = planned(); next && 'card' in next; { next } = planned()) {
      history = recordAnswer(
        history,
        { ...next.card, result: count < 4 ? 'wrong' : 'right', confidence: 'high' },
        new Date(2026, 11, 2, 9, count),
      );
      count += 1;
    }
    expect(planned().waitsForTest).toBe(true);
    await log.record(history);
    log.close();
    await open('#/today', large);
    expect(document.querySelector('.hero h2')?.textContent).toBe('The final test');
    expect(page()).toContain('The day is full, so the other reviews come another day.');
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

describe('the blue card', () => {
  const card = () => found(document.querySelector<HTMLElement>('.hero') ?? undefined, 'blue card');

  it('comes first, with the unit, what is next, how far the day is and the one main button', async () => {
    await seed('fixture-lunch');
    await open();
    expect(document.querySelector('.day')?.children[1]).toBe(card());
    expect(card().querySelector('.over')?.textContent).toBe('Unit 1: FIXTURE: first');
    expect(within(card()).getByRole('heading').textContent).toBe('New decisions');
    expect(card().textContent).toMatch(/1 of 3 done, about \d+ minutes? left\./);
    expect(card().querySelector('.track > span')?.getAttribute('style')).toMatch(/width: \d\d/);
    expect(document.querySelectorAll('.button.main')).toHaveLength(1);
    expect(within(card()).getByRole('button').textContent).toBe('Go on');
  });

  it('is followed by the parts of the day, then the days learned', async () => {
    await seed('fixture-lunch');
    await open();
    const order = ['.hero', '.parts', '.week'].map((one) =>
      found(document.querySelector(one) ?? undefined, one),
    );
    for (const [i, one] of order.slice(1).entries()) {
      const before = found(order[i], 'the one before');
      expect(before.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});

describe('an episode that is half done', () => {
  const card = () => found(document.querySelector<HTMLElement>('.hero') ?? undefined, 'blue card');
  const width = () => card().querySelector('.track > span')?.getAttribute('style');
  /** Through one part of the episode that is on the screen, and back to Today. */
  const halfDo = async () => {
    answerIt();
    press('Enter');
    location.hash = '#/today';
    await waitFor(card);
  };

  it('is what the blue card names, with how much of it is done, and not the welcome, the first one too', async () => {
    await open('#/day');
    await halfDo();
    for (const again of [false, true]) {
      if (again) await reload();
      expect(within(card()).getByRole('heading').textContent).toMatch(/twelve o’clock/);
      expect(card().textContent).not.toContain('Welcome');
      expect(card().textContent).toMatch(
        /1 of 4 parts done\. Today takes about \d+ minutes? more\./,
      );
      expect(width()).toBe('width: 25%;');
      expect(within(card()).getByRole('button').textContent).toBe('Go on');
      expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
      expect(document.querySelector('.parts li')?.textContent).toContain('1 of 4 parts done');
    }
  });

  it('counts a part from its answer on, on Today and in the episode', async () => {
    await open('#/day');
    const bar = () => screen.getByRole<HTMLProgressElement>('progressbar').value;
    expect(bar()).toBe(0);
    answerIt();
    const now = bar();
    expect(now).toBeGreaterThan(0);
    location.hash = '#/today';
    await waitFor(() => {
      expect(card().textContent).toContain('1 of 4 parts done');
    });
    await start('Go on');
    expect(bar()).toBe(now);
  });

  it('only opened, or with a pick that was not given, it is not begun', async () => {
    await open('#/day');
    press('a');
    location.hash = '#/today';
    expect(await screen.findByRole('button', { name: 'Start' })).toBeTruthy();
    expect(card().textContent).toContain('Welcome');
  });

  it('is named too when reviews come before it, which the button goes on with', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    for (let i = 0; i < 2; i++) {
      answerIt();
      press('Enter');
    }
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    localStorage.setItem(
      'tradeoff-episode',
      JSON.stringify({ episode: 'fixture-weak-point', at: 0, given: [{ picks: ['server'] }] }),
    );
    await reload();
    location.hash = '#/today';
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    expect(within(card()).getByRole('heading').textContent).toBe('Reviews');
    expect(card().textContent).toMatch(
      /“FIXTURE.*” goes on where you left it: 1 of \d parts done\./,
    );
    expect(within(card()).getByRole('button').textContent).toBe('Go on');
  });

  it('that has been ended elsewhere since is not named any more', async () => {
    await open('#/day');
    await halfDo();
    await act(() => store.record(recordEpisode(emptyHistory(), 'fixture-lunch', new Date())));
    expect(page()).not.toMatch(/parts done/);
  });

  it('asked for on top of the day, it is named with what is done of it', async () => {
    await open();
    await start();
    await doTheRest();
    fireEvent.click(screen.getByRole('button', { name: 'One more episode' }));
    await screen.findByRole('progressbar');
    await halfDo();
    expect(card().textContent).toContain('That’s it for today');
    expect(card().textContent).toMatch(/goes on where you left it: 1 of \d parts done/);
    expect(within(card()).getByRole('button').textContent).toBe('Go on');
  });
});

describe('the days learned', () => {
  it('are counted in a row through a short break, and a day without learning is never named', async () => {
    const log = new ProgressStore();
    await log.load();
    const on = (day: number) => new Date(2026, 10, day, 9);
    let history = emptyHistory();
    for (const [i, day] of [26, 27, 30].entries()) {
      history = recordEpisode(history, found(UNIT[i], 'episode'), on(day));
    }
    await log.record(history);
    log.close();
    await open();
    expect(page()).toContain('3 days in a row');
    expect(page()).toContain('A break is fine');
    const said = [...document.querySelectorAll('.week li:not([aria-hidden])')];
    expect(said.map((one) => one.textContent)).toEqual([
      'Thu, learned',
      'Fri, learned',
      'Mon, learned',
      'Today',
    ]);
  });

  it('are not there before there are any', async () => {
    await open();
    expect(document.querySelector('.week')).toBeNull();
  });
});

describe('a screen where something runs', () => {
  const tabs = () => screen.queryByRole('navigation', { name: 'Main' });

  it('has a cross, a bar and the time left in place of the tabs, and leaving loses nothing', async () => {
    await open();
    expect(tabs()).toBeTruthy();
    await start();
    expect(tabs()).toBeNull();
    answerIt();
    press('Enter');
    const [at, left] = [heading(), document.querySelector('.bar p')?.textContent];
    expect(left).toMatch(/^about \d+ minutes? left$/);
    fireEvent.click(screen.getByRole('link', { name: 'Back to Today' }));
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    expect(tabs()).toBeTruthy();
    await start('Go on');
    expect([heading(), document.querySelector('.bar p')?.textContent]).toEqual([at, left]);
  });

  it.each(['#/day', '#/session/1', '#/defend', '#/test/first', '#/test/final'])(
    'has no tabs, and always the way out: %s',
    async (hash) => {
      await open(hash);
      expect(tabs()).toBeNull();
      expect(screen.getByRole('link', { name: 'Back to Today' }).getAttribute('href')).toBe(
        '#/today',
      );
    },
  );
});

const UNIT = ['fixture-lunch', 'fixture-weak-point', 'fixture-busy-second', 'fixture-outage'];

it('Today at the old address tells of the new one after the blue card, and elsewhere does not', async () => {
  await open();
  expect(document.querySelector('.new-home')).toBeNull();
  cleanup();
  store.close();
  vi.spyOn(home, 'isOldHome').mockReturnValue(true);
  await open();
  expect(document.querySelector('.hero')?.nextElementSibling?.className).toBe('new-home');
});

describe('the first day', () => {
  const WELCOME = 'Welcome to Tradeoff';

  it('opens with what Tradeoff is and what comes first, in the card that starts it', async () => {
    await open();
    const card = document.querySelector<HTMLElement>('.hero');
    const inside = within(found(card ?? undefined, 'card'));
    expect(inside.getByRole('heading', { name: WELCOME })).toBeTruthy();
    expect(inside.getByText(/^Learn to judge system designs/)).toBeTruthy();
    expect(inside.getByText(/^First comes “.*twelve o’clock”\.$/)).toBeTruthy();
    expect(inside.getByRole('button', { name: 'Start' })).toBeTruthy();
    // Short: the button is on the first screen of a small phone.
    expect((card?.textContent ?? '').length).toBeLessThan(260);
    // Before anything that is asked of the learner.
    expect(document.querySelector('.day h2')?.textContent).toBe(WELCOME);
  });

  it('leads to how Tradeoff works and to an import, which the days after it no longer do', async () => {
    await open();
    const to = (name: string) => screen.queryByRole('link', { name })?.getAttribute('href');
    expect(to('How Tradeoff works')).toBe('#/how');
    expect(to('Import your progress')).toBe('#/backup');
    await act(() => store.record(recordEpisode(emptyHistory(), 'fixture-lunch', new Date())));
    expect(to('How Tradeoff works')).toBeUndefined();
    expect(to('Import your progress')).toBeUndefined();
  });

  it('keeps its welcome until the first episode is done, and not longer', async () => {
    await open();
    await start();
    location.hash = '#/today';
    expect(await screen.findByRole('heading', { name: WELCOME })).toBeTruthy();
    await store.record(recordEpisode(emptyHistory(), 'fixture-lunch', new Date()));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: WELCOME })).toBeNull();
    });
  });

  it('says that a new card comes once more, and counts it no second time', async () => {
    await seed('fixture-lunch');
    await open('#/day');
    const wrong = () => {
      const { next } = dayOf(content, deckOf(content), store.state.history, new Date());
      if (!next || !('card' in next)) throw new Error('no card is next');
      return { ...next.card, result: 'wrong', confidence: 'low' } as const;
    };
    expect(title()).toBe('New decisions 1 of 2');
    await store.record(recordAnswer(emptyHistory(), wrong(), new Date()));
    await store.record(recordAnswer(emptyHistory(), wrong(), new Date()));
    await reload();
    expect(title()).toBe('New decisions, once more');
    location.hash = '#/today';
    await waitFor(() => {
      expect(page()).toContain('Nearly done, about 1 minute left.');
    });
    const part = document.querySelector('.parts li:last-child');
    expect(part?.textContent).toContain('2 of 2 done, 1 once more');
    expect(part?.textContent).toMatch(/1 min$/);
    expect(part?.querySelector('.tile.done')).toBeNull();
  });

  it('says only what comes once more when nothing else of the reviews was due', async () => {
    const only = { ...content, scenarios: content.scenarios.filter((one) => one.card !== 'note') };
    const on = (day: number) => new Date(2026, 11, day, 9);
    const right = { topic: 13, part: 'review', result: 'right', confidence: 'medium' } as const;
    let log = emptyHistory();
    for (const id of ['fixture-lunch', 'fixture-weak-point']) log = recordEpisode(log, id, on(2));
    for (const day of [2, 3, 6, 13]) {
      log = recordAnswer(log, { ...right, scenario: `fixture-${day}`, card: 'price' }, on(day));
    }
    const messy = { ...right, scenario: 'fixture-messy', card: 'messy', result: 'wrong' } as const;
    vi.setSystemTime(on(31));
    await open('#/today', only);
    await act(() => store.record(recordAnswer(log, messy, on(31))));
    await waitFor(() => {
      expect(document.querySelector('.parts li')?.textContent).toBe('Reviews1 once more1 min');
    });
  });
});

describe('a mock review', () => {
  const mocks = (...after: (string | undefined)[]): Content['sessions'] => {
    const [boss] = content.sessions;
    return after.map((episode, i) => ({
      ...found(boss, 'session'),
      id: `fixture-mock-${i}`,
      number: 40 + i,
      kind: 'mock-review',
      title: `FIXTURE: mock ${i}`,
      checkpoint: i,
      after: episode,
      unit: undefined,
      hiddenFlaws: [],
    }));
  };
  const withMocks = { ...content, sessions: mocks(undefined, 'fixture-outage') };
  const offer = () => screen.queryByRole('heading', { name: /mock review/ });

  it('is not there on the first day, and Start leads into the lesson', async () => {
    await open('#/today', withMocks);
    expect(page()).not.toMatch(/mock/i);
    expect(page()).toContain('Today takes about 3 minutes.');
    await start();
    expect(title()).toBe('Episode 1.1');
    await doTheRest();
    expect(page()).not.toMatch(/mock/i);
  });

  it('is offered from the second day on, with its length and its reason, beside the day', async () => {
    await seed('fixture-lunch');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', content);
    const [list, takes] = [document.querySelector('.parts'), /Today takes [^.]+/.exec(page())?.[0]];
    const without = list?.textContent;
    cleanup();
    store.close();
    await open('#/today', withMocks);
    const card = offer()?.closest('.offer')?.textContent;
    expect(card).toContain('FIXTURE: mock 0, about 30 minutes in your own chat app');
    expect(card).toContain('you can see what has changed');
    // After the day's parts and the days learned.
    const [week, own] = [document.querySelector('.week'), found(offer() ?? undefined, 'offer')];
    expect(week?.compareDocumentPosition(own)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(document.querySelector('.parts')?.textContent).toBe(without);
    expect(page()).toContain(takes);
    expect([...document.querySelectorAll('.button.main')].map((one) => one.textContent)).toEqual([
      'Start',
    ]);
    await start();
    expect(title()).not.toContain('mock');
  });

  it('put off, it is gone, and the keyboard is at what that means', async () => {
    await seed('fixture-lunch');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', withMocks);
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(offer()).toBeNull();
    expect(document.activeElement?.textContent).toMatch(
      /^The mock review is put off.*only if you do it in your first week/,
    );
    expect(readMemo().putOff).toEqual({ 40: '2026-12-02' });
    await reload(withMocks);
    expect(page()).not.toMatch(/mock/i);
    fireEvent.click(screen.getByRole('link', { name: 'All AI sessions' }));
    expect(await screen.findByRole('link', { name: 'FIXTURE: mock 0' })).toBeTruthy();
  });

  it('put off on its own screen, or done there, it leads back to Today and not into the day', async () => {
    await seed('fixture-lunch');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', withMocks);
    fireEvent.click(screen.getByRole('link', { name: 'To the mock review' }));
    await waitFor(() => {
      expect(title()).toBe('FIXTURE: mock 0');
    });
    expect(page()).toContain('Your day goes on without it.');
    expect(page()).not.toContain('go on with the next episode');
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await waitFor(() => {
      expect(title()).toBe('Today');
    });
    expect(offer()).toBeNull();
    await store.record(recordSession(emptyHistory(), 40, [], new Date()));
    location.hash = '#/session/40';
    const back = await screen.findByRole('link', { name: 'Back to today' });
    expect(back.getAttribute('href')).toBe('#/today');
  });

  it('a later one says that it comes back in a week, and is still there when the day is done', async () => {
    await seed(...UNIT);
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/today', withMocks);
    await start();
    await doTheRest();
    expect(page()).toContain('That’s it for today');
    expect(screen.getByRole('button', { name: 'One more episode' })).toBeTruthy();
    expect(offer()?.closest('.offer')?.textContent).toContain('FIXTURE: mock 1, about 30 minutes');
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(document.activeElement?.textContent).toMatch(
      /^The mock review is put off.*Today offers it again in a week/,
    );
    // Also in a tab left open and not looked at until then.
    await nextMorning(9);
    expect(offer()).toBeTruthy();
  });

  it('is not said to come back when the month after the course is over by then', async () => {
    await seed(...content.episodes.map(({ id }) => id));
    vi.setSystemTime(new Date(2026, 11, 23, 9));
    await open('#/session/41', withMocks);
    expect(page()).toContain('Today offers it again in a week.');
    cleanup();
    store.close();
    vi.setSystemTime(new Date(2026, 11, 24, 9));
    await open('#/session/41', withMocks);
    expect(page()).not.toContain('offers it again');
    cleanup();
    store.close();
    await open('#/today', withMocks);
    fireEvent.click(notNow());
    expect(document.activeElement?.textContent).toMatch(/list of AI sessions\.$/);
  });

  it('that is not the last one is not said to come back, for Today never offers it again', async () => {
    const both = { ...content, sessions: mocks('fixture-lunch', 'fixture-outage') };
    await seed(...UNIT);
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/session/40', both);
    expect(page()).toContain('You find it in the list of AI sessions.');
    expect(page()).not.toContain('offers it again');
    location.hash = '#/session/41';
    await waitFor(() => {
      expect(title()).toBe('FIXTURE: mock 1');
    });
    expect(page()).toContain('Today offers it again in a week.');
  });

  it('put off after the AI session of its day, both stay away', async () => {
    const [boss] = content.sessions;
    const drill = { ...found(boss, 'session'), after: 'fixture-lunch' };
    await seed('fixture-lunch');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/session/1', { ...content, sessions: [...mocks(undefined), drill] });
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await screen.findByRole('progressbar');
    location.hash = '#/today';
    await waitFor(() => {
      expect(offer()).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    location.hash = '#/sessions';
    await screen.findByText('Waiting for you');
    location.hash = '#/today';
    await screen.findByRole('button', { name: 'Start' });
    expect(offer()).toBeNull();
    expect(document.querySelector('.parts')?.textContent).not.toContain('AI session');
    expect(document.querySelector('.parts')?.textContent).toContain('Episode 1.2');
  });
});

describe('the session of the month', () => {
  const offer = () => screen.queryByRole('heading', { name: 'Once a month: an AI session' });
  const scoring: Scoring = { scores: [1, 1, 1, 1], chat: 'claude', prompt: '1.1', source: 'code' };
  /** The whole course done on 1 December, and its one AI session with it. */
  async function finish() {
    await seed(...content.episodes.map(({ id }) => id));
    const log = new ProgressStore();
    await log.load();
    await log.record(recordSession(emptyHistory(), 1, [], new Date(), scoring));
    log.close();
  }

  /** The open tab is looked at again on that day. */
  const offeredOn = (day: number) => {
    vi.setSystemTime(new Date(2026, 11, day, 9));
    return waitFor(() => {
      fireEvent(window, new Event('focus'));
      expect(offer()).toBeTruthy();
    });
  };

  it('is offered beside the day a month later, without its earlier scores', async () => {
    await finish();
    vi.setSystemTime(new Date(2026, 11, 30, 9));
    await open();
    expect(offer()).toBeNull();
    expect(page()).not.toContain('Once a month: ');
    await offeredOn(31);
    const card = offer()?.closest('.offer')?.textContent;
    expect(card).toContain('FIXTURE: a boss fight, about 15 minutes in your own chat app');
    expect(card).toContain('You did it on 1 December 2026.');
    expect(card).toContain('Your day counts as done without it.');
    expect(card).not.toMatch(/of 4|points/);
    expect(document.querySelector('.parts')?.textContent).not.toContain('AI session');
    expect(screen.getByRole('link', { name: 'To the AI session' }).getAttribute('href')).toBe(
      '#/session/1',
    );
  });

  it('put off, it is gone, the keyboard is at what that means, and it is back in a week', async () => {
    await finish();
    vi.setSystemTime(new Date(2026, 11, 31, 9));
    await open();
    fireEvent.click(notNow());
    expect(offer()).toBeNull();
    expect(document.activeElement?.textContent).toMatch(
      /^The AI session is put off.*Today offers one again in a week/,
    );
    await reload();
    expect(page()).not.toMatch(/put off|Once a month: /);
    await expect(offeredOn(37)).rejects.toThrow();
    await offeredOn(38);
  });

  it('done, it is told among what was done, and the offer is gone', async () => {
    await finish();
    vi.setSystemTime(new Date(2026, 11, 31, 9));
    await open();
    await act(() =>
      store.record(
        recordSession(emptyHistory(), 1, [], new Date(), { ...scoring, scores: [4, 4, 4, 4] }),
      ),
    );
    await waitFor(() => {
      expect(offer()).toBeNull();
    });
    expect(document.querySelector('.parts')?.textContent).toContain(
      'FIXTURE: a boss fightAI sessionDone',
    );
  });
});

describe('the end of the course', () => {
  const ALL = content.episodes.map(({ id }) => id);
  const TESTS = content.course.tests.final;
  const FINISHED = 'You have finished the course';
  /** Answers questions of a test, as one who had the first before the course. */
  async function tested(part: 'week-zero-test' | 'final-test', at: Date, ids = TESTS) {
    const log = new ProgressStore();
    await log.load();
    await log.record(
      ids.reduce((all, scenario) => {
        const about = found(
          content.scenarios.find(({ id }) => id === scenario),
          scenario,
        );
        const card = { topic: topicOf(about), scenario, card: about.card, part } as const;
        return recordAnswer(all, { ...card, result: 'right', confidence: 'high' }, at);
      }, emptyHistory()),
    );
    log.close();
  }
  const seenBoth = async () => {
    await tested('week-zero-test', new Date(2026, 10, 30, 9));
    await tested('final-test', new Date(2026, 11, 1, 8));
  };
  const button = (name: string) => screen.queryByRole('link', { name })?.getAttribute('href');

  it('is said over the rest of the day, with what was done, both tests and what stays', async () => {
    await seenBoth();
    await seed(...ALL);
    await open('#/day');
    await doTheRest();
    const said = document.querySelector('.finished')?.textContent;
    expect(said).toContain(
      `${ALL.length} episodes and ${content.decisions.length} decisions, on 2 days`,
    );
    expect(said).toContain('Your two tests stand side by side');
    expect(button('See both tests')).toBe('#/test/final');
    expect(said).toContain(`${aboutMinutes(AFTER_COURSE_SECONDS)} at most`);
    expect(said).toContain('once a month an AI session');
    // Only once: the usual words on a course that is over stand for the days after it.
    expect(page()).toContain('That’s it for today');
    expect(page()).not.toContain('You have done every episode');
  });

  it('is said while the day still has cards too, with the button that leads to them', async () => {
    await seenBoth();
    await seed(...ALL.slice(0, -1));
    await open();
    expect(page()).not.toContain(FINISHED);
    await act(() => store.record(recordEpisode(emptyHistory(), ALL.at(-1) ?? '', new Date())));
    expect(page()).toContain(FINISHED);
    expect(page()).not.toContain('That’s it for today');
    expect(screen.getByRole('button', { name: /Start|Go on/ })).toBeTruthy();
  });

  it('says that the day is done, when the last episode was asked for on top', async () => {
    await seed(...ALL);
    changeMemo({ asked: { day: '2026-12-01', episode: ALL.at(-1) ?? '' } });
    await open();
    expect(page()).toContain(FINISHED);
    expect(page()).toContain('That’s it for today');
    expect(page()).toContain('You can go on where you left off');
  });

  it('counts no day of learning that a clock far ahead had dated', async () => {
    await seed(...ALL);
    await open();
    expect(page()).toContain('on 1 day of learning');
    const session = recordSession(emptyHistory(), 1, [], new Date(2027, 11, 1, 9));
    await act(() => store.record(session));
    expect(page()).toContain(FINISHED);
    expect(page()).toContain('on 1 day of learning');
  });

  it('names the AI session that is left, also while it is put off, and only small things after it', async () => {
    await seed(...ALL);
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open();
    const left =
      'One AI session of the course is left: FIXTURE: a boss fight. After that, what stays is small: reviews';
    expect(document.querySelector('.finished')?.textContent).toContain(left);
    expect(document.querySelector('.parts')?.textContent).toContain('FIXTURE: a boss fight');
    changeMemo({ putOff: { 1: '2026-12-01' } });
    await reload();
    expect(document.querySelector('.parts')?.textContent).not.toContain('FIXTURE: a boss fight');
    expect(document.querySelector('.finished')?.textContent).toContain(left);
    // Put off after the end, it is left to the session of the month.
    changeMemo({ putOff: { 1: '2026-12-02' } });
    await reload();
    expect(document.querySelector('.finished')?.textContent).not.toContain('is left');
    expect(document.querySelector('.finished')?.textContent).toContain('What stays is small');
  });

  it('names every AI session that is left', async () => {
    const [one] = content.sessions;
    const other = { ...found(one, 'session'), id: 'fixture-other', number: 2, title: 'FIXTURE: b' };
    await seed(...ALL);
    await open('#/today', { ...content, sessions: [...content.sessions, other] });
    expect(document.querySelector('.finished')?.textContent).toContain(
      '2 AI sessions of the course are left: FIXTURE: a boss fight and FIXTURE: b. After that, what stays',
    );
  });

  it('names no AI session once they are done', async () => {
    await seed(...ALL);
    await open();
    await act(() => store.record(recordSession(emptyHistory(), 1, [], new Date())));
    expect(document.querySelector('.finished')?.textContent).toContain('What stays is small');
    expect(document.querySelector('.finished')?.textContent).not.toContain('is left');
  });

  it('names no first test to who skipped it, and no test to who has none', async () => {
    await seed(...ALL);
    await open();
    expect(page()).toContain(FINISHED);
    expect(document.querySelector('.finished')?.textContent).not.toMatch(/test/i);
    await tested('final-test', new Date(2026, 11, 1, 8));
    await reload();
    expect(button('See the final test')).toBe('#/test/final');
    expect(document.querySelector('.finished')?.textContent).not.toMatch(/first test|both|side by/);
  });

  it('leads to the tests, which no longer say that the last unit is open now', async () => {
    await seenBoth();
    await seed(...ALL);
    await open('#/test/final');
    expect(page()).toContain('The first test and the final test');
    expect(page()).toContain('You find this again on the progress screen.');
    expect(page()).not.toContain('The last unit is open now');
  });

  it('is still said to who comes back days later, and is quiet once they have learned again', async () => {
    await seed(...ALL);
    vi.setSystemTime(new Date(2026, 11, 9, 9));
    await open();
    expect(page()).toContain(FINISHED);
    await act(() => store.record(recordSession(emptyHistory(), 1, [], new Date())));
    expect(page()).not.toContain(FINISHED);
  });

  it('says in a line that new episodes have come, until one of them is done', async () => {
    const before = { ...content, episodes: content.episodes.slice(0, -2) };
    const [first = '', second = ''] = ALL.slice(-2);
    await seed(...ALL.slice(0, -2));
    await open('#/today', before);
    expect(page()).toContain(FINISHED);
    expect(page()).not.toContain('Since you finished');
    vi.setSystemTime(new Date(2026, 11, 5, 9));
    await reload();
    expect(page()).toContain('Since you finished the course, 2 new episodes have come.');
    expect(page()).not.toContain(FINISHED);
    await act(() => store.record(recordEpisode(emptyHistory(), first, new Date())));
    expect(page()).not.toContain('Since you finished');
    await act(() => store.record(recordEpisode(emptyHistory(), second, new Date())));
    expect(page()).toContain(FINISHED);
  });

  it('says nothing of new episodes to who never finished', async () => {
    await seed(...ALL.slice(0, -2));
    await open();
    expect(page()).not.toContain('Since you finished');
  });
});

describe('an AI session of the day', () => {
  it('stands under the day’s bar, with the time that the whole day still takes', async () => {
    await seed(...UNIT, 'fixture-short');
    vi.setSystemTime(new Date(2026, 11, 2, 9));
    await open('#/session/1');
    const day = dayOf(content, deckOf(content), store.state.history, new Date());
    const left = day.parts.reduce((sum, { secondsLeft }) => sum + secondsLeft, 0);
    expect(day.parts.length).toBeGreaterThan(1);
    expect(screen.getByRole('progressbar', { name: 'Today so far' })).toBeTruthy();
    expect(document.querySelector('.bar p')?.textContent).toBe(`${aboutMinutes(left)} left`);
  });
});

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
    expect(document.querySelector('.parts')?.textContent).not.toContain('Episode 1.2');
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
    // It is no part of this day, so the bar is its own.
    await screen.findByRole('progressbar', { name: 'This session so far' });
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
    expect(page()).toContain('FIXTURE: a boss fightAI session');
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

  it('is defended as answered today, also when a clock far ahead had dated it before', async () => {
    await answeredFork();
    const { topic, scenario, card, part, result } = found(
      store.state.history.answers.at(-1),
      'answer',
    );
    const early = { topic, scenario, card, part, result, confidence: 'low' } as const;
    await store.record(recordAnswer(emptyHistory(), early, new Date(2027, 11, 1, 9)));
    await reload();
    fireEvent.click(screen.getByRole('button', { name: 'Defend it in the chat' }));
    expect(readMemo().defend?.confidence).toBe('medium');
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
