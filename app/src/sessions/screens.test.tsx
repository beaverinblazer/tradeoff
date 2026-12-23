import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { IDBFactory } from 'fake-indexeddb';
import type { ComponentChild } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Given } from '../cards/grade.ts';
import { fork, library, messy, shift } from '../cards/fixture.ts';
import { ProgressStore } from '../progress/store.ts';
import { deckOf } from '../schedule/deck.ts';
import {
  type History,
  type Scoring,
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from '../schedule/history.ts';
import { planDay } from '../schedule/plan.ts';
import { AfterCard } from './AfterCard.tsx';
import { checkDigit } from './code.ts';
import { DefendScreen } from './DefendScreen.tsx';
import { FLAWS, PITCH_FLAWS, course } from './fixture.ts';
import { CONFIDENTIAL } from './kinds.ts';
import { changeMemo, readMemo } from './memo.ts';
import { sessionPrompt } from './prompt.ts';
import { SessionScreen } from './SessionScreen.tsx';
import { Sessions } from './Sessions.tsx';
import { COACHING } from './words.ts';

const TODAY = '2026-12-22';
const TOMORROW = '2026-12-23';
const NOW = new Date(2026, 11, 22, 12);

const stores: ProgressStore[] = [];
/** What the old copy would take: the text selected in the box it makes. */
const copied = vi.fn<(text: string) => boolean>();
const written = vi.fn<(text: string) => Promise<void>>();
const shared = vi.fn<(data: { text: string }) => Promise<void>>();

/** jsdom has neither copying nor layout. */
const define = (thing: object, name: string, value: unknown) => {
  Object.defineProperty(thing, name, { value, configurable: true, writable: true });
};

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  copied.mockReturnValue(true);
  written.mockResolvedValue();
  define(document, 'execCommand', () => {
    const box = document.activeElement;
    return box instanceof HTMLTextAreaElement && copied(box.value);
  });
  define(navigator, 'clipboard', { writeText: written });
  define(Element.prototype, 'scrollIntoView', () => undefined);
});

afterEach(() => {
  cleanup();
  for (const store of stores.splice(0)) store.close();
  changeMemo({ chat: undefined, putOff: {}, defend: undefined });
  localStorage.clear();
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(navigator, 'share');
  vi.useRealTimers();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  location.hash = '';
});

/** The history after these episodes, one card on decision 13 among them. */
const after = (...episodes: string[]): History => {
  const yesterday = new Date(2026, 11, 21, 12);
  const answered = recordAnswer(
    emptyHistory(),
    {
      topic: 13,
      scenario: fork.id,
      card: 'fork',
      part: 'new',
      result: 'right',
      confidence: 'high',
    },
    yesterday,
  );
  return episodes.reduce((log, id) => recordEpisode(log, id, yesterday), answered);
};
const RUSH = ['fixture-start', 'fixture-rush'];

