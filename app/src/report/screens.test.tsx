import type { Scenario } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import type { ComponentChild } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { Card } from '../cards/Card.tsx';
import { cards, library } from '../cards/fixture.ts';
import { fixtureContent } from '../content/fixture.ts';
import { DecisionsView } from '../decisions/Decisions.tsx';
import { FULLEST, PLAIN, after, course as wholeCourse } from '../decisions/fixture.ts';
import { Episode } from '../episode/Episode.tsx';
import { TestScreen } from '../measuring/TestScreen.tsx';
import { Privacy } from '../progress/Privacy.tsx';
import { ProgressStore } from '../progress/store.ts';
import { emptyHistory, recordEpisode, recordSession } from '../schedule/history.ts';
import { checkDigit } from '../sessions/code.ts';
import { DefendScreen } from '../sessions/DefendScreen.tsx';
import { course } from '../sessions/fixture.ts';
import { changeMemo } from '../sessions/memo.ts';
import { SessionScreen } from '../sessions/SessionScreen.tsx';
import { ReportProblem, ReportTo } from './ReportProblem.tsx';

const TO = 'reports@example.com';
const copied = vi.fn<(text: string) => boolean>();
const written = vi.fn<(text: string) => Promise<void>>();
const define = (thing: object, name: string, value: unknown) => {
  Object.defineProperty(thing, name, { value, configurable: true, writable: true });
};

beforeEach(() => {
  localStorage.clear();
  copied.mockReturnValue(true);
  written.mockResolvedValue();
  define(document, 'execCommand', () => {
    const box = document.activeElement;
    return box instanceof HTMLTextAreaElement && copied(box.value);
  });
  define(navigator, 'clipboard', { writeText: written });
  define(Element.prototype, 'scrollIntoView', () => undefined);
  vi.stubGlobal('scrollTo', () => undefined);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
});
afterEach(() => {
  changeMemo({ chat: undefined, defend: undefined });
  Reflect.deleteProperty(navigator, 'clipboard');
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  document.querySelector('meta[name="version"]')?.remove();
  location.hash = '';
});

const show = (what: ComponentChild, address = TO) =>
  render(<ReportTo.Provider value={address}>{what}</ReportTo.Provider>);
const reports = () => [...document.querySelectorAll<HTMLElement>('.report')];
/** What each report on the screen is called, and what it says it is about. */
const names = () => reports().map((one) => one.querySelector('summary')?.textContent);
const abouts = () =>
  reports().map((one) => /^About: (.*)$/m.exec(one.querySelector('textarea')?.value ?? '')?.[1]);
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });

/** Answers the question on the screen with the first of everything. */
function answerIt() {
  for (const group of screen.queryAllByRole('group')) {
    for (const role of ['radio', 'checkbox'] as const) {
      within(group)
        .queryAllByRole(role)
        .slice(0, role === 'radio' ? 1 : 2)
        .forEach((one) => fireEvent.click(one));
    }
  }
  for (const box of screen.queryAllByRole('textbox')) {
    fireEvent.input(box, { target: { value: '12' } });
  }
  fireEvent.click(screen.getByRole('button', { name: /^(Medium|Answer)/ }));
}

const cardOf = (scenario: Scenario, hidesAnswer = false) => (
  <Card
    scenario={scenario}
    library={library}
    hidesAnswer={hidesAnswer}
    onAnswer={() => undefined}
    onNext={onNext}
  />
);
const onNext = vi.fn<() => void>();
const [first] = cards;
if (!first) throw new Error('there are no made-up cards');

/** A store that is never opened. */
function storeWith(history = emptyHistory()) {
  const store = new ProgressStore();
  store.close();
  store.state = { ...store.state, ready: true, loaded: true, history };
  return store;
}

const content = fixtureContent();
const lunch = content.episodes.find(({ notes, ladder }) => ladder && notes.length === 2);
if (!lunch) throw new Error('the fixture has no episode with a ladder and two notes');
const showEpisode = (address?: string) =>
  show(<Episode episode={lunch} content={content} onDone={onNext} />, address);
