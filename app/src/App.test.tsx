import { cleanup, render, screen, waitFor } from '@testing-library/preact';
import { render as draw } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { ProgressStore } from './progress/store';
import { detailFromHash, routeFromHash } from './routes';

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

describe('routeFromHash', () => {
  it('opens Today for its own hash, an empty hash and a hash it does not know', () => {
    for (const hash of ['#/today', '', '#/nowhere', '#']) expect(routeFromHash(hash)).toBe('today');
  });

  it('takes apart the screen and which of its things is meant', () => {
    expect(routeFromHash('#/session/7')).toBe('session');
    expect(detailFromHash('#/session/7')).toBe('7');
    for (const hash of ['#/session', '#/session/', ''])
      expect(detailFromHash(hash)).toBeUndefined();
  });
});