async function show(screenWith: (store: ProgressStore) => ComponentChild, log = emptyHistory()) {
  const store = new ProgressStore();
  stores.push(store);
  await store.load();
  await store.record(log);
  return { store, ...render(<>{screenWith(store)}</>) };
}
const session = (number: number, log?: History) =>
  show((store) => <SessionScreen number={number} course={course} store={store} />, log);

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const link = (name: string | RegExp) => screen.getByRole<HTMLAnchorElement>('link', { name });
const page = () => document.body.textContent;
/** Clicks a link that would open a chat, and stops it there. */
const open = (name: string | RegExp) => {
  const clicked = new MouseEvent('click', { bubbles: true, cancelable: true });
  let isOpened = false;
  const stop = (event: Event) => {
    isOpened = !event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener('click', stop, { once: true });
  fireEvent(link(name), clicked);
  return isOpened;
};
const paste = (text: string) =>
  fireEvent.input(screen.getByLabelText('Paste result'), { target: { value: text } });
const signed = (body: string) => `${body}-K${checkDigit(body)}`;
const CODE = signed('TR1-S02-4.3.2.4-W13');

const bossPrompt = () => {
  const boss = course.sessions.find(({ number }) => number === 2);
  if (!boss) throw new Error('the fixture has no boss fight');
  return sessionPrompt(boss, course.decisions);
};

describe('into the chat', () => {
  it('the chat app is picked once, can be changed, and stays in this browser only', async () => {
    const { store, unmount } = await session(2, after(...RUSH));
    expect(screen.queryByRole('link', { name: 'Start session' })).toBeNull();
    fireEvent.click(button('ChatGPT'));
    expect(link('Start session').href).toMatch(/^https:\/\/chatgpt\.com\/\?q=/);
    expect(document.activeElement).toBe(link('Start session'));
    unmount();

    render(<SessionScreen number={2} course={course} store={store} />);
    fireEvent.click(button('Use another chat app'));
    fireEvent.click(button('Claude'));
    expect(link('Start session').href).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
    expect(JSON.stringify(store.state.history)).not.toMatch(/claude|chatgpt/);
  });

  it('Start copies the whole prompt, and opens the chat with it in a tab of its own', async () => {
    changeMemo({ chat: 'claude' });
    await session(2, after(...RUSH));
    expect(open('Start session')).toBe(true);
    expect(copied).toHaveBeenCalledExactlyOnceWith(bossPrompt());
    const start = link('Start session');
    expect(new URL(start.href).searchParams.get('q')).toBe(bossPrompt());
    expect(start.target).toBe('_blank');
    expect(start.rel).toBe('noopener noreferrer');
    expect(page()).toContain('The prompt is copied, and Claude opens with it in its box.');
    expect(document.querySelectorAll('body > textarea')).toHaveLength(0);
  });

  it('a browser that copies only slowly copies first, and then offers the chat', async () => {
    changeMemo({ chat: 'claude' });
    copied.mockReturnValue(false);
    await session(2, after(...RUSH));
    expect(open('Start session')).toBe(false);
    await waitFor(() => link('Open Claude'));
    expect(written).toHaveBeenCalledExactlyOnceWith(bossPrompt());
    expect(new URL(link('Open Claude').href).searchParams.get('q')).toBe(bossPrompt());
  });

  it('when nothing can be copied it says so, and what to do instead', async () => {
    changeMemo({ chat: 'claude' });
    copied.mockReturnValue(false);
    written.mockRejectedValue(new Error('no'));
    await session(2, after(...RUSH));
    open('Start session');
    await waitFor(() => link('Open Claude'));
    expect(page()).toContain('did not let Tradeoff copy the prompt');
    expect(page()).toContain('choose “See the prompt” and copy it by hand');
  });

  it('a phone with a share sheet can share the prompt, a desk is not offered it', async () => {
    changeMemo({ chat: 'claude' });
    define(navigator, 'share', shared);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const desk = await session(2, after(...RUSH));
    expect(screen.queryByRole('button', { name: 'Share the prompt' })).toBeNull();
    desk.unmount();

    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)' }));
    shared.mockRejectedValueOnce(new Error('no')).mockResolvedValue();
    render(<SessionScreen number={2} course={course} store={desk.store} />);
    fireEvent.click(button('Share the prompt'));
    await waitFor(() => {
      expect(page()).toContain('could not share the prompt');
    });
    fireEvent.click(button('Share the prompt'));
    await waitFor(() => {
      expect(page()).toContain('Choose Claude in the share sheet');
    });
    expect(shared).toHaveBeenLastCalledWith({ text: bossPrompt() });
  });

  it('closing the share sheet is no failure', async () => {
    changeMemo({ chat: 'claude' });
    define(navigator, 'share', shared);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    shared.mockRejectedValue(new DOMException('closed', 'AbortError'));
    await session(2, after(...RUSH));
    fireEvent.click(button('Share the prompt'));
    await waitFor(() => {
      expect(page()).toContain('Choose Claude in the share sheet');
    });
    expect(page()).not.toContain('could not share');
  });

  it('the installed Claude app has a link of its own, with the same prompt', async () => {
    changeMemo({ chat: 'claude' });
    await session(2, after(...RUSH));
    const { href } = link('In the Claude app');
    expect(href.startsWith('claude://claude.ai/new?q=')).toBe(true);
    expect(new URL(href).searchParams.get('q')).toBe(bossPrompt());
    fireEvent.click(button('Use another chat app'));
    fireEvent.click(button('ChatGPT'));
    expect(screen.queryByRole('link', { name: /^In the/ })).toBeNull();
  });

  it('the app itself sends nothing anywhere', async () => {
    const send = vi.fn();
    for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket']) vi.stubGlobal(name, send);
    define(navigator, 'sendBeacon', send);
    changeMemo({ chat: 'claude' });
    await session(2, after(...RUSH));
    open('Start session');
    paste(CODE);
    expect(page()).toContain('done');
    expect(send).not.toHaveBeenCalled();
  });
});

