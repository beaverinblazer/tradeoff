// What each released version of the log left in a browser, opened by the app as it is now.
import { render, screen, waitFor } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { fixtureContent } from '../content/fixture.ts';
import { firstTestChoice } from '../measuring/choice.ts';
import { answered } from '../day/answered.ts';
import { readPlace } from '../episode/place.ts';
import { emptyHistory, recordEpisode } from '../schedule/history.ts';
import { readMemo as readSessions } from '../sessions/memo.ts';
import { readSaved } from './database.ts';
import { VERSION } from './log.ts';
import { readMemo as readReminders } from './reminder.ts';
import { ProgressStore } from './store.ts';

/** The words of the time, written out: what a later version calls these things changes nothing here. */
const DATABASE = 'tradeoff-progress';
const at = (minute: number) => ({
  at: `2026-12-01T09:${String(minute).padStart(2, '0')}:00.000Z`,
  day: '2026-12-01',
});
const sure = { result: 'right', confidence: 'medium' };
const scores = { scores: [3, 2], chat: 'claude', prompt: '1.1', source: 'code' };

const FIRST = {
  answers: [
    { ...at(1), topic: 1, scenario: 'fixture-a', card: 'fork', part: 'review', ...sure },
    { ...at(2), topic: 'a-note', scenario: 'fixture-b', card: 'note', part: 'new', ...sure },
  ],
  episodes: [{ ...at(3), episode: 'fixture-outage' }],
  sessions: [{ ...at(4), session: 1, weak: [12, 19] }],
};
const SECOND = {
  answers: [
    ...FIRST.answers,
    {
      ...at(5),
      topic: 1,
      scenario: 'fixture-c',
      card: 'defend',
      part: 'review',
      ...sure,
      ...scores,
    },
    { ...at(6), topic: 13, scenario: 'fixture-d', card: 'fork', part: 'week-zero-test', ...sure },
  ],
  episodes: FIRST.episodes,
  sessions: [...FIRST.sessions, { ...at(7), session: 2, weak: [], ...scores }],
};
const THIRD = {
  ...SECOND,
  answers: [
    ...SECOND.answers,
    {
      ...at(8),
      topic: 13,
      scenario: 'fixture-e',
      card: 'fork',
      part: 'week-zero-test',
      ...sure,
      picks: ['A'],
      reason: 'first',
    },
  ],
};

const EXPORTED = { on: '2026-12-01', entries: 3 };
const PLACE = {
  episode: 'fixture-lunch',
  at: 1,
  given: [{ picks: ['keep-longer'], reason: 'crowd' }],
};
const ANSWERED = {
  scenario: 'fixture-b',
  at: at(2).at,
  given: { picks: ['A'], cost: 'more work' },
};
const SESSIONS = {
  chat: 'claude',
  putOff: { 3: '2026-12-01' },
  asked: { day: '2026-12-01', episode: 'fixture-lunch' },
};
/** Local storage as version 2 and 3 of the log had it; with version 1 there were only reminders. */
const SMALL = {
  'tradeoff-reminders': { exported: EXPORTED, askedOn: '2026-12-01' },
  'tradeoff-episode': PLACE,
  'tradeoff-card': ANSWERED,
  'tradeoff-sessions': SESSIONS,
  'tradeoff-first-test': 'later',
};

const RELEASED = [
  { version: 1, log: FIRST, small: { 'tradeoff-reminders': SMALL['tradeoff-reminders'] } },
  { version: 2, log: SECOND, small: SMALL },
  { version: 3, log: THIRD, small: SMALL },
] as const;

/** Writes the database as those versions did: a store for each list, an entry under its content. */
const leave = (version: number, log: object, small: object) =>
  new Promise<void>((resolve, reject) => {
    for (const [key, value] of Object.entries(small)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
    const request = indexedDB.open(DATABASE, version);
    request.onerror = () => {
      reject(new Error('could not open'));
    };
    request.onupgradeneeded = () => {
      for (const [list, entries] of Object.entries(log) as [string, object[]][]) {
        const store = request.result.createObjectStore(list);
        for (const entry of entries) {
          const fields = Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : 1));
          store.add(entry, JSON.stringify(fields));
        }
      }
    };
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
  });

let store: ProgressStore | undefined;

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('scrollTo', () => undefined);
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 9) });
});
afterEach(() => {
  store?.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  location.hash = '';
});

it('every version of the log has its test here: a raised one gets another', () => {
  expect(RELEASED.map(({ version }) => version)).toEqual(
    Array.from({ length: VERSION }, (_, i) => i + 1),
  );
});

async function open({ version, log, small }: (typeof RELEASED)[number]): Promise<ProgressStore> {
  await leave(version, log, small);
  store = new ProgressStore();
  await store.load();
  return store;
}

describe.each(RELEASED)('what version $version of the log left', (released) => {
  it('is there to the last entry, and stays as it was when more is learned', async () => {
    const { log } = released;
    const store = await open(released);
    expect(store.state).toMatchObject({ problem: undefined, ready: true, unreadable: 0 });
    expect(store.state.history).toEqual(log);
    await store.record(recordEpisode(emptyHistory(), 'fixture-lunch', new Date()));
    const { lists } = await readSaved();
    for (const [list, entries] of Object.entries(log)) {
      expect(lists[list], list).toEqual(expect.arrayContaining([...entries]));
    }
    expect(lists.episodes).toHaveLength(log.episodes.length + 1);
  });

  it('is there with the reminders', async () => {
    await open(released);
    expect(readReminders()).toEqual(SMALL['tradeoff-reminders']);
  });
});

describe.each(RELEASED.slice(1))('beside version $version of the log', (released) => {
  it('every small thing is still there', async () => {
    await open(released);
    expect(readPlace('fixture-lunch')).toEqual(PLACE);
    expect(answered.read()).toEqual(ANSWERED);
    expect(readSessions()).toEqual(SESSIONS);
    expect(firstTestChoice.read()).toBe('later');
  });

  it('the place in a half-done episode is, and Today opens on it', async () => {
    const store = await open(released);
    render(<App store={store} content={Promise.resolve(fixtureContent())} />);
    await waitFor(() => {
      expect(document.querySelector('.hero')?.textContent).toContain('1 of 4 parts done');
    });
    expect(screen.getByRole('button', { name: 'Go on' })).toBeTruthy();
  });
});
