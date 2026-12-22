import { cleanup, render, screen, waitFor } from '@testing-library/preact';
import { render as draw } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { course } from './decisions/fixture';
import { ProgressStore } from './progress/store';
import { detailFromHash, routeFromHash, titleFromHash } from './routes';

const store = new ProgressStore();
const none = Promise.resolve(undefined);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  location.hash = '';
});

describe('app shell', () => {
  it('shows the name and a Today screen with its heading', () => {
    render(<App store={store} content={none} />);
    expect(screen.getByRole('link', { name: 'Tradeoff' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Today');
  });

  it('follows a screen that leads on before the shell listens', async () => {
    history.replaceState(null, '', '#/backup');
    // Drawn without waiting for the shell's effects; then the address changes, with no event left.
    draw(<App store={store} content={none} />, document.body);
    history.replaceState(null, '', '#/today');
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Today');
    });
    draw(null, document.body);
  });

  it('follows the hash to another screen, from its top, and the focus goes with it', async () => {
    const scroll = vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    render(<App store={store} content={none} />);
    location.hash = '#/backup';
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Back up');
    });
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(scroll).toHaveBeenCalledWith(0, 0);
    expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Back up');
  });
});

describe('the title', () => {
  it('is each screen’s own, and follows the address', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    render(<App store={store} content={none} />);
    expect(document.title).toBe('Today · Tradeoff');
    location.hash = '#/decisions/13';
    await waitFor(() => {
      expect(document.title).toBe('Decision 13 · Tradeoff');
    });
    const hashes = [
      ...['today', 'day', 'session/7', 'session/8', 'sessions', 'defend', 'test/first'],
      ...['test/final', 'decisions', 'decisions/1', 'progress', 'backup', 'privacy', 'nowhere'],
    ].map((one) => `#/${one}`);
    expect(new Set(hashes.map(titleFromHash)).size).toBe(hashes.length);
  });
});

describe('the title of what isn’t there', () => {
  const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
  const goes = async (to: string, title: string) => {
    location.hash = to;
    await waitFor(() => {
      expect(document.title).toBe(`${title} · Tradeoff`);
    });
  };

  it('names no session or decision, and the next screen has its own again', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const ready = new ProgressStore();
    ready.state = { ...ready.state, ready: true };
    location.hash = '#/decisions/999';
    render(<App store={ready} content={Promise.resolve(course)} />);
    await goes('#/decisions/999', 'No such decision');
    expect(heading()).toBe('No such decision');
    await goes('#/decisions/1', 'Decision 1');
    await goes('#/decisions/998', 'No such decision');
    await goes('#/session/999', 'No such AI session');
    await goes('#/backup', 'Back up');
    ready.close();
  });

  it('is the same for a decision that is kept for the closing unit, so it gives nothing away', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const closing = course.course.units.find(({ kind }) => kind === 'closing')?.number;
    const kept = course.decisions.find(({ unit }) => unit === closing)?.number;
    expect(kept).toBeDefined();
    const ready = new ProgressStore();
    ready.state = { ...ready.state, ready: true };
    location.hash = `#/decisions/${kept}`;
    render(<App store={ready} content={Promise.resolve(course)} />);
    await goes(`#/decisions/${kept}`, 'No such decision');
    ready.close();
  });
});

describe('an address that nothing is at', () => {
  it('says so, and leads to Today', () => {
    location.hash = '#/foo';
    render(<App store={store} content={none} />);
    expect(screen.getByRole('main').textContent).toContain('There is nothing at this address.');
    expect(screen.getByRole('link', { name: 'Go to Today' }).getAttribute('href')).toBe('#/today');
  });
});

describe('the privacy note', () => {
  it('is linked from every screen, and says what is saved, where, and what others see', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    location.hash = '#/backup';
    render(<App store={store} content={none} />);
    const link = screen.getByRole('link', { name: 'Privacy' });
    location.hash = link.getAttribute('href') ?? '';
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Privacy');
    });
    const text = screen.getByRole('main').textContent;
    expect(text).toContain('no accounts, no cookies and no statistics');
    expect(text).toContain('For a card you take there, the text has your answer in it');
    expect(text).toContain('Safari may do so after a week without a visit');
    expect(text).toContain('Only in this browser, on this device');
    expect(text).toContain('is not sent to us or to anybody else');
    expect(text).toContain('Cloudflare, which hosts this site, sees ordinary web requests');
  });
});

describe('the address', () => {
  it('leads from the list to a decision and on to another, with one course for every screen', async () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const ready = new ProgressStore();
    ready.state = { ...ready.state, ready: true };
    location.hash = '#/decisions/1';
    render(<App store={ready} content={Promise.resolve(course)} />);
    const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
    await waitFor(() => {
      expect(heading()).toBe('FIXTURE: how do we make reads fast for hot data?');
    });
    location.hash = '#/decisions/2';
    await waitFor(() => {
      expect(heading()).toBe('FIXTURE: one application or several services?');
    });
    location.hash = '#/progress';
    await waitFor(() => {
      expect(heading()).toBe('Progress');
    });
    ready.close();
  });

  it('names one thing of a screen in its second part, or none', () => {
    expect(routeFromHash('#/decisions/13')).toBe('decisions');
    expect(detailFromHash('#/decisions/13')).toBe('13');
    for (const hash of ['#/decisions', '#/decisions/', '']) {
      expect(detailFromHash(hash)).toBeUndefined();
    }
  });
});

describe('routeFromHash', () => {
  it('opens Today for its own hash and an empty hash, and says when it does not know one', () => {
    for (const hash of ['#/today', '', '#', '#/']) expect(routeFromHash(hash)).toBe('today');
    for (const hash of ['#/test/xyz', '#/test', '#/nowhere', '#today-is', '#/Today']) {
      expect(routeFromHash(hash)).toBe('unknown');
    }
  });

  it('takes apart the screen and which of its things is meant', () => {
    expect(routeFromHash('#/session/7')).toBe('session');
    expect(detailFromHash('#/session/7')).toBe('7');
    for (const hash of ['#/session', '#/session/', ''])
      expect(detailFromHash(hash)).toBeUndefined();
  });
});