describe('the session’s screen', () => {
  it('says what it is, how long it takes and what is needed', async () => {
    await session(2, after(...RUSH));
    expect(page()).toContain('Boss fight · about 15 minutes');
    expect(page()).toMatch(/You question it until you find them/);
    expect(page()).toMatch(/You need: Nothing but the chat/);
  });

  it('a mock review says that it takes twice as long', async () => {
    await session(1);
    expect(page()).toContain('Mock review · about 30 minutes');
  });

  it('says of every kind how long it takes: none promises more than it holds', async () => {
    const all = course.episodes.map(({ id }) => id);
    const told: Record<string, string | undefined> = {};
    for (const { number, kind } of course.sessions) {
      const { unmount } = await session(number, after(...all));
      told[kind] = /about \d+ minutes/.exec(page())?.[0];
      unmount();
    }
    expect(told).toEqual({
      'mock-review': 'about 30 minutes',
      'boss-fight': 'about 15 minutes',
      'your-design': 'about 15 minutes',
      'field-mission': 'about 10 minutes',
      'teach-back': 'about 10 minutes',
      'challenge-drill': 'about 10 minutes',
    });
  });

  it('of a drill says that three designs are pitched', async () => {
    await session(6, after(...course.episodes.map(({ id }) => id)));
    expect(page()).toContain('The chat pitches three designs, one after the other');
  });

  it('a field mission says to keep work private, no other kind does', async () => {
    const all = course.episodes.map(({ id }) => id);
    for (const { number, kind } of course.sessions) {
      const { unmount } = await session(number, after(...all));
      expect(page().includes(CONFIDENTIAL), kind).toBe(kind === 'field-mission');
      unmount();
    }
  });

  it('shows the case where the learner prepares it, and not where it is the chat’s to tell', async () => {
    const all = course.episodes.map(({ id }) => id);
    for (const one of course.sessions) {
      const { unmount } = await session(one.number, after(...all));
      const isPrepared = ['your-design', 'teach-back', 'field-mission'].includes(one.kind);
      const told = one.case === undefined ? one.pitches : [one.case];
      expect(told.length, one.kind).toBeGreaterThan(0);
      for (const text of told) expect(page().includes(text), one.kind).toBe(isPrepared);
      unmount();
    }
  });

  it('keeps the hidden flaws out of sight until the result is in', async () => {
    changeMemo({ chat: 'claude' });
    await session(2, after(...RUSH));
    for (const flaw of FLAWS) expect(page()).not.toContain(flaw);
    paste(CODE);
    for (const flaw of FLAWS) expect(page()).toContain(flaw);
  });

  it('a drill’s result says what was wrong with each of its designs', async () => {
    changeMemo({ chat: 'claude' });
    await session(6, after(...course.episodes.map(({ id }) => id)));
    paste('TR1-S06-3.3.3.3-W0-K9');
    expect(page()).toContain('What was wrong with the designs');
    for (const flaw of PITCH_FLAWS) expect(page()).toContain(flaw);
  });

  it('the prompt is shown only after a warning that it gives the answers away', async () => {
    changeMemo({ chat: 'claude' });
    await session(2, after(...RUSH));
    fireEvent.click(button('See the prompt'));
    expect(screen.getByRole('alert').textContent).toMatch(/gives the answers away/);
    expect(document.querySelector('.prompt')).toBeNull();
    fireEvent.click(button('Show it anyway'));
    const box = screen.getByLabelText<HTMLTextAreaElement>(/^The prompt/);
    expect(box.value).toBe(bossPrompt());
    expect(document.activeElement).toBe(box);
  });

  it('comes with its episode, not before, and an unknown one is no error', async () => {
    const early = await session(2, after('fixture-start'));
    expect(page()).toContain('This session comes after the episode “FIXTURE: twelve o’clock”.');
    early.unmount();
    await session(77);
    expect(page()).toContain('There is no such session.');
  });

  it('before the final test, a session of the closing unit is no session, and its episode is not named', async () => {
    const tested = {
      ...course,
      course: { ...course.course, tests: { weekZero: [], final: [fork.id] } },
    };
    const six = (log: History) =>
      show((store) => <SessionScreen number={6} course={tested} store={store} />, log);
    const loading = new ProgressStore();
    stores.push(loading);
    render(<SessionScreen number={6} course={tested} store={loading} />);
    expect(page()).toContain('One moment');
    expect(screen.getByRole('link', { name: 'Back to Today' })).toBeTruthy();
    expect(page()).not.toContain('gift cards');
    cleanup();

    await six(after(...RUSH));
    expect(page()).toContain('There is no such session.');
    expect(page()).not.toMatch(/gift cards|one more/);
    cleanup();

    const answer = {
      topic: 13,
      scenario: fork.id,
      card: 'fork',
      part: 'final-test',
      result: 'right',
      confidence: 'high',
    } as const;
    await six(recordAnswer(after(...RUSH), answer, NOW));
    expect(page()).toContain('This session comes after the episode “FIXTURE: one more”.');
  });

  it('put off, it lets the next episode come and stays in the list', async () => {
    location.hash = '#/session/2';
    const log = after(...RUSH);
    const { store, unmount } = await session(2, log);
    const plan = () => planDay(deckOf(course), store.state.history, TODAY, readMemo().putOff);
    expect(plan()).toMatchObject({ session: 2, episode: undefined });
    fireEvent.click(button('Not now'));
    expect(location.hash).toBe('#/day');
    expect(plan()).toMatchObject({ session: undefined, episode: 'fixture-rain' });
    expect(store.state.history).toEqual(log);
    unmount();
    render(<Sessions course={course} store={store} />);
    expect(link('FIXTURE: the order chain').getAttribute('href')).toBe('#/session/2');
  });
});

