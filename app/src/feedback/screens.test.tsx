import type { Scenario } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import type { ComponentChild } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';
import { Card } from '../cards/Card.tsx';
import { cards, library } from '../cards/fixture.ts';
import { fixtureContent } from '../content/fixture.ts';
import { Finished } from '../day/Finished.tsx';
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
import { CoffeeAt } from './Coffee.tsx';
import { FeedbackTo, ReportProblem } from './Feedback.tsx';
import { type About, lineOn } from './message.ts';
import type { Send } from './send.ts';

const COFFEE = 'https://example.com/coffee';
const send = vi.fn<Send>();
const define = (thing: object, name: string, value: unknown) => {
  Object.defineProperty(thing, name, { value, configurable: true, writable: true });
};

beforeEach(() => {
  localStorage.clear();
  send.mockResolvedValue('sent');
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
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  location.hash = '';
});

const show = (what: ComponentChild, isOn = true) =>
  render(
    <FeedbackTo.Provider value={isOn ? send : undefined}>
      <CoffeeAt.Provider value={isOn ? COFFEE : ''}>{what}</CoffeeAt.Provider>
    </FeedbackTo.Provider>,
  );
const reports = () => [...document.querySelectorAll<HTMLDetailsElement>('.report')];
/** What each report on the screen is called. */
const names = () => reports().map((one) => one.querySelector('summary')?.textContent);
/** Opens a report and gives its form, which comes a moment later. */
async function open(report: HTMLDetailsElement | undefined) {
  if (!report) throw new Error('nothing to open');
  report.open = true;
  fireEvent(report, new Event('toggle'));
  // From a report before, on the same screen.
  const more = within(report).queryByRole('button', { name: 'Write another' });
  if (more) fireEvent.click(more);
  return within(
    await within(report)
      .findByRole('textbox')
      .then(() => report),
  );
}
/** What each report on the screen says it is about, as it is sent. */
async function abouts() {
  const all: string[] = [];
  for (const one of reports()) {
    const form = await open(one);
    fireEvent.input(form.getByRole('textbox'), { target: { value: 'Wrong' } });
    fireEvent.click(form.getByRole('button', { name: 'Send' }));
    await form.findByText(/^Thank you/);
    all.push(lineOn(send.mock.lastCall?.[0].about));
  }
  return all;
}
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
const showEpisode = (isOn?: boolean) =>
  show(<Episode episode={lunch} content={content} onDone={onNext} />, isOn);
