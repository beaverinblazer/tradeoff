import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyCourse } from '../course.ts';
import type { Learner } from '../schedule/fixture.ts';
import { DecisionsView } from './Decisions.tsx';
import {
  CONTROLS,
  FULLEST,
  LATE_NOTE,
  PLAIN,
  after,
  course,
  testCard,
  upToFinalTest,
} from './fixture.ts';

afterEach(cleanup);

const show = ({ history, day }: Learner, detail?: string, content = course) => {
  const { container } = render(
    <DecisionsView content={content} history={history} today={day} detail={detail} />,
  );
  return container.textContent;
};
const decisionOf = (number: number) => {
  const found = course.decisions.find((decision) => decision.number === number);
  if (!found) throw new Error(`no decision ${number}`);
  return found;
};
const full = decisionOf(FULLEST);

describe('the list', () => {
  it('leads to every decision, by unit, and says which are open', () => {
    show(after('teach-1'));
    const links = [...document.querySelectorAll('a')];
    expect(links).toHaveLength(82);
    expect(links[0]?.getAttribute('href')).toBe(`#/decisions/${FULLEST}`);
    expect(links[0]?.textContent).toBe(`${full.question}Open`);
    expect(links[1]?.textContent).toBe(`${decisionOf(PLAIN).question}Later`);
    expect(screen.getByText(/^1 of 82 are open/)).toBeTruthy();
    const headings = [...document.querySelectorAll('summary h2')].map((h) => h.textContent);
    expect(headings[0]).toBe('Unit 1: Scale and choosing');
    // The capstone has no decision of its own, and the closing unit may not be named yet.
    expect(headings).toHaveLength(18);
  });

  it('unfolds the unit the learner is in, and says of each how many are open', () => {
    show(after('teach-1', 'teach-2', 'teach-3', 'teach-4', 'teach-5', 'teach-6'));
    const units = [...document.querySelectorAll('details')];
    expect(units.filter(({ open }) => open)).toEqual([units[1]]);
    expect(units[0]?.querySelector('summary')?.textContent).toMatch(/ 5 of 5 open$/);
    expect(units[1]?.querySelector('summary')?.textContent).toMatch(/ 1 of 5 open$/);
  });

  it('a unit unfolded by hand is still so after a visit to a page, and so is one folded', () => {
    const isUnfolded = () => [...document.querySelectorAll('details')].map(({ open }) => open);
    const toggle = (at: number) => {
      const unit = document.querySelectorAll('details')[at];
      if (!unit) throw new Error('no such unit');
      unit.open = !unit.open;
      fireEvent(unit, new Event('toggle'));
    };
    show(after('teach-1'));
    toggle(0);
    toggle(3);
    cleanup();
    show(after('teach-1'), String(FULLEST));
    cleanup();
    show(after('teach-1'));
    expect(isUnfolded().slice(0, 4)).toEqual([false, false, false, true]);
    toggle(0);
    toggle(3);
    cleanup();
    show(after('teach-1'));
    expect(isUnfolded().slice(0, 4)).toEqual([true, false, false, false]);
  });

  it('says when all of them are open', () => {
    expect(show(upToFinalTest())).toContain('All 82 are open.');
  });

  it('says so plainly when the course has no decisions yet', () => {
    expect(show(after(), undefined, emptyCourse)).toContain('There are no decisions here yet.');
  });
});

describe('a control', () => {
  it('is nowhere before the final test, and its address answers like one that leads nowhere', () => {
    const [control = 0] = CONTROLS;
    expect(show(upToFinalTest())).not.toMatch(/control/);
    const hidden = show(upToFinalTest(), String(control));
    expect(hidden).toBe(show(upToFinalTest(), '99'));
    expect(hidden).toContain('No such decision');
  });

  it('is left out of what a decision is confused with, until it may be named', () => {
    const content = {
      ...course,
      decisions: course.decisions.map((one) =>
        one.number === FULLEST
          ? { ...one, confusedWith: [{ decision: 90, why: 'FIXTURE: names a control' }] }
          : one,
      ),
    };
    expect(show(after('teach-1'), String(FULLEST), content)).not.toMatch(/control/);
    cleanup();
    const tested = upToFinalTest()
      .answers(testCard('test-90', 90))
      .answers(testCard('test-1', FULLEST));
    expect(show(tested, String(FULLEST), content)).toMatch(/control 90/);
  });
});

describe('a decision not open yet', () => {
  it('shows its name and when it comes, and nothing else of it', () => {
    const text = show(after(), String(FULLEST));
    expect(text).toContain(full.question);
    expect(text).toContain('It comes in unit 1, Scale and choosing, with your next episode.');
    const secrets = [
      ...full.options.flatMap(({ name, winsWhen, costs }) => [name, winsWhen, costs]),
      ...full.dimensions.map(({ name }) => name),
      ...full.whatDecides,
      ...full.whatFlips,
      ...full.keepInMind,
      ...full.lens.questions,
      ...full.confusedWith.map(({ why }) => why),
      full.contested?.why ?? '',
      'FIXTURE: caching strategies',
    ];
    for (const secret of secrets) expect(text).not.toContain(secret);
  });

  it('is only named and dated on the page of one it is confused with', () => {
    show(after('teach-1', 'teach-2'), String(FULLEST));
    const list = screen.getByRole('heading', { name: 'Easily confused with' }).nextElementSibling;
    const [open, closed] = list?.children ?? [];
    expect(open?.textContent).toContain(full.confusedWith[0]?.why);
    expect(closed?.textContent).toContain(decisionOf(3).question);
    expect(closed?.textContent).toContain('It comes in unit 1');
    expect(closed?.textContent).not.toContain(full.confusedWith[1]?.why);
  });
});