describe('the session of the month, on its screen', () => {
  const EARLIER = '3 October 2026';
  const ALL = course.episodes.map(({ id }) => id);
  const old = (more: Partial<Scoring> = {}): Scoring => ({
    scores: [1, 2, 2, 1],
    chat: 'claude',
    prompt: '2.3',
    source: 'code',
    ...more,
  });
  /** Everything was done in autumn, session 2 first and worst; `scoring` is what it got then. */
  function finished(scoring: Scoring | undefined = old()) {
    const autumn = (day: number) => new Date(2026, 9, day, 12);
    const log = ALL.reduce((all, id) => recordEpisode(all, id, autumn(1)), emptyHistory());
    return [3, 4, 5, 6].reduce(
      (all, number, i) =>
        recordSession(all, number, [], autumn(4 + i), old({ scores: [4, 4, 4, 4] })),
      recordSession(log, 2, [13], autumn(3), scoring),
    );
  }
  beforeEach(() => {
    changeMemo({ chat: 'claude' });
  });

  it('starts afresh, and shows how it went before only beside the new scores', async () => {
    const { store } = await session(2, finished());
    expect(planDay(deckOf(course), store.state.history, TODAY).monthly).toBe(2);
    expect(link('Start session')).toBeTruthy();
    expect(page()).toContain(`You did it on ${EARLIER}. Your scores from then are shown beside`);
    expect(page()).not.toMatch(/\d of 4|points|Weak decisions/);
    for (const flaw of FLAWS) expect(page()).not.toContain(flaw);

    paste(CODE);
    const lines = [...document.querySelectorAll('.given-scores > div')];
    expect(lines.map((line) => line.querySelector('strong')?.textContent)).toEqual([
      '4 of 4',
      '3 of 4',
      '2 of 4',
      '4 of 4',
    ]);
    expect(lines.map((line) => line.querySelector('.earlier')?.textContent)).toEqual(
      [1, 2, 2, 1].map((score) => `${score} of 4 on ${EARLIER}`),
    );
    expect(page()).toContain(`13 of 16 points. On ${EARLIER} it was 6 of 16.`);
    expect(store.state.history.sessions).toHaveLength(6);
  });

  it('of a session that has changed since, only the sums stand beside each other', async () => {
    await session(2, finished(old({ prompt: '1.3', scores: [1, 2, 2] })));
    paste(CODE);
    expect(document.querySelectorAll('.earlier')).toHaveLength(0);
    expect(page()).toContain(
      `13 of 16 points. On ${EARLIER} it was 5 of 12, in another version of this session`,
    );
    // The new result is of the version on the screen, so what was wrong with its design may be told.
    for (const flaw of FLAWS) expect(page()).toContain(flaw);
  });

  it('done before there were scores, it promises none and shows none', async () => {
    const log = finished();
    const [first, ...others] = log.sessions;
    if (!first) throw new Error('no session');
    const { at, day, session: number, weak } = first;
    await session(2, { ...log, sessions: [{ at, day, session: number, weak }, ...others] });
    expect(page()).toContain(`You did it on ${EARLIER}.`);
    expect(page()).not.toContain('Your scores from then');
    paste(CODE);
    expect(page()).toContain('4 of 4');
    expect(page()).not.toMatch(/On 3 October|points/);
  });

  it('put off, it leads back to Today, says when one comes again, and adds nothing to the log', async () => {
    location.hash = '#/session/2';
    const { store } = await session(2, finished());
    const before = store.state.history;
    expect(page()).toContain('Your day goes on without it.');
    expect(page()).toContain('Today offers one again in a week.');
    expect(page()).not.toContain('next episode');
    fireEvent.click(button('Not now'));
    expect(location.hash).toBe('#/today');
    expect(store.state.history).toEqual(before);
    expect(planDay(deckOf(course), before, TODAY, readMemo().putOff).monthly).toBeUndefined();
  });

  it('another one done before still opens with its last result', async () => {
    await session(3, finished());
    expect(page()).toContain('4 of 4');
    expect(button('Do it again')).toBeTruthy();
  });

  it('one that waits promises no next episode, for there is none', async () => {
    const log = finished();
    await session(5, { ...log, sessions: log.sessions.filter((one) => one.session !== 5) });
    expect(page()).toContain('once a month Today offers one of them');
    expect(page()).not.toContain('next episode');
  });

  it('put off on the day of the last episode, it is said to come up again in a week', async () => {
    const today = ALL.reduce((all, id) => recordEpisode(all, id, NOW), emptyHistory());
    await session(5, today);
    expect(page()).toContain(
      'go on with your day. It stays in the list of AI sessions, and comes up',
    );
    expect(page()).not.toMatch(/next episode|once a month/);
  });

  it('the list says that Today offers one a month, and no more that the story brings one', async () => {
    const mock = recordSession(finished(), 1, [], new Date(2026, 9, 2, 12));
    await show((store) => <Sessions course={course} store={store} />, mock);
    expect(page()).toContain('Once a month, Today offers one to do again.');
    expect(page()).not.toContain('comes with the story');
  });
});

