import type { Episode as EpisodeItem } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { found } from '../cards/library.ts';
import type { Content } from '../content/content.ts';
import { fixtureContent } from '../content/fixture.ts';
import { Episode } from './Episode.tsx';

const content = fixtureContent();
const episode = (id: string) =>
  found(
    content.episodes.find((one) => one.id === `fixture-${id}`),
    id,
  );

const onDone = vi.fn<() => void>();
const onShare = vi.fn<(share: number) => void>();
const show = (one: EpisodeItem, course: Content = content) =>
  render(<Episode episode={one} content={course} onDone={onDone} onShare={onShare} />);

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = () => undefined;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const page = () => document.body.textContent;
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const radio = (name: string | RegExp) => screen.getByRole<HTMLInputElement>('radio', { name });
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (one: HTMLElement) => fireEvent.click(one);
/** The button over a part of the diagram, by its name. */
const part = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^${name}($|[,:.] )`) });
const focused = () => document.activeElement?.textContent;

const answerLunch = () => {
  click(radio(/Keep menus/));
  click(radio(/Everybody comes/));
  click(button(/Answer/));
};

describe('the exercise', () => {
  it('comes under the story and the diagram at its step', () => {
    show(episode('weak-point'));
    expect(focused()).toBe('FIXTURE: the weak point');
    expect(page()).toContain('the new plan promises 99.99%');
    expect(part('Payment provider')).toBeTruthy();
    expect(document.querySelector('.canvas [data-part="kitchen"]')).toBeNull();
  });

  it.each([
    ['fork', 'lunch', answerLunch],
    [
      'flaw',
      'weak-point',
      () => {
        click(part('App'));
        click(button(/Answer/));
      },
    ],
    [
      'estimate',
      'busy-second',
      () => {
        fireEvent.input(screen.getByRole('textbox'), { target: { value: '80 000' } });
        click(button(/Answer/));
      },
    ],
    [
      'outage',
      'outage',
      () => {
        click(radio(/disk/));
        click(button(/Answer/));
      },
    ],
  ])('%s has nothing of its key on the page before the answer, then the focus on it', (...one) => {
    const [, id, answer] = one;
    const { container } = show(episode(id));
    const { why } = episode(id).exercise.key;
    expect(container.innerHTML).not.toContain(why);
    expect(container.querySelector('.feedback, a')).toBeNull();
    expect(container.innerHTML).not.toMatch(/data-sign="(right|wrong)"/);
    answer();
    expect(page()).toContain(why);
    expect(document.activeElement?.closest('.feedback')).not.toBeNull();
  });

  it('a flaw is asked before the diagram it is answered on, a fork after the diagram', () => {
    const isAsked = (heading: string) => {
      const question = screen.getByRole('heading', { name: heading });
      const drawing = found(document.querySelector('.diagram') ?? undefined, 'diagram');
      return question.compareDocumentPosition(drawing) & Node.DOCUMENT_POSITION_FOLLOWING
        ? 'before'
        : 'after';
    };
    show(episode('weak-point'));
    expect(isAsked('FIXTURE: which part makes the promise impossible?')).toBe('before');
    cleanup();
    show(episode('lunch'));
    expect(isAsked('FIXTURE: what would you change first?')).toBe('after');
  });

  it('Enter on the part that is chosen gives the answer, on another part it does not', () => {
    show(episode('weak-point'));
    part('App').focus();
    press('Enter');
    expect(document.querySelector('.feedback')).toBeNull();
    click(part('App'));
    part('Payment provider').focus();
    press('Enter');
    expect(document.querySelector('.feedback')).toBeNull();
    part('App').focus();
    press('Enter');
    expect(document.querySelector('.feedback')).not.toBeNull();
  });

  it('the diagram can’t be answered on after the answer', () => {
    show(episode('weak-point'));
    expect(document.querySelectorAll('.diagram button').length).toBeGreaterThan(3);
    click(part('App'));
    click(button(/Answer/));
    expect(document.querySelector('.diagram')).not.toBeNull();
    expect(document.querySelector('.diagram button')).toBeNull();
  });

  it('a number with another unit is not read, and the learner is told why', () => {
    show(episode('short'));
    fireEvent.input(screen.getByRole('textbox'), { target: { value: '1800 ms' } });
    press('Enter');
    expect(document.querySelector('.feedback')).toBeNull();
    expect(page()).toContain('First give only the number, in seconds.');
    expect(page()).toContain('Leave out what is not the number.');
  });

  it('an outage shows its real report only after the answer', () => {
    const { container } = show(episode('outage'));
    expect(container.innerHTML).not.toMatch(/example\.com\/outage|report of an outage/);
    click(radio(/disk/));
    click(button(/Answer/));
    expect(page()).toContain('The real report');
    expect(screen.getByRole('link', { name: /report of an outage/ }).getAttribute('href')).toBe(
      'https://example.com/outage',
    );
  });

  it('a tap on a part that two choices are about chooses neither, and leads to the list', () => {
    show(episode('lunch'));
    click(part('Menu cache'));
    expect(screen.getAllByRole<HTMLInputElement>('radio').some((one) => one.checked)).toBe(false);
    expect(screen.getByRole('status').textContent).toBe(
      '2 answers are about “Menu cache”. Choose one in the list.',
    );
    const choice = found(document.activeElement ?? undefined, 'focus');
    expect(['keep-longer', 'no-cache']).toContain(choice.getAttribute('value'));
    click(part('Server'));
    expect(radio(/second server/).checked).toBe(true);
  });

  it('a number is taken as people type it, and what it was taken for is shown', () => {
    show(episode('busy-second'));
    const type = (value: string) =>
      fireEvent.input(screen.getByRole('textbox'), { target: { value } });
    type('many');
    press('Enter');
    expect(document.querySelector('.feedback')).toBeNull();
    type('80k');
    press('Enter');
    expect(page()).toContain('80,000 requests a second');
    expect(document.querySelector('.feedback')).not.toBeNull();
  });

  it('is answered by keys alone, and only Enter gives the answer', () => {
    show(episode('lunch'));
    press('a');
    press('1');
    for (const key of ['l', 'm', 'h']) press(key);
    expect(document.querySelector('.feedback')).toBeNull();
    press('Enter');
    expect(document.querySelector('.feedback')).not.toBeNull();
  });
});

describe('what comes after it', () => {
  it('a step is answered before the next one is on the page', () => {
    show(episode('lunch'));
    answerLunch();
    expect(page()).not.toContain('the customer waits on the screen');
    press('Enter');
    expect(page()).toContain('The review asks: and what if…?');
    expect(page()).toContain('the customer waits on the screen');
    expect(page()).not.toContain('nobody waits any more');
    expect(page()).not.toContain('Somebody waits, so the answer');
    press('a');
    press('Enter');
    expect(page()).toContain('Somebody waits, so the answer');
    expect(page()).not.toContain('nobody waits any more');
    press('Enter');
    expect(page()).toContain('nobody waits any more');
  });

  it('the notes come last, and the episode is done at their end, once', () => {
    show(episode('lunch'));
    answerLunch();
    press('Enter');
    for (const key of ['a', 'b']) {
      expect(page()).not.toContain('Worth knowing');
      press(key);
      press('Enter');
      press('Enter');
    }
    expect(focused()).toBe('Worth knowing');
    expect(page()).toContain('the busiest minute of a day');
    expect(onDone).not.toHaveBeenCalled();
    const end = button(/Finish the episode/);
    click(end);
    click(end);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(localStorage.length).toBe(0);
  });

  it('tells how much is behind the learner as each part begins', () => {
    show(episode('lunch'));
    answerLunch();
    press('Enter');
    expect(onShare.mock.calls).toEqual([[0], [0.25]]);
  });

  it('an episode with nothing after its exercise ends with it', () => {
    show(episode('short'));
    fireEvent.input(screen.getByRole('textbox'), { target: { value: '1.8' } });
    press('Enter');
    expect(onDone).not.toHaveBeenCalled();
    press('Enter');
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('coming back', () => {
  it('goes on at the same part, with an answer that was given', () => {
    show(episode('lunch'));
    answerLunch();
    cleanup();
    show(episode('lunch'));
    expect(
      within(
        found(document.querySelector<HTMLElement>('.feedback') ?? undefined, 'feedback'),
      ).getByText(/Keep menus in the cache/),
    ).toBeTruthy();
    press('Enter');
    cleanup();
    show(episode('lunch'));
    expect(page()).toContain('Step 1 of 4');
    expect(document.querySelector('.feedback')).toBeNull();
  });

  it('starts anew when the episode has changed since', () => {
    show(episode('lunch'));
    answerLunch();
    press('Enter');
    cleanup();
    const lunch = episode('lunch');
    if (lunch.exercise.kind !== 'fork') throw new Error('not a fork');
    const choices = lunch.exercise.choices.map((one) =>
      one.id === 'keep-longer' ? { ...one, id: 'keep-a-day' } : one,
    );
    const key = { ...lunch.exercise.key, answer: 'keep-a-day' };
    show({ ...lunch, exercise: { ...lunch.exercise, choices, key } });
    expect(focused()).toBe('FIXTURE: twelve o’clock');
    expect(document.querySelector('.feedback')).toBeNull();
  });
});
