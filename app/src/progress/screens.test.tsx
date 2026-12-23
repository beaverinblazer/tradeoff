import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import * as updates from '../offline/updates.ts';
import { emptyHistory } from '../schedule/history.ts';
import { DATABASE, add } from './database.ts';
import { answer, answers, everyKind, fileOf } from './fixture.ts';
import { VERSION } from './log.ts';
import { ProgressStore } from './store.ts';
import { whatIsIn } from './words.ts';

let store: ProgressStore;

/** The app at a screen, with a log that is read. */
async function open(hash: string) {
  store = new ProgressStore();
  location.hash = hash;
  render(<App store={store} content={Promise.resolve(undefined)} />);
  await store.load();
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('scrollTo', () => undefined);
  // Soon after the made-up answers, so that no reminder is due.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-03T12:00:00.000Z') });
});

afterEach(() => {
  cleanup();
  store.close();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  location.hash = '';
});

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const page = () => document.body.textContent;
const says = (text: string | RegExp) =>
  waitFor(() => {
    expect(page()).toMatch(text);
  });
const choose = (file: File) => {
  fireEvent.change(screen.getByLabelText('Choose a file exported from Tradeoff'), {
    target: { files: [file] },
  });
};

describe('the back-up page', () => {
  it('says that an app added from Safari starts with no progress, and how to take it along', async () => {
    await open('#/backup');
    await says(/On your home screen.*starts with no progress.*export here, then import/);
  });
});

describe('import', () => {
  it('says what a file adds before it does, and adds it on the learner’s word', async () => {
    await add(answers(0, 2));
    await open('#/backup');
    choose(fileOf(everyKind()));
    await says('fixture.json adds 1 answer, 1 episode and 1 AI session. 2 entries in it are here');
    expect(store.state.history).toEqual(answers(0, 2));

    fireEvent.click(button('Add to my progress'));
    await says('Done: 3 entries added.');
    expect(store.state.history).toEqual(everyKind());
    await waitFor(() => {
      expect(document.activeElement?.textContent).toBe('Done: 3 entries added.');
    });
    expect(screen.queryByRole('button', { name: 'Add to my progress' })).toBeNull();
  });

  it('counts as a copy on the back-up page, in the words of the reminder', async () => {
    await open('#/backup');
    await says('You have not exported yet.');
    choose(fileOf(everyKind()));
    await waitFor(() => button('Add to my progress'));
    fireEvent.click(button('Add to my progress'));
    await says('Your last copy of your progress is from 3 December 2026.');
    expect(page()).not.toContain('You have not exported yet.');
  });

  it('changes nothing when it is cancelled', async () => {
    await open('#/backup');
    choose(fileOf(everyKind()));
    await waitFor(() => button('Cancel'));
    fireEvent.click(button('Cancel'));
    await says('Nothing was added.');
    expect(store.state.history).toEqual(emptyHistory());
  });

  it('offers nothing when everything is here already', async () => {
    await add(everyKind());
    await open('#/backup');
    choose(fileOf(everyKind()));
    await says('fixture.json has nothing new to add. 5 entries in it are here already.');
    expect(screen.queryByRole('button', { name: 'Add to my progress' })).toBeNull();
  });

  it('says why a file is refused, and that nothing was changed', async () => {
    const fetching = vi.spyOn(updates, 'fetchNewest').mockResolvedValue();
    await open('#/backup');
    choose(new File(['{"app":'], 'half.json'));
    await says(/half\.json: This file is damaged or cut off.* Nothing was changed\./);
    choose(fileOf(everyKind(), VERSION + 1));
    await says(/fixture\.json: This file is from a newer version/);
    // For the reload that this message asks for.
    expect(fetching).toHaveBeenCalledOnce();
  });

  it('says how many entries of a file can’t be read before adding the rest', async () => {
    await open('#/backup');
    const log = {
      app: 'tradeoff',
      version: VERSION,
      ...answer(0),
      sessions: [{ at: 'yesterday' }],
    };
    choose(new File([JSON.stringify(log)], 'fixture.json'));
    await says(
      'adds 1 answer. 1 entry in it can’t be read and will be left out, so keep the file.',
    );
  });

  it('says that nothing was added when the browser could not save it', async () => {
    await open('#/backup');
    choose(fileOf(everyKind()));
    await waitFor(() => button('Add to my progress'));
    vi.stubGlobal('indexedDB', undefined);
    fireEvent.click(button('Add to my progress'));
    await says('Nothing was added. This window does not let Tradeoff save');
    expect(store.state.history).toEqual(emptyHistory());
  });
});

