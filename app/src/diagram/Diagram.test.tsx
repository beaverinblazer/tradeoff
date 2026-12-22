import { partsAt } from '@tradeoff/content/schema';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Diagram, type DiagramProps } from './Diagram.tsx';
import { company, line, longWords, replicas, shop } from './fixture.ts';
import type { Mark } from './words.ts';

/** The browser telling the diagram its frame changed: jsdom has no layout, so no observer. */
let resized: () => void = () => undefined;
const observe = vi.fn();
const disconnect = vi.fn();
let frameWidth = 0;

beforeEach(() => {
  frameWidth = 608;
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => frameWidth);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.style.fontSize = '';
});

const parts = ['app', 'server', 'cache', 'app-server', 'server-cache'];
const show = (props: Partial<DiagramProps> = {}) =>
  render(<Diagram diagram={shop} step={2} {...props} />).container;
/** One that can be answered, with the marks the caller gives. */
const ask = (props: Partial<DiagramProps> = {}) =>
  show({ choices: parts, onChoose: vi.fn(), ...props });
const partOf = (container: Element, id: string) =>
  container.querySelectorAll(`.canvas svg [data-part="${id}"]`);
const texts = (container: Element, selector: string) =>
  [...container.querySelectorAll(selector)].map(({ textContent }) => textContent);
const buttonNames = () =>
  screen.queryAllByRole('button').map((button) => button.getAttribute('aria-label'));