describe('the way back', () => {
  beforeEach(() => {
    changeMemo({ chat: 'claude' });
  });

  it('a good code in a whole message is saved at once, with all that goes with it', async () => {
    const { store } = await session(2, after(...RUSH));
    paste(`Here you are:\n\`\`\`\n${CODE}\n\`\`\``);
    expect(store.state.history.sessions).toEqual([
      {
        at: NOW.toISOString(),
        day: TODAY,
        session: 2,
        weak: [13],
        scores: [4, 3, 2, 4],
        chat: 'claude',
        prompt: '2.3',
        source: 'code',
      },
    ]);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('FIXTURE: the order chain: done');
    expect(document.activeElement).toBe(heading);
  });

  it('its weak decisions are in the next day’s reviews', async () => {
    const { store } = await session(2, after(...RUSH));
    const reviews = () => planDay(deckOf(course), store.state.history, TOMORROW).reviews;
    paste(CODE);
    expect(reviews()[0]?.topic).toBe(13);
  });

  it('a refused code saves nothing and says why, and a good one after it is taken', async () => {
    const { store } = await session(2, after(...RUSH));
    paste(CODE.replace(/K\d$/, 'K5'));
    expect(screen.getByText(/last digit does not fit/).getAttribute('role')).toBe('status');
    expect(store.state.history.sessions).toEqual([]);
    paste(CODE);
    expect(store.state.history.sessions).toHaveLength(1);
  });

  it('what is pasted is never shown as part of the page', async () => {
    await session(2, after(...RUSH));
    paste('<img src="x" onerror="alert(1)"><b>TR1-S02-9</b>');
    expect(document.querySelector('img, b')).toBeNull();
    expect(screen.getByText(/The code is not whole/).innerHTML).not.toContain('<');
  });

  it('the same code pasted again adds nothing, another result does', async () => {
    const { store } = await session(2, after(...RUSH));
    paste(CODE);
    fireEvent.click(button('Do it again'));
    expect(document.activeElement?.textContent).toBe('FIXTURE: the order chain');
    paste(CODE);
    expect(page()).toContain('This result is saved already, so nothing was added.');
    expect(page()).toContain('If you did the session again and got the same, tap the scores in');
    expect(store.state.history.sessions).toHaveLength(1);
    paste(signed('TR1-S02-4.4.4.4-W0'));
    expect(store.state.history.sessions).toHaveLength(2);
  });

  it('without a code the scores and weak decisions are tapped in, and told apart', async () => {
    const { store } = await session(2, after(...RUSH));
    fireEvent.click(button('No code? Tap the scores in'));
    const lines = screen.getAllByRole('group').filter((one) => one.querySelector('[type=radio]'));
    expect(lines).toHaveLength(4);
    expect(lines[0]?.contains(document.activeElement)).toBe(true);

    fireEvent.click(button('Save my result'));
    expect(store.state.history.sessions).toEqual([]);
    lines.forEach((line, i) => fireEvent.click(within(line).getByLabelText(String(i))));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button('Save my result'));
    expect(store.state.history.sessions).toMatchObject([
      { session: 2, scores: [0, 1, 2, 3], weak: [13], source: 'self' },
    ]);
    expect(page()).toContain('You tapped these in yourself.');
  });

  it('scores are called coaching notes, not measurements', async () => {
    expect(COACHING).toMatch(/coaching notes, not measurements/);
    await session(2, after(...RUSH));
    paste(CODE);
    expect(page()).toContain(COACHING);
  });

  it('scores from an older prompt are shown without today’s words for them', async () => {
    const old: Scoring = { scores: [4, 3], chat: 'claude', prompt: '1.1', source: 'code' };
    await session(2, recordSession(after(...RUSH), 2, [], NOW, old));
    expect(page()).toContain('4 of 4');
    expect(page()).toContain('Line 2 of the guide then');
    expect(page()).not.toContain('Finds');
  });

  it('an old result does not show the flaws of a newer version', async () => {
    const old: Scoring = { scores: [4, 3], chat: 'claude', prompt: '1.1', source: 'code' };
    await session(2, recordSession(after(...RUSH), 2, [], NOW, old));
    for (const flaw of FLAWS) expect(page()).not.toContain(flaw);
    expect(page()).toContain('This session has changed since you did it.');
  });

  it('new words of the app’s own do not hide the flaws of a design that is the same', async () => {
    const old: Scoring = { scores: [4, 3], chat: 'claude', prompt: '2.1', source: 'code' };
    await session(2, recordSession(after(...RUSH), 2, [], NOW, old));
    for (const flaw of FLAWS) expect(page()).toContain(flaw);
  });

  it('a session done before there were scores is still done', async () => {
    await session(2, recordSession(after(...RUSH), 2, [13], NOW));
    expect(page()).toContain('done');
    expect(page()).not.toContain('of 4');
  });

  it('waits for the chat app, which is kept with the scores', async () => {
    changeMemo({ chat: undefined });
    await session(2, after(...RUSH));
    expect(screen.queryByLabelText('Paste result')).toBeNull();
    fireEvent.click(button('Claude'));
    expect(screen.getByLabelText('Paste result')).toBeTruthy();
  });
});