describe('the page of an open decision', () => {
  it('shows everything its content has', () => {
    const text = show(after('teach-1'), String(FULLEST));
    const said = [
      full.question,
      ...full.options.flatMap(({ name, winsWhen, costs }) => [name, winsWhen, costs]),
      ...full.dimensions.flatMap(({ name, values }) => [name, ...Object.values(values)]),
      ...full.whatDecides,
      ...full.whatFlips,
      ...full.keepInMind,
      ...full.lens.questions,
      ...full.lens.warningSigns,
      full.lens.strongAnswer,
      full.contested?.why ?? 'missing',
      '2nd edition, chapters 2, 3, 4, 13.',
    ];
    for (const words of said) expect(text).toContain(words);
  });

  it('says what decides and what flips right after the options, and the table after them', () => {
    show(after('teach-1'), String(FULLEST));
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'The options',
      'Experts split on this one',
      'What decides',
      'What flips the choice',
      'Keep in mind, whichever wins',
      'Side by side',
      'When you review someone’s design',
      'Easily confused with',
      'Concept notes',
      'Sources',
    ]);
  });

  it('a concept note has its facts, its date, its sources and its chapters', () => {
    show(after('teach-1'), String(FULLEST));
    const [first] = document.querySelectorAll('details');
    const note = course.notes[0];
    expect(first?.textContent).toContain(note?.text);
    expect(first?.textContent).toContain('Last checked on 30 November 2026');
    expect(first?.textContent).toContain(note?.sources[0]?.for);
    expect(first?.querySelectorAll('a')).toHaveLength(2);
    expect(first?.textContent).toContain('2nd edition, chapter 6.');
  });

  it('does not name a note that only the closing unit shows, before the final test', () => {
    const shared = {
      ...course.notes[0],
      id: 'shared',
      title: 'FIXTURE: of a control',
      decisions: [FULLEST, 90],
    };
    const content = {
      ...course,
      notes: [...course.notes, shared as (typeof course.notes)[number]],
      episodes: course.episodes.map((episode) =>
        episode.id === 'teach-90' ? { ...episode, notes: ['shared'] } : episode,
      ),
    };
    expect(show(upToFinalTest(), String(FULLEST), content)).not.toContain('of a control');
  });

  it('leaves out what its content has not', () => {
    show(after('teach-1', 'teach-2'), String(PLAIN), { ...course, notes: [] });
    const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);
    for (const absent of [
      /Concept notes/,
      /Experts split/,
      /Keep in mind/,
      /confused with/,
      /Sources/,
    ]) {
      expect(headings.some((heading) => absent.test(heading))).toBe(false);
    }
    expect(headings).toContain('Source');
    expect(screen.queryByText(/2nd edition/)).toBeNull();
  });

  it('dates fast-moving content, and only that', () => {
    const own = /Last checked on 1 December 2026/;
    expect(show(after('teach-1'), String(FULLEST))).toMatch(own);
    cleanup();
    expect(show(after('teach-1', 'teach-2'), String(PLAIN))).not.toMatch(/Last checked/);
  });

  it('is a table to a screen reader, whatever the layout, with each option’s name on its column', () => {
    show(after('teach-1'), String(FULLEST));
    const table = within(screen.getByRole('table', { name: 'The options side by side' }));
    expect(table.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(
      full.options.map(({ id, name }) => `${id}. ${name}`),
    );
    expect(table.getAllByRole('rowheader')).toHaveLength(full.dimensions.length);
    for (const role of ['row', 'cell', 'rowgroup', 'columnheader', 'rowheader', 'table']) {
      expect(document.querySelectorAll(`[role=${role}]`).length, role).toBeGreaterThan(0);
    }
  });

  it('has each value’s option beside it for the narrow layout, not read out twice', () => {
    show(after('teach-1'), String(FULLEST));
    const names = [...document.querySelectorAll('td .which')];
    expect(names).toHaveLength(full.options.length * full.dimensions.length);
    expect(names[1]?.textContent).toBe(`B. ${full.options[1]?.name ?? ''}`);
    for (const name of names) expect(name.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows a concept note once its episode is done; before that only its title', () => {
    show(after('teach-1'), String(FULLEST));
    const summaries = () => [...document.querySelectorAll('summary')].map((s) => s.textContent);
    expect(summaries()).toHaveLength(5);
    expect(screen.getByText(/^Coming in later episodes/).textContent).toBe(
      `Coming in later episodes: ${LATE_NOTE}.`,
    );
    cleanup();
    show(after('teach-1', 'teach-30'), String(FULLEST));
    expect(summaries()).toContain(LATE_NOTE);
    expect(screen.queryByText(/^Coming in later episodes/)).toBeNull();
  });

  it('links each source once, with what it is cited for, in a new tab', () => {
    show(after('teach-1'), String(FULLEST));
    const part = screen.getByRole('heading', { name: 'Sources' }).parentElement;
    if (!part) throw new Error('no sources');
    const links = within(part).getAllByRole('link');
    expect(links).toHaveLength(7);
    expect(links[0]?.getAttribute('href')).toBe('https://example.com/1');
    expect(links[0]?.getAttribute('rel')).toBe('noreferrer');
    expect(links[0]?.getAttribute('target')).toBe('_blank');
    expect(links[0]?.textContent).toBe(`${course.sources[0]?.title ?? ''} (opens in a new tab)`);
    expect(part.textContent).toContain(full.sources[0]?.for);
  });
});