/** Through the whole episode, calling `at` once each part is answered or read. */
async function throughEpisode(at: () => void | Promise<void>) {
  for (let i = 0; i < 3; i++) {
    answerIt();
    await at();
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
  }
  await at();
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
const at = (screenName: string, history = emptyHistory()) => {
  location.hash = `#/${screenName}`;
  return <App store={storeWith(history)} content={Promise.resolve(undefined)} />;
};

describe('where a problem can be reported', () => {
  it('every kind of card has it once it is answered, and not before', async () => {
    for (const scenario of cards) {
      const { unmount } = show(cardOf(scenario));
      expect(reports(), scenario.id).toHaveLength(0);
      answerIt();
      expect(await abouts()).toEqual([`card ${scenario.id}`]);
      expect(names()).toEqual(['Report a problem with this card']);
      unmount();
    }
  });

  it.each(['first', 'final'])(
    'each question of the %s test has it too, by its opening words: its id could name the answer',
    async (which) => {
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
        expect(names()).toEqual(['Report a problem with this test card']);
        const [about = ''] = await abouts();
        expect(about.startsWith(`test card, “${opening}`), opening).toBe(true);
        expect(JSON.stringify(send.mock.lastCall)).not.toContain(id);
        expect(reports()[0]?.innerHTML).not.toContain(id);
        fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
      }
      expect(seen.toSorted()).toEqual([...asked].toSorted());
    },
  );

  it('an episode has it at each part once that is answered, and at each of its notes', async () => {
    showEpisode();
    expect(reports()).toHaveLength(0);
    const seen: string[][] = [];
    await throughEpisode(async () => {
      seen.push(await abouts());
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

  it('a decision’s page has it, and each concept note on it, open or later', async () => {
    const { history, day } = after('teach-1');
    const page = (number: number) => (
      <DecisionsView content={wholeCourse} history={history} today={day} detail={`${number}`} />
    );
    const { unmount } = show(page(FULLEST));
    const all = await abouts();
    expect(all.at(-1)).toMatch(new RegExp(`^decision ${FULLEST}, “FIXTURE`));
    expect(all.length).toBeGreaterThan(2);
    for (const about of all.slice(0, -1)) expect(about).toMatch(/^note fixture-note-\d+, “/);
    expect(new Set(names()).size).toBe(all.length);
    unmount();
    show(page(PLAIN));
    expect(await abouts()).toHaveLength(1);
  });

  it('an AI session has it, to do and done, and so has a Defend', async () => {
    const about = `AI session ${session.number}, “${session.title}”`;
    const withLog = (store: ProgressStore) => (
      <SessionScreen number={session.number} course={course} store={store} />
    );
    show(withLog(storeWith(sessionLog())));
    expect(await abouts()).toEqual([about]);
    cleanup();
    show(withLog(storeWith(recordSession(sessionLog(), session.number, [], new Date()))));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/: done$/);
    expect(await abouts()).toEqual([about]);
    cleanup();
    const scenario = course.scenarios.find((one) => one.card === 'fork');
    if (!scenario) throw new Error('the fixture has no fork');
    waitsForDefend(scenario);
    changeMemo({ chat: 'claude' });
    show(<DefendScreen course={course} store={storeWith()} />);
    expect(await abouts()).toEqual([`defended card ${scenario.id}`]);
    const code = `TR1-D${scenario.decision}-4.3.2`;
    fireEvent.input(screen.getByLabelText('Paste result'), {
      target: { value: `${code}-K${checkDigit(code)}` },
    });
    expect(screen.queryByLabelText('Paste result')).toBeNull();
    expect(await abouts()).toEqual([`defended card ${scenario.id}`]);
  });

  it('the back-up page, where the app explains itself, has the one about the app', async () => {
    show(at('backup'));
    await waitFor(() => {
      expect(reports()).toHaveLength(1);
    });
    expect(await abouts()).toEqual(['the app']);
    expect(names()).toEqual(['Report a problem with the app']);
  });

  it('switched off, nothing shows and nothing speaks of feedback, on any of these screens', async () => {
    const nothing = () => {
      expect(reports()).toHaveLength(0);
      expect(document.body.textContent).not.toMatch(/report a|reports|give feedback|bugdrop/i);
    };
    const { history, day } = after('teach-1');
    show(cardOf(first), false);
    answerIt();
    nothing();
    cleanup();
    showEpisode(false);
    await throughEpisode(nothing);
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
      false,
    );
    nothing();
    cleanup();
    show(at('backup'), false);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Back up and move');
    });
    nothing();
  });
});

describe('Help', () => {
  const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

  it('leads to the form, which begins as a problem about the app and leads back', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    show(at('help'));
    location.hash = screen.getByRole('link', { name: 'Give feedback' }).getAttribute('href') ?? '';
    await waitFor(() => {
      expect(heading()).toBe('Give feedback');
    });
    expect(document.title).toBe('Give feedback · Tradeoff');
    const back = screen.getByRole('link', { name: 'Back to Help' });
    expect(back.getAttribute('href')).toBe('#/help');
    const box = await screen.findByRole('textbox', { name: 'What went wrong?' });
    fireEvent.input(box, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(/^Thank you/);
    expect(send.mock.lastCall?.[0]).toMatchObject({ kind: 'problem', about: undefined });
  });

  it('has the reminder to make a copy, but not the form, whose words its button would lose', () => {
    const lastMonth = new Date(Date.now() - 30 * 86_400_000);
    const history = recordEpisode(emptyHistory(), 'fixture', lastMonth);
    show(at('help', history));
    expect(document.body.textContent).toContain('is only in this browser.');
    cleanup();
    show(at('feedback', history));
    expect(heading()).toBe('Give feedback');
    expect(document.body.textContent).not.toContain('is only in this browser.');
  });

  it('switched off has neither feedback nor coffee, and the form’s address is nowhere', () => {
    show(at('help'), false);
    expect(heading()).toBe('Help');
    expect(document.body.textContent).not.toMatch(/feedback|tell us|coffee|free/i);
    cleanup();
    show(at('feedback'), false);
    expect(heading()).toBe('No such page');
    expect(document.title).toBe('No such page · Tradeoff');
  });
});

describe('the privacy note', () => {
  it('says what a message holds, which services it goes through and what they see', () => {
    show(<Privacy />);
    const text = document.body.textContent;
    expect(text).toContain('send nothing until you press Send');
    expect(text).toContain('nothing about you, your answers or your progress');
    expect(text).toContain('we can’t write back');
    expect(text).toMatch(/It goes to BugDrop, .* our public project at GitHub/);
    expect(text).toContain('Anybody can read your words there, open your files and copy them.');
    expect(text).toContain('they may stay in GitHub’s history');
    expect(text).not.toMatch(/private/i);
    expect(text).toContain('BugDrop sees your internet address');
    expect(text).toContain('A video or a PDF goes as it is. Please send no personal data.');
    expect(text).toContain('so does the coffee link');
  });

  it('switched off says nothing of either', () => {
    show(<Privacy />, false);
    expect(document.body.textContent).toContain('is not sent to us');
    expect(document.body.textContent).not.toMatch(/report a|feedback|bugdrop|coffee/i);
  });
});