describe('a session saved while the clock was far ahead', () => {
  const ahead = () =>
    recordSession(after(...RUSH), 2, [13], new Date(2027, 0, 21, 12), {
      scores: [4, 3, 2, 4],
      chat: 'claude',
      prompt: '1.1',
      source: 'code',
    });

  it('can be done or put off, as the plan asks for it, and its code is taken again', async () => {
    const { store } = await session(2, ahead());
    expect(page()).not.toContain('order chain: done');
    expect(button('Not now')).toBeTruthy();
    fireEvent.click(button('Claude'));
    paste(CODE);
    expect(page()).toContain('order chain: done');
    expect(store.state.history.sessions).toHaveLength(2);
  });

  it('stands among those that wait', async () => {
    const log = recordSession(ahead(), 1, [], NOW);
    await show((store) => <Sessions course={course} store={store} />, log);
    const [waiting, done] = screen.getAllByRole('list');
    expect(waiting?.textContent).toContain('the order chain');
    expect(done?.textContent).not.toContain('the order chain');
  });
});

describe('the list of sessions', () => {
  it('has those that wait and those done, and none that is still to come', async () => {
    const log = recordSession(after(...RUSH), 1, [], NOW);
    await show((store) => <Sessions course={course} store={store} />, log);
    const [waiting, done] = screen.getAllByRole('list');
    expect(waiting?.textContent).toContain('the order chain');
    expect(done?.textContent).toContain('cars by the minute');
    expect(page()).not.toContain('who waits for whom');
  });

  it('says of each that waits how long it takes: a drill is no mock review', async () => {
    const log = after(...course.episodes.map(({ id }) => id));
    await show((store) => <Sessions course={course} store={store} />, log);
    const rows = screen.getAllByRole('listitem').map(({ textContent }) => textContent);
    const rowOf = (title: string) => rows.find((row) => row.includes(title));
    expect(rowOf('gift cards')).toContain('Challenge drill, about 10 minutes');
    expect(rowOf('cars by the minute')).toContain('Mock review, about 30 minutes');
  });
});

