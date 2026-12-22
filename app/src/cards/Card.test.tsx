import type { Scenario } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { render as draw } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyHistory, recordAnswer } from '../schedule/history.ts';
import { Card, type CardProps } from './Card.tsx';
import { ask, cards, contestedFork, fork, library, messy, note, price, shift } from './fixture.ts';
import { KIND_LINES, questionOf } from './question.ts';

/** jsdom has no layout, so nothing to scroll. */
const scrolled = vi.fn();
beforeEach(() => {
  Element.prototype.scrollIntoView = function scroll(this: Element, options) {
    scrolled(this.className, options);
  };
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const onAnswer = vi.fn<CardProps['onAnswer']>();
const onNext = vi.fn<CardProps['onNext']>();
const cardOf = (scenario: Scenario, more: Partial<CardProps> = {}) => (
  <Card scenario={scenario} library={library} onAnswer={onAnswer} onNext={onNext} {...more} />
);
const show = (scenario: Scenario, more?: Partial<CardProps>) => render(cardOf(scenario, more));

/** A key pressed where the focus is. */
const press = (key: string, more: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...more });
const tap = (role: 'radio' | 'checkbox' | 'button', name: string | RegExp) =>
  fireEvent.click(screen.getByRole(role, { name }));
const type = (text: string) =>
  fireEvent.input(screen.getByRole('textbox'), { target: { value: text } });
const focused = () => document.activeElement?.textContent;

/** What must be there. */
function there<T>(one: T | undefined): T {
  if (one === undefined) throw new Error('it is not there');
  return one;
}

/** Gives the first answer there is, with all that goes with it, by touch. */
function answerByTouch(scenario: Scenario) {
  const { picks, reasons, asksCost } = questionOf(scenario, library);
  const [answers, others] = screen.getAllByRole('group');
  const role = picks === 2 ? 'checkbox' : 'radio';
  const [first, second] = within(there(answers)).getAllByRole(role);
  if (first) fireEvent.click(first);
  if (picks === 2 && second) fireEvent.click(second);
  const [reason] = reasons ? within(there(others)).getAllByRole('radio') : [];
  if (reason) fireEvent.click(reason);
  if (asksCost) type('a broker');
  tap('button', 'Medium');
}

/** The same by keys. */
function answerByKeys(scenario: Scenario) {
  const { lettered, picks, reasons, asksCost } = questionOf(scenario, library);
  press(lettered ? 'a' : '1');
  if (picks === 2 || reasons) press(reasons ? '1' : '2');
  if (asksCost) type('a broker');
  press('m');
}

describe('commit, then see', () => {
  it.each(cards.map((scenario) => [scenario.id, scenario] as const))(
    '%s shows nothing of its key before the answer, and the key and its source after',
    (_, scenario) => {
      const { container } = show(scenario);
      const { why, contested } = scenario.key;
      expect(container.textContent).not.toContain(why);
      expect(container.textContent).not.toContain('Experts split');
      expect(container.querySelector('mark, a, .feedback')).toBeNull();
      answerByTouch(scenario);
      expect(container.textContent).toContain(why);
      expect(container.textContent.includes('Experts split')).toBe(contested !== undefined);
      expect(screen.getByRole('link', { name: /queues and logs/ })).toBeTruthy();
    },
  );

  it('the confidence tap does nothing until the rest is given, and says what is missing', () => {
    show(fork);
    const high = screen.getByRole('button', { name: 'High' });
    const hint = () => document.getElementById(high.getAttribute('aria-describedby') ?? '');
    expect(high.getAttribute('aria-disabled')).toBe('true');
    expect(hint()?.textContent).toBe('First give an answer and a reason.');
    tap('radio', 'B. Queue');
    tap('button', 'High');
    expect(onAnswer).not.toHaveBeenCalled();
    expect(hint()?.textContent).toBe('First give a reason.');
    tap('radio', /One slow reader/);
    expect(high.getAttribute('aria-disabled')).toBe('false');
    tap('button', 'High');
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it('nothing can be changed or answered again after', () => {
    show(price);
    answerByTouch(price);
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Medium' })).toBeNull();
    press('h');
    expect(onAnswer).toHaveBeenCalledOnce();
  });
});

describe('what a card reports', () => {
  it('is the result and the confidence, which make the planned card the answer to record', () => {
    show(fork);
    tap('radio', 'C. Event log');
    tap('radio', /read again/);
    tap('button', 'Low');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(
      { result: 'partial', confidence: 'low' },
      { picks: ['C'], reason: expect.any(String) as string },
    );
    const planned = { topic: 13, scenario: fork.id, card: 'fork', part: 'review' } as const;
    const [given] = there(onAnswer.mock.calls[0]);
    const { answers } = recordAnswer(emptyHistory(), { ...planned, ...given }, new Date());
    expect(answers[0]).toMatchObject({ ...planned, result: 'partial', confidence: 'low' });
  });

  it('goes out when the answer is given, and Next is a signal of its own', () => {
    show(note);
    answerByTouch(note);
    expect(onAnswer).toHaveBeenCalledOnce();
    expect(onNext).not.toHaveBeenCalled();
    tap('button', 'Next');
    expect(onNext).toHaveBeenCalledOnce();
  });
});

describe('a test', () => {
  it('says only that the answer is in, and reports it all the same', () => {
    const { container } = show(contestedFork, { hidesAnswer: true });
    answerByTouch(contestedFork);
    expect(focused()).toBe('Your answer is in');
    expect(container.textContent).not.toMatch(/right|Experts split/i);
    expect(container.textContent).not.toContain(contestedFork.key.why);
    expect(container.querySelector('mark, a')).toBeNull();
    expect(onAnswer).toHaveBeenCalledOnce();
    press('Enter');
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('never explains its kind of card, which it does not name, though it is the first of it', () => {
    const { container, unmount } = show(fork, { isNewKind: true });
    expect(container.textContent).toContain(KIND_LINES.fork);
    unmount();
    const test = show(fork, { isNewKind: true, hidesAnswer: true });
    expect(test.container.textContent).not.toContain(KIND_LINES.fork);
    answerByTouch(fork);
    expect(test.container.textContent).not.toContain(KIND_LINES.fork);
  });
});

describe('the keyboard alone', () => {
  it.each(cards.map((scenario) => [scenario.id, scenario] as const))(
    '%s is answered and left with keys',
    (_, scenario) => {
      show(scenario);
      answerByKeys(scenario);
      expect(onAnswer).toHaveBeenCalledOnce();
      expect(onAnswer.mock.calls[0]?.[0].confidence).toBe('medium');
      press('Enter');
      expect(onNext).toHaveBeenCalledOnce();
    },
  );

  it('what is chosen with a key shows as chosen', () => {
    show(fork);
    press('b');
    press('1');
    const chosen = screen.getAllByRole<HTMLInputElement>('radio').map(({ checked }) => checked);
    expect(chosen).toEqual([false, true, false, false, true, false, false, false]);
  });

  it('a click on the card’s text leaves the focus in the card, for the keys', () => {
    show(fork);
    expect(screen.getByRole('article').tabIndex).toBe(-1);
    expect(screen.getByRole('article').hasAttribute('tabindex')).toBe(true);
  });

  it('keys typed into the cost are only text', () => {
    show(messy);
    screen.getByRole('textbox').focus();
    press('a');
    press('h');
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'A. Direct call' }).checked).toBe(
      false,
    );
    press('Tab');
    tap('radio', 'B. Queue');
    type('a broker');
    press('h');
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('keys outside the card, with Ctrl, Cmd or Alt, or held down, do nothing', () => {
    show(price);
    fireEvent.keyDown(document.body, { key: '1' });
    for (const held of ['ctrlKey', 'metaKey', 'altKey', 'repeat']) press('1', { [held]: true });
    expect(screen.getAllByRole<HTMLInputElement>('radio').some(({ checked }) => checked)).toBe(
      false,
    );
    press('1');
    press('m');
    press('Enter', { repeat: true });
    expect(onNext).not.toHaveBeenCalled();
  });

  it('Enter on a link or a button is that one’s own', () => {
    show(ask);
    answerByTouch(ask);
    for (const own of [
      screen.getByRole('link'),
      screen.getByRole('button', { name: 'Next' }),
      screen.getByText('The other questions'),
    ]) {
      fireEvent.keyDown(own, { key: 'Enter' });
    }
    expect(onNext).not.toHaveBeenCalled();
  });

  it('the keys are not read out with the names', () => {
    show(fork);
    for (const key of document.querySelectorAll('kbd')) {
      expect(key.getAttribute('aria-hidden')).toBe('true');
    }
  });
});

describe('focus', () => {
  it('is on the question of a new card, then on the result', () => {
    show(shift);
    expect(focused()).toBe(questionOf(shift, library).heading);
    answerByTouch(shift);
    expect(focused()).toBe('Right');
    expect(document.activeElement?.tagName).toBe('H3');
  });

  it('is there as soon as the card is, so that no key is lost', () => {
    // Drawn as in the app, without the test library waiting for all that comes later.
    const root = document.body.appendChild(document.createElement('div'));
    draw(cardOf(shift), root);
    expect(focused()).toBe(questionOf(shift, library).heading);
    draw(null, root);
    root.remove();
  });

  it('comes with the card’s start, then with the scenario and its marks, in view', () => {
    show(fork);
    expect(scrolled).toHaveBeenLastCalledWith('about', { block: 'nearest' });
    answerByTouch(fork);
    expect(scrolled).toHaveBeenLastCalledWith('scene', { block: 'nearest' });
  });

  it('a new scenario is a new card: unanswered, with nothing picked, and focused', () => {
    const { rerender } = show(fork);
    answerByTouch(fork);
    rerender(cardOf(contestedFork));
    const radios = screen.getAllByRole<HTMLInputElement>('radio');
    expect(radios.some(({ checked }) => checked)).toBe(false);
    expect(focused()).toBe(questionOf(contestedFork, library).heading);
  });
});

describe('a screen reader', () => {
  it('names the card, each group and each choice', () => {
    show(fork);
    expect(
      screen.getByRole('article', { name: library.decisions[0]?.question ?? '' }),
    ).toBeTruthy();
    const options = screen.getByRole('group', { name: 'Which fits best?' });
    expect(within(options).getAllByRole('radio')).toHaveLength(4);
    expect(within(options).getByRole('radio', { name: 'B. Queue' })).toBeTruthy();
    const reasons = screen.getByRole('group', { name: 'Your main reason' });
    expect(within(reasons).getAllByRole('radio')).toHaveLength(4);
    const sure = screen.getByRole('group', { name: 'How sure are you?' });
    expect(within(sure).getAllByRole('button')).toHaveLength(3);
    cleanup();
    show(messy);
    expect(
      screen.getByRole('textbox', { name: 'The cost you accept, in a few words' }),
    ).toBeTruthy();
  });

  it('hears which words are marked, how good each part was, and that a link opens a tab', () => {
    const { container } = show(fork);
    tap('radio', 'B. Queue');
    tap('radio', /read again/);
    tap('button', 'High');
    const marks = [...container.querySelectorAll('mark')].map(({ textContent }) => textContent);
    expect(marks[0]).toBe('marked: Four services');
    expect(container.querySelector('.scene')?.textContent).toContain(
      'Marked: the words that decide it.',
    );
    const said = [...container.querySelectorAll('dd')].map(({ textContent }) => textContent);
    expect(said.slice(0, 2)).toEqual([
      'Right: B. Queue',
      'Not right: The changes can be read again later',
    ]);
    const link = screen.getByRole<HTMLAnchorElement>('link');
    expect(link.textContent).toContain('(opens in a new tab)');
    expect(link.target).toBe('_blank');
  });

  it('groups have names of their own, so two cards’ choices never mix', () => {
    show(fork);
    const names = screen.getAllByRole<HTMLInputElement>('radio').map(({ name }) => name);
    expect(new Set(names).size).toBe(2);
    expect(names.every((name) => name !== '')).toBe(true);
  });
});

describe('picking two questions', () => {
  it('says how many are picked, and closes the others until one is let go', () => {
    show(ask);
    const boxes = screen.getAllByRole<HTMLInputElement>('checkbox');
    const closed = () => boxes.map((box) => box.getAttribute('aria-disabled') === 'true');
    expect(screen.getByRole('status').textContent).toContain('0 of 2');
    press('1');
    press('2');
    expect(screen.getByRole('status').textContent).toContain('2 of 2');
    expect(closed()).toEqual([false, false, true, true]);
    press('1');
    expect(closed()).toEqual([false, false, false, false]);
  });

  it('a third tap ticks nothing, and no box is disabled, which would drop the focus and the keys', () => {
    show(ask);
    const boxes = screen.getAllByRole<HTMLInputElement>('checkbox');
    const ticked = () => boxes.map(({ checked }) => checked);
    boxes[0]?.focus();
    press('2');
    press('3');
    // False: the browser is told not to tick it, so not even a screen reader hears a tick.
    expect(fireEvent.click(there(boxes[0]))).toBe(false);
    expect(ticked()).toEqual([false, true, true, false]);
    expect(boxes.some(({ disabled }) => disabled)).toBe(false);
    press('m');
    expect(onAnswer).toHaveBeenCalledOnce();
  });
});

describe('after the answer', () => {
  it('each result has a word and a sign of its own', () => {
    const drawings = (['much-less', 'less', 'more'] as const).map((way) => {
      const { container } = show(shift);
      press(String(['much-less', 'less', 'same', 'more', 'much-more'].indexOf(way) + 1));
      press('l');
      const word = screen.getByRole('heading', { level: 3 }).textContent;
      const drawing = container.querySelector('.result path')?.getAttribute('d');
      cleanup();
      return [word, drawing];
    });
    expect(drawings.map(([word]) => word)).toEqual(['Right', 'Partly right', 'Not right']);
    expect(new Set(drawings.map(([, drawing]) => drawing)).size).toBe(3);
  });

  it('the result comes first, then that experts split, the case, the source and Next', () => {
    const { container } = show(contestedFork);
    answerByTouch(contestedFork);
    const text = container.querySelector('.feedback')?.textContent ?? '';
    const places = [
      'Not right',
      'Experts split',
      'You chose',
      'The best answer',
      'Sources',
      'Last checked on 1 December 2026',
      'Next',
    ].map((part) => text.indexOf(part));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it('the questions that matter less are folded, and the learner’s own are pointed out', () => {
    show(ask);
    tap('checkbox', /How many/);
    tap('checkbox', /anybody wait/);
    tap('button', 'Low');
    expect(screen.getAllByText('You picked this')).toHaveLength(2);
    const folded = screen.getByText('The other questions').closest('details');
    expect(folded?.open).toBe(false);
    expect(folded?.textContent).toContain('Which language');
    // Read out in one go, the two are apart.
    const [label] = screen.getAllByText('You picked this').map((one) => one.parentElement);
    expect(label?.textContent).toMatch(/^(Decides it|Changes [a-z ]+)\. You picked this$/);
  });
});

describe('what goes on after a card', () => {
  const more = vi.fn<NonNullable<CardProps['more']>>(() => <textarea aria-label="more" />);

  it('the answer comes with what was picked', () => {
    show(messy);
    tap('radio', /Queue/);
    type('a broker');
    tap('button', 'High');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(
      { result: 'right', confidence: 'high' },
      { picks: ['B'], cost: 'a broker' },
    );
  });

  it('more can be done with an answered card, and not before', () => {
    show(messy, { more });
    expect(more).not.toHaveBeenCalled();
    answerByTouch(messy);
    expect(more).toHaveBeenCalledWith({ picks: ['A'], cost: 'a broker' });
    expect(screen.getByLabelText('more')).toBeTruthy();
  });

  it('never in a test', () => {
    show(messy, { more, hidesAnswer: true });
    answerByTouch(messy);
    expect(more).not.toHaveBeenCalled();
  });

  it('Enter in a text there does not leave the card', () => {
    show(messy, { more });
    answerByTouch(messy);
    screen.getByLabelText('more').focus();
    press('Enter');
    expect(onNext).not.toHaveBeenCalled();
  });
});