it('import waits until the saved log is open', async () => {
  vi.stubGlobal('indexedDB', undefined);
  await open('#/backup');
  await says('You can import once your saved progress is open.');
  expect(screen.queryByLabelText('Choose a file exported from Tradeoff')).toBeNull();
});

describe('export', () => {
  it('says how many entries can’t be read, and that they go along', async () => {
    await add({ ...answers(0, 3), episodes: [{ at: 'yesterday' } as never] });
    await open('#/backup');
    await says('1 more entry can’t be read; the file will hold that as it is.');
  });

  it('says so when it fails, and does not count', async () => {
    await add(everyKind());
    await open('#/backup');
    vi.spyOn(store, 'export').mockRejectedValue(new Error('FIXTURE'));
    fireEvent.click(button('Export to a file'));
    await says('The export failed, and there is no file.');
    expect(store.state.memo.exported).toBeUndefined();
  });

  it('hands the browser a file with the whole log, and remembers the day', async () => {
    await add(everyKind());
    await open('#/backup');
    let blob: Blob | undefined;
    URL.createObjectURL = (made) => {
      blob = made as Blob;
      return 'blob:fixture';
    };
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    fireEvent.click(button('Export to a file'));
    await says('Look for tradeoff-progress-2026-12-03.json in your downloads. If it is not there,');
    expect(click).toHaveBeenCalledTimes(1);
    expect(JSON.parse((await blob?.text()) ?? '')).toMatchObject({ ...everyKind() });
    await says('Your last copy of your progress is from 3 December 2026.');
  });

  it('says so when there is nothing yet, and does not count as an export', async () => {
    await open('#/backup');
    fireEvent.click(button('Export to a file'));
    await says('There is nothing to export yet.');
    expect(store.state.memo.exported).toBeUndefined();
  });
});