/** Through the whole episode, calling `at` once each part is answered or read. */
function throughEpisode(at: () => void) {
  for (let i = 0; i < 3; i++) {
    answerIt();
    at();
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
  }
  at();
}

/** Everything done that comes before the final test. */
const beforeFinalTest = () => {
  const closing = content.course.units.at(-1)?.number;
  return content.episodes
    .filter(({ unit }) => unit !== closing)
    .reduce((log, { id }) => recordEpisode(log, id, new Date()), emptyHistory());
};

const [session] = course.sessions;
if (!session) throw new Error('the fixture has no session');
const sessionLog = () =>
  course.episodes.reduce((log, { id }) => recordEpisode(log, id, new Date()), emptyHistory());
const waitsForDefend = (scenario: Extract<Scenario, { card: 'fork' }>) => {
  changeMemo({
    defend: {
      at: new Date().toISOString(),
      topic: scenario.decision,
      scenario: scenario.id,
      part: 'review',
      confidence: 'high',
      option: 'A',
    },
  });
};
const backup = () => {
  location.hash = '#/backup';
  return <App store={storeWith()} content={Promise.resolve(undefined)} />;
};

describe('where a problem can be reported', () => {
  it('every kind of card has it once it is answered, and not before', () => {
    for (const scenario of cards) {
      const { unmount } = show(cardOf(scenario));
      expect(reports(), scenario.id).toHaveLength(0);
      answerIt();
      expect(abouts()).toEqual([`card ${scenario.id}`]);
      expect(names()).toEqual(['Report a problem with this card']);
      unmount();
    }
  });

  it.each(['first', 'final'])(
    'each question of the %s test has it too, by its opening words: its id could name the answer',
    (which) => {
      const { weekZero, final } = content.course.tests;
      const asked = which === 'first' ? weekZero : final;
      const log = which === 'first' ? emptyHistory() : beforeFinalTest();
      expect(asked.length).toBeGreaterThan(0);
      const store = storeWith(log);
      vi.spyOn(store, 'record').mockImplementation((entry) => {
        const { history } = store.state;
        store.state = {
          ...store.state,
          history: { ...history, answers: [...history.answers, ...entry.answers] },
        };
        return Promise.resolve();
      });
      show(<TestScreen which={which} content={{ ...content, sessions: [] }} store={store} />);
      const seen: string[] = [];
      while (seen.length < asked.length) {
        expect(reports()).toHaveLength(0);
        const opening = document.querySelector('.scene p')?.textContent.slice(0, 40) ?? '';
        answerIt();
        const id = store.state.history.answers.at(-1)?.scenario ?? '';
        seen.push(id);
        expect(abouts()[0]?.startsWith(`test card, “${opening}`), opening).toBe(true);
        expect(names()).toEqual(['Report a problem with this test card']);
        expect(document.querySelector<HTMLAnchorElement>('.report a')?.href).toContain(
          '?subject=Tradeoff%3A%20test%20card&',
        );
        expect(reports()[0]?.innerHTML).not.toContain(id);
        fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
      }
      expect(seen.toSorted()).toEqual([...asked].toSorted());
    },
  );

  it('an episode has it at each part once that is answered, and at each of its notes', () => {
    showEpisode();
    expect(reports()).toHaveLength(0);
    const seen: ReturnType<typeof abouts>[] = [];
    throughEpisode(() => {
      seen.push(abouts());
    });
    const title = `“${lunch.title}”`;
    const [one = '', two = ''] = lunch.notes.map((id) => {
      const note = content.notes.find((own) => own.id === id);
      return `note ${id}, “${note?.title ?? ''}”`;
    });
    expect(seen).toEqual([
      [`episode ${lunch.id}, ${title}`],
      [`episode ${lunch.id}, decision 13, step 1, ${title}`],
      [`episode ${lunch.id}, decision 13, step 2, ${title}`],
      [one, two],
    ]);
    // Read out one by one, they are still told apart.
    expect(new Set(names()).size).toBe(2);
  });

  it('a decision’s page has it, and each concept note on it, open or later', () => {
    const { history, day } = after('teach-1');
    const at = (number: number) => (
      <DecisionsView content={wholeCourse} history={history} today={day} detail={`${number}`} />
    );
    const { unmount } = show(at(FULLEST));
    const all = abouts();
    expect(all.at(-1)).toMatch(new RegExp(`^decision ${FULLEST}, “FIXTURE`));
    expect(all.length).toBeGreaterThan(2);
    for (const about of all.slice(0, -1)) expect(about).toMatch(/^note fixture-note-\d+, “/);
    expect(new Set(names()).size).toBe(all.length);
    unmount();
    show(at(PLAIN));
    expect(abouts()).toHaveLength(1);
  });

  it('an AI session has it, to do and done, and so has a Defend', () => {
    const about = `AI session ${session.number}, “${session.title}”`;
    const at = (store: ProgressStore) => (
      <SessionScreen number={session.number} course={course} store={store} />
    );
    show(at(storeWith(sessionLog())));
    expect(abouts()).toEqual([about]);
    cleanup();
    show(at(storeWith(recordSession(sessionLog(), session.number, [], new Date()))));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/: done$/);
    expect(abouts()).toEqual([about]);
    cleanup();
    const scenario = course.scenarios.find((one) => one.card === 'fork');
    if (!scenario) throw new Error('the fixture has no fork');
    waitsForDefend(scenario);
    changeMemo({ chat: 'claude' });
    show(<DefendScreen course={course} store={storeWith()} />);
    expect(abouts()).toEqual([`defended card ${scenario.id}`]);
    const code = `TR1-D${scenario.decision}-4.3.2`;
    fireEvent.input(screen.getByLabelText('Paste result'), {
      target: { value: `${code}-K${checkDigit(code)}` },
    });
    expect(screen.queryByLabelText('Paste result')).toBeNull();
    expect(abouts()).toEqual([`defended card ${scenario.id}`]);
  });

  it('the back-up page, where the app explains itself, has the one about the app', async () => {
    show(backup());
    await waitFor(() => {
      expect(abouts()).toEqual(['the app']);
    });
    expect(names()).toEqual(['Report a problem with the app']);
  });

  it('the privacy note says what a report shows of the learner, and only while there is an address', () => {
    const { unmount } = show(<Privacy />);
    expect(document.body.textContent).toContain('Whoever reads it sees your mail address');
    unmount();
    show(<Privacy />, '');
    expect(document.body.textContent).toContain('is not sent to us');
    expect(document.body.textContent).not.toMatch(/report a|reports|mail/i);
  });

  it('without an address nothing shows and nothing speaks of reports, on any of these screens', async () => {
    const nothing = () => {
      expect(reports()).toHaveLength(0);
      expect(document.body.textContent).not.toMatch(/report a|reports/i);
    };
    const { history, day } = after('teach-1');
    show(cardOf(first), '');
    answerIt();
    nothing();
    cleanup();
    showEpisode('');
    throughEpisode(nothing);
    cleanup();
    show(
      <>
        <DecisionsView
          content={wholeCourse}
          history={history}
          today={day}
          detail={String(FULLEST)}
        />
        <SessionScreen number={session.number} course={course} store={storeWith(sessionLog())} />
      </>,
      '',
    );
    nothing();
    cleanup();
    show(backup(), '');
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Back up and move');
    });
    nothing();
  });
});