describe('the picture', () => {
  it('has the parts of its step, and is named by the diagram’s title', () => {
    const container = show({ step: 1 });
    expect(screen.getByRole('img', { name: 'FIXTURE: a shop' })).toBeTruthy();
    expect(texts(container, '.canvas .box text')).toEqual(['App', 'Server']);
    expect(partOf(container, 'app-server').length).toBeGreaterThan(0);
    expect(partOf(container, 'cache')).toHaveLength(0);
  });

  it('a new box says so in a word', () => {
    const container = show();
    expect(texts(container, '.box.new')).toEqual(['CacheNew']);
    expect(texts(container, '.box:not(.new)')).toEqual(['App', 'Server']);
  });

  it('a new arrow has a class of its own, for its heavier line', () => {
    const container = show();
    expect(container.querySelector('.arrow.new [d]')?.parentElement?.dataset.part).toBe(
      'server-cache',
    );
    expect(partOf(container, 'app-server')[0]?.classList.contains('new')).toBe(false);
  });

  it('every kind of box has its own icon', () => {
    const container = show({ diagram: company, step: 6 });
    const icons = [...container.querySelectorAll('.canvas .icon')];
    const byKind = new Map(
      icons.map((icon) => [icon.getAttribute('data-kind'), icon.getAttribute('d')]),
    );
    expect(byKind.size).toBe(7);
    expect(new Set(byKind.values()).size).toBe(7);
  });

  it('the key names the marks that are on it, and no others', () => {
    expect(texts(show(), '.key li')).toEqual([
      'client',
      'service',
      'cache',
      'waits for an answer',
      'new at this step',
    ]);
    cleanup();
    expect(texts(show({ step: 1 }), '.key li')).toEqual([
      'client',
      'service',
      'waits for an answer',
    ]);
    cleanup();
    expect(texts(show({ diagram: company, step: 4 }), '.key li')).toContain('does not wait');
  });

  it('labels with no room are numbered, and listed under the diagram in that order', () => {
    frameWidth = 328;
    const container = show({ diagram: company, step: 1 });
    const numbers = texts(container, '.note').filter((text) => /^\d$/.test(text));
    expect(texts(container, '.notes li')).toHaveLength(numbers.length);
    cleanup();
    frameWidth = 290;
    const narrow = show();
    expect(texts(narrow, '.note')).toEqual(['1', '2']);
    expect(texts(narrow, '.notes li')).toEqual(['orders', 'reads']);
    // The numbers are only in the picture, and the labels are in the words already.
    expect(narrow.querySelector('.notes')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('answering', () => {
  it('reports the part that was chosen, a box or an arrow', () => {
    const onChoose = vi.fn();
    ask({ onChoose });
    fireEvent.click(screen.getByRole('button', { name: /^Server, / }));
    fireEvent.click(screen.getByRole('button', { name: /^Server to Cache/ }));
    expect(onChoose.mock.calls).toEqual([['server'], ['server-cache']]);
  });

  it('only the parts the caller names can be chosen, and show that they can', () => {
    const container = ask({ choices: ['cache'] });
    expect(buttonNames()).toEqual(['Cache, new']);
    const open = [...container.querySelectorAll('.canvas svg [data-sign="open"]')];
    expect(open.map((one) => one.closest('[data-part]')?.getAttribute('data-part'))).toEqual([
      'cache',
      'cache',
    ]);
  });

  it('a part of another step can’t be chosen', () => {
    ask({ step: 1 });
    expect(buttonNames()).toHaveLength(3);
  });

  it('without a listener nothing can be chosen, and the marks stay', () => {
    const container = show({ choices: parts, marks: { cache: 'right' } });
    expect(buttonNames()).toEqual([]);
    expect(partOf(container, 'cache')[0]?.getAttribute('data-sign')).toBe('right');
  });

  it('every part is a real button, so Tab, Enter and Space work', () => {
    ask();
    const buttons = screen.getAllByRole<HTMLButtonElement>('button');
    expect(buttons).toHaveLength(5);
    for (const button of buttons) {
      expect([button.tagName, button.type, button.tabIndex]).toEqual(['BUTTON', 'button', 0]);
    }
  });

  it('Tab goes through the parts as one reads', () => {
    ask({ diagram: company, choices: ['notifications', 'server', 'app', 'menu-cache'], step: 5 });
    expect(buttonNames().map((name) => name?.split(',')[0])).toEqual([
      'Menu cache',
      'App',
      'Server',
      'Notifications',
    ]);
  });

  it('Tab follows a row whose arrows run side by side', () => {
    frameWidth = 328;
    ask({ diagram: replicas, step: 3, choices: partsAt(replicas, 3) });
    const names = buttonNames().map((name) => name?.split(',')[0]);
    const row = names.indexOf('Customer app');
    expect(names.slice(row, row + 5)).toEqual([
      'Customer app',
      'Customer app to Menu service',
      'Menu service',
      'Menu service to Primary database',
      'Primary database',
    ]);
  });

  it('a button lies over its part', () => {
    const container = ask();
    const box = partOf(container, 'cache')[0]?.querySelector('rect');
    const { left, top, width, height } = screen.getByRole('button', { name: 'Cache, new' }).style;
    const units = ['x', 'y', 'width', 'height'].map((name) => Number(box?.getAttribute(name)) / 16);
    expect([left, top, width, height].map(parseFloat)).toEqual(units);
  });
});

describe('marks', () => {
  it('each mark has its own sign, on a box and on an arrow', () => {
    const container = ask({
      marks: { app: 'selected', server: 'right', cache: 'wrong', 'server-cache': 'wrong' },
    });
    const signs = [...container.querySelectorAll('.sign')].map((sign) => [
      sign.getAttribute('data-sign'),
      sign.querySelector('path')?.getAttribute('d'),
    ]);
    expect(signs.map(([sign]) => sign).sort()).toEqual(['right', 'selected', 'wrong', 'wrong']);
    expect(new Set(signs.map(([, drawing]) => drawing)).size).toBe(3);
  });

  it('an arrow without a label has its sign too', () => {
    const bare = 'kitchen-orders-database';
    const signs = (props: Partial<DiagramProps>) =>
      show({ diagram: company, step: 4, ...props }).querySelectorAll('.sign').length;
    expect(signs({ choices: [bare], onChoose: vi.fn() })).toBe(1);
    cleanup();
    expect(signs({ marks: { [bare]: 'right' } })).toBe(1);
  });

  it('a sign is at the corner of its box or label', () => {
    const container = ask({ marks: { cache: 'right', 'server-cache': 'wrong' } });
    for (const part of container.querySelectorAll('.box[data-part="cache"], .note.new')) {
      const [x = 0, y = 0, width = 0] = ['x', 'y', 'width'].map((name) =>
        Number(part.querySelector('rect')?.getAttribute(name)),
      );
      const place = part.querySelector('.sign')?.getAttribute('transform') ?? '';
      const [left = 0, top = 0] = (place.match(/[\d.]+/g) ?? []).map(Number);
      expect(Math.abs(left - (x + width))).toBeLessThan(10);
      expect(Math.abs(top - y)).toBeLessThan(10);
    }
    expect(container.querySelectorAll('.sign')).toHaveLength(4);
  });

  it('a selected part is a pressed button', () => {
    ask({ marks: { server: 'selected' } });
    const pressed = screen.getAllByRole('button', { pressed: true });
    expect(pressed.map((button) => button.getAttribute('aria-label'))).toEqual(['Server, service']);
  });

  it.each<[Mark, string]>([
    ['right', 'Server, service, right'],
    ['wrong', 'Server, service, wrong'],
  ])('a %s part says so in its name', (mark, name) => {
    ask({ marks: { server: mark } });
    expect(screen.getByRole('button', { name, pressed: false })).toBeTruthy();
  });
});

describe('in words', () => {
  it('the text version lists every part with what it is, whether it is new, and its mark', () => {
    show({ marks: { app: 'selected', cache: 'wrong' } });
    const words = screen.getByText('The diagram in words').closest('details');
    if (!words) throw new Error('no text version');
    const items = within(words).getAllByRole('listitem', { hidden: true });
    expect(items.map(({ textContent }) => textContent)).toEqual([
      'App, client, your choice',
      'Server, service',
      'Cache, new, wrong',
      'App to Server, orders, waits for an answer',
      'Server to Cache, reads, waits for an answer, new',
    ]);
  });

  it('an arrow that does not wait says so', () => {
    ask({ diagram: company, step: 4, choices: ['server-order-events'] });
    expect(buttonNames()).toEqual(['Server to Order events, order placed, does not wait, new']);
  });
});

describe('the room it has', () => {
  const columns = (container: Element) =>
    new Set([...container.querySelectorAll('.box > rect')].map((box) => box.getAttribute('x')))
      .size;

  it('is measured, and measured again when it changes', () => {
    const container = show({ diagram: line, step: 1 });
    expect(columns(container)).toBe(6);
    expect(observe).toHaveBeenLastCalledWith(container.querySelector('.frame'));
    frameWidth = 328;
    void act(() => {
      resized();
    });
    expect(columns(container)).toBe(1);
  });

  it('is a phone’s until it is known', () => {
    frameWidth = 0;
    expect(columns(show())).toBe(3);
  });

  it('is watched only as long as the diagram is there', () => {
    show();
    disconnect.mockClear();
    cleanup();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('counts for less when the learner’s text is larger, so the text can grow', () => {
    document.documentElement.style.fontSize = '32px';
    expect(columns(show({ diagram: line, step: 1 }))).toBe(1);
  });

  it('a diagram too wide for it scrolls in a frame the keyboard can reach', () => {
    frameWidth = 328;
    show({ diagram: longWords, step: 1 });
    expect(screen.getByRole('group', { name: 'FIXTURE: long words' }).tabIndex).toBe(0);
    cleanup();
    show();
    expect(screen.queryByRole('group', { name: 'FIXTURE: a shop' })).toBeNull();
  });
});