describe('the messages above every screen', () => {
  it('are not there when all is well', async () => {
    await add(answers(0, 3));
    await open('#/today');
    expect(screen.getByRole('alert').textContent).toBe('');
    expect(screen.getByRole('main').textContent).not.toMatch(/Back up/);
  });

  it('say what is not saved, why and what to do; trying again saves it', async () => {
    await open('#/today');
    const real = globalThis.indexedDB;
    vi.stubGlobal('indexedDB', undefined);
    await store.record(answers(0, 3));
    const alert = screen.getByRole('alert');
    await waitFor(() => {
      expect(alert.textContent).toMatch(/Not saved yet: 3 answers\. This window does not let/);
    });
    expect(alert.textContent).toMatch(/An export holds what is not saved/);
    expect(screen.getByRole('main').querySelector('a[href="#/backup"]')).toBeTruthy();
    vi.stubGlobal('indexedDB', real);
    fireEvent.click(button('Try again'));
    await waitFor(() => {
      expect(alert.textContent).toBe('');
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('main'));
    });
  });

  /** A newer version takes the log over, as another tab would. */
  const upgrade = () =>
    new Promise<void>((resolve) => {
      const request = indexedDB.open(DATABASE, VERSION + 1);
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
    });
  const actions = () =>
    [...screen.getByRole('alert').querySelectorAll('button, a')].map((part) => part.textContent);

  it('offer a reload when a newer version saved the log, not another try', async () => {
    await add(answers(0, 3));
    await upgrade();
    await open('#/today');
    await says('It is safe. Reload the page');
    expect(actions()).toEqual(['Reload', 'Back up']);
    const fetching = vi.spyOn(updates, 'fetchNewest').mockReturnValue(new Promise(() => undefined));
    fireEvent.click(button('Reload'));
    expect(fetching).toHaveBeenCalledOnce();
  });

  it('put the copy before the reload when a reload would lose something', async () => {
    await add(answers(0, 3));
    await open('#/today');
    await upgrade();
    await store.record(answer(3));
    await says(/Not saved yet: 1 answer\..*Before you reload, export to a file\./);
    expect(page()).not.toMatch(/It is safe/);
    expect(actions()).toEqual(['Back up', 'Reload']);
  });

  it('have the browser ask before a tab with something unsaved is closed', async () => {
    await open('#/today');
    const closing = () => !dispatchEvent(new Event('beforeunload', { cancelable: true }));
    expect(closing()).toBe(false);
    vi.stubGlobal('indexedDB', undefined);
    await store.record(answer(0));
    expect(closing()).toBe(true);
  });

  it('leave the reminder out where something runs, and have it on Today', async () => {
    vi.setSystemTime(new Date('2026-12-15T12:00:00.000Z'));
    await add(answers(0, 3));
    await open('#/test/first');
    const reminder = () => page().includes('is only in this browser.');
    await says('nothing to learn here yet');
    expect(reminder()).toBe(false);
    location.hash = '#/today';
    await waitFor(() => {
      expect(reminder()).toBe(true);
    });
  });

  it('leave the reminder out while there is a problem, and on the back-up page', async () => {
    vi.setSystemTime(new Date('2026-12-15T12:00:00.000Z'));
    await add(answers(0, 3));
    await open('#/today');
    await waitFor(() => button('Not now'));
    vi.stubGlobal('indexedDB', undefined);
    await store.record(answer(3));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();
    });
    cleanup();
    store.close();
    vi.stubGlobal('indexedDB', new IDBFactory());
    await add(answers(0, 3));
    await open('#/backup');
    await says('Here now: 3 answers.');
    expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();
  });

  it('tell of entries that can’t be read until the learner has seen it', async () => {
    await add({ ...answers(0, 3), episodes: [{ at: 'yesterday' } as never] });
    await open('#/today');
    await says('1 saved entry can’t be read. Nothing was deleted');
    fireEvent.click(button('OK'));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('');
    });
    cleanup();
    store.close();
    await open('#/today');
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('remind of an export after two weeks, and go away with “Not now”', async () => {
    vi.setSystemTime(new Date('2026-12-15T12:00:00.000Z'));
    await add(answers(0, 3));
    await open('#/today');
    await says('Your progress (3 answers so far) is only in this browser.');
    button('Not now').focus();
    fireEvent.click(button('Not now'));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();
    });
    // The button is gone, so the keyboard goes on from the start of the screen.
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });
});

describe('what the browser keeps', () => {
  it('says whether it has agreed, and what to do when it has not', async () => {
    const persist = vi.fn(() => Promise.resolve(false));
    vi.spyOn(globalThis, 'navigator', 'get').mockReturnValue({
      storage: { persisted: () => Promise.resolve(false), persist },
    } as unknown as Navigator);
    await open('#/backup');
    await waitFor(() => button('Ask it to keep my progress'));
    fireEvent.click(button('Ask it to keep my progress'));
    await says('It has not agreed to keep it for now.');
    persist.mockReturnValue(Promise.resolve(true));
    fireEvent.click(button('Ask it to keep my progress'));
    await says('This browser has agreed not to clear your progress by itself.');
    expect(screen.queryByRole('button', { name: 'Ask it to keep my progress' })).toBeNull();
  });

  it('says that a private window forgets everything', async () => {
    await open('#/backup');
    await says('A private window forgets it when you close it');
  });
});

it('what a log holds is said without what there is none of', () => {
  expect(whatIsIn(emptyHistory())).toBe('nothing');
  expect(whatIsIn(answers(0, 1200))).toBe('1,200 answers');
  expect(whatIsIn({ ...everyKind(), sessions: [] })).toBe('3 answers and 1 episode');
});