describe('a report', () => {
  const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /with this text:$/ });
  const status = () => reports()[0]?.querySelector('[role="status"]')?.textContent;
  const showCard = () => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="version" content="abc123">');
    show(cardOf(first));
    answerIt();
  };
  const text = `What is wrong or unclear?\n\n\nAbout: card ${first.id}\nVersion: abc123`;

  it('is folded until it is asked for, below the way on', () => {
    showCard();
    const [report] = reports();
    expect(report).toBeInstanceOf(HTMLDetailsElement);
    expect((report as HTMLDetailsElement).open).toBe(false);
    expect(report?.previousElementSibling?.textContent).toMatch(/^Next/);
  });

  it('opens an email with the item, the kind of screen and the version, and nothing the learner did', () => {
    showCard();
    const { href } = screen.getByRole<HTMLAnchorElement>('link', { name: 'Open the email' });
    const subject = encodeURIComponent(`Tradeoff: card ${first.id}`);
    const body = encodeURIComponent(text.replaceAll('\n', '\r\n'));
    // The whole link: an answer, a score or anything else in it would show here.
    expect(href).toBe(`mailto:${TO}?subject=${subject}&body=${body}`);
    expect(box().value).toBe(text);
  });

  it('says that whoever reads it sees the learner’s mail address', () => {
    showCard();
    expect(reports()[0]?.textContent).toContain('Whoever reads it sees your mail address');
  });

  it('without a mail program, the address and the same text can be copied', async () => {
    showCard();
    expect(reports()[0]?.textContent).toContain(TO);
    fireEvent.click(screen.getByRole('button', { name: 'Copy the address' }));
    await waitFor(() => {
      expect(status()).toBe('The address is copied.');
    });
    expect(copied).toHaveBeenLastCalledWith(TO);
    fireEvent.click(screen.getByRole('button', { name: 'Copy the text' }));
    await waitFor(() => {
      expect(status()).toBe('The text is copied.');
    });
    expect(copied).toHaveBeenLastCalledWith(text);
  });

  it('copies the browser’s own way when the old one fails, and says so when neither works', async () => {
    copied.mockReturnValue(false);
    showCard();
    fireEvent.click(screen.getByRole('button', { name: 'Copy the text' }));
    await waitFor(() => {
      expect(status()).toBe('The text is copied.');
    });
    expect(written).toHaveBeenCalledWith(text);
    written.mockRejectedValue(new Error('no'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy the address' }));
    await waitFor(() => {
      expect(status()).toMatch(/did not let Tradeoff copy the address.*by hand/);
    });
  });

  it('says it again when the same is copied again, so that a screen reader reads it out', async () => {
    showCard();
    const heard: (string | undefined)[] = [];
    const watch = new MutationObserver(() => heard.push(status()));
    const line = reports()[0]?.querySelector('[role="status"]');
    if (line) watch.observe(line, { childList: true, characterData: true, subtree: true });
    for (const times of [1, 2]) {
      fireEvent.click(screen.getByRole('button', { name: 'Copy the text' }));
      await waitFor(() => {
        expect(heard.filter((one) => one === 'The text is copied.')).toHaveLength(times);
      });
    }
    expect(heard).toEqual(['The text is copied.', '', 'The text is copied.']);
    watch.disconnect();
  });

  it('a click on its plain text leaves the focus in it', () => {
    showCard();
    const letter = document.querySelector<HTMLElement>('.report .letter');
    letter?.focus();
    expect(document.activeElement).toBe(letter);
  });

  it('the keys pressed in it are its own, and do not lead on', () => {
    showCard();
    for (const part of reports()[0]?.querySelectorAll<HTMLElement>(
      'summary, .letter, a, button, textarea',
    ) ?? []) {
      part.focus();
      press('Enter');
    }
    expect(onNext).not.toHaveBeenCalled();
    cleanup();
    showEpisode();
    throughEpisode(() => undefined);
    for (const part of reports()[0]?.querySelectorAll<HTMLElement>(
      'summary, .letter, a, button, textarea',
    ) ?? []) {
      part.focus();
      press('Enter');
    }
    expect(onNext).not.toHaveBeenCalled();
  });

  it('about nothing in particular, it is about the app', () => {
    show(<ReportProblem about={undefined} />);
    expect(abouts()).toEqual(['the app']);
  });
});