describe('from a card', () => {
  const given: Given = { picks: ['B'], reason: 'apart' };
  const onCard = (more: Partial<Parameters<typeof AfterCard>[0]> = {}) =>
    render(
      <AfterCard
        scenario={fork}
        library={library}
        planned={{ part: 'review' }}
        given={given}
        confidence="high"
        defends={2}
        {...more}
      />,
    );
  const defend = (store: ProgressStore) => <DefendScreen course={course} store={store} />;
  const D_CODE = signed('TR1-D13-4.3.2');

  it('Defend is offered after a fork or a messy case, as long as the plan has room', () => {
    const isOffered = (more: Partial<Parameters<typeof AfterCard>[0]>) => {
      const { unmount } = onCard(more);
      const found = screen.queryByRole('button', { name: 'Defend it in the chat' }) !== null;
      unmount();
      return found;
    };
    expect(isOffered({})).toBe(true);
    expect(isOffered({ scenario: messy, given: { picks: ['B'], cost: 'a broker' } })).toBe(true);
    expect(isOffered({ scenario: shift, given: { picks: ['less'] } })).toBe(false);
    expect(isOffered({ defends: 0 })).toBe(false);
  });

  it('a Defend is saved as an answer, once, and survives a reload before that', async () => {
    changeMemo({ chat: 'chatgpt' });
    onCard();
    fireEvent.click(button('Defend it in the chat'));
    expect(location.hash).toBe('#/defend');
    cleanup();

    const { store, unmount } = await show(defend);
    expect(page()).toContain('You chose: Queue');
    expect(link('Start').href).toContain(encodeURIComponent('My reason: One slow reader'));
    paste(D_CODE);
    expect(store.state.history.answers).toEqual([
      {
        at: NOW.toISOString(),
        day: TODAY,
        topic: 13,
        scenario: 'fixture-fork',
        card: 'defend',
        part: 'review',
        result: 'partial',
        confidence: 'high',
        scores: [4, 3, 2],
        chat: 'chatgpt',
        prompt: '1.3',
        source: 'code',
      },
    ]);
    expect(page()).toContain(COACHING);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    unmount();

    render(defend(store));
    expect(page()).toContain('There is no choice to defend just now.');
  });

  it('a Defend that another tab has saved is not saved again', async () => {
    changeMemo({ chat: 'claude' });
    onCard();
    fireEvent.click(button('Defend it in the chat'));
    cleanup();
    const { store } = await show(defend);
    const answer = {
      topic: 13,
      scenario: 'fixture-fork',
      card: 'defend',
      part: 'review',
      result: 'right',
      confidence: 'high',
    } as const;
    await store.record(recordAnswer(emptyHistory(), answer, NOW));
    paste(D_CODE);
    expect(page()).toContain('This result is saved already');
    expect(store.state.history.answers).toHaveLength(1);
  });

  it('an older Defend, or one of another card, does not stand in the way', async () => {
    changeMemo({ chat: 'claude' });
    onCard();
    fireEvent.click(button('Defend it in the chat'));
    cleanup();
    const { store } = await show(defend);
    const answer = {
      topic: 13,
      card: 'defend',
      part: 'review',
      result: 'right',
      confidence: 'high',
    } as const;
    const before = new Date(NOW.getTime() - 60_000);
    const later = new Date(NOW.getTime() + 60_000);
    const byAWrongClock = new Date(NOW.getTime() + 365 * 86_400_000);
    await store.record(
      recordAnswer(emptyHistory(), { ...answer, scenario: 'fixture-fork' }, byAWrongClock),
    );
    await store.record(
      recordAnswer(emptyHistory(), { ...answer, scenario: 'fixture-fork' }, before),
    );
    await store.record(
      recordAnswer(emptyHistory(), { ...answer, scenario: 'fixture-messy' }, later),
    );
    paste(D_CODE);
    expect(store.state.history.answers).toHaveLength(4);
  });

  it('a Defend can be left, and nothing is saved', async () => {
    onCard();
    fireEvent.click(button('Defend it in the chat'));
    cleanup();
    const { store } = await show(defend);
    fireEvent.click(button('Leave it'));
    expect(readMemo().defend).toBeUndefined();
    expect(location.hash).toBe('#/day');
    expect(store.state.history).toEqual(emptyHistory());
  });

  it('Ask why takes any card with its context, and has no way back', () => {
    changeMemo({ chat: 'claude' });
    onCard({ scenario: shift, given: { picks: ['less'] } });
    expect(button('Ask why').getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button('Ask why'));
    expect(new URL(link('Open the chat').href).searchParams.get('q')).toContain(shift.key.why);
    expect(screen.queryByLabelText('Paste result')).toBeNull();
    expect(page()).toContain('Nothing comes back here');
  });
});