describe('the coffee link', () => {
  const link = () => screen.getByRole<HTMLAnchorElement>('link', { name: /buy me a coffee/i });

  it('is one plain link on Help, of which nothing is loaded and which is told nothing', () => {
    show(at('help'));
    expect(link().href).toBe(COFFEE);
    expect(link().rel).toBe('noreferrer');
    expect(document.querySelectorAll('script, iframe, img')).toHaveLength(0);
  });

  it('is one line at the end of the course', () => {
    const end = (
      <Finished
        content={content}
        history={emptyHistory()}
        sessionsLeft={[]}
        ahead={undefined}
        over={undefined}
      />
    );
    const { unmount } = show(end);
    expect(link().href).toBe(COFFEE);
    unmount();
    show(end, false);
    expect(document.body.textContent).not.toMatch(/coffee|free/i);
  });

  it('is never in a lesson', async () => {
    const none = () => {
      expect(document.body.textContent).not.toMatch(/coffee/i);
    };
    show(cardOf(first));
    answerIt();
    none();
    cleanup();
    showEpisode();
    await throughEpisode(none);
    cleanup();
    show(<SessionScreen number={session.number} course={course} store={storeWith(sessionLog())} />);
    none();
  });
});

describe('a report', () => {
  const showCard = () => {
    show(cardOf(first));
    answerIt();
  };

  it('is folded until it is asked for, below the way on, and its form comes only then', async () => {
    showCard();
    const [report] = reports();
    expect(report?.open).toBe(false);
    expect(report?.previousElementSibling?.textContent).toMatch(/^Next/);
    // Only the words to press: nothing is loaded yet.
    expect(report?.children).toHaveLength(1);
    await open(report);
    expect(report?.querySelector('form')).toBeTruthy();
  });

  it('begins as a problem, with the card filled in and nothing the learner did', async () => {
    showCard();
    const form = await open(reports()[0]);
    expect(form.getByRole<HTMLInputElement>('radio', { name: 'Problem' }).checked).toBe(true);
    fireEvent.input(form.getByRole('textbox'), { target: { value: 'The key is wrong' } });
    fireEvent.click(form.getByRole('button', { name: 'Send' }));
    await form.findByText(/^Thank you/);
    // The whole of it: an answer, a score or anything else in it would show here.
    expect(send.mock.lastCall).toEqual([
      {
        kind: 'problem',
        words: 'The key is wrong',
        files: [],
        about: { kind: 'card', id: first.id } satisfies About,
      },
    ]);
  });

  it('begins anew when the screen goes on to another item: no words are sent as about that one', async () => {
    const { history, day } = after('teach-1');
    const page = (number: number) => (
      <FeedbackTo.Provider value={send}>
        <DecisionsView content={wholeCourse} history={history} today={day} detail={`${number}`} />
      </FeedbackTo.Provider>
    );
    const { rerender } = render(page(FULLEST));
    const form = await open(reports().at(-1));
    fireEvent.input(form.getByRole('textbox'), { target: { value: 'About the first' } });
    rerender(page(PLAIN));
    expect(reports().at(-1)?.open).toBe(false);
    const next = await open(reports().at(-1));
    expect(next.getByRole<HTMLTextAreaElement>('textbox').value).toBe('');
  });

  it('a click on its plain text leaves the focus in it', async () => {
    showCard();
    await open(reports()[0]);
    const inside = document.querySelector<HTMLElement>('.report .inside');
    inside?.focus();
    expect(document.activeElement).toBe(inside);
  });

  it('the keys pressed in it are its own, and do not lead on', async () => {
    const pressAll = async () => {
      await open(reports()[0]);
      const parts = reports()[0]?.querySelectorAll<HTMLElement>(
        'summary, .inside, button, textarea, input',
      );
      expect(parts?.length).toBeGreaterThan(6);
      for (const part of parts ?? []) {
        part.focus();
        press('Enter');
        press('1');
      }
    };
    showCard();
    await pressAll();
    expect(onNext).not.toHaveBeenCalled();
    cleanup();
    showEpisode();
    await throughEpisode(() => undefined);
    await pressAll();
    expect(onNext).not.toHaveBeenCalled();
  });

  it('about nothing in particular, it is about the app', async () => {
    show(<ReportProblem about={undefined} />);
    expect(await abouts()).toEqual(['the app']);
  });
});
