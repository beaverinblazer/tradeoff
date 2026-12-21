import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { routeFromHash } from './routes';

afterEach(() => {
  cleanup();
  location.hash = '';
});

describe('app shell', () => {
  it('shows the name and a Today screen with its heading', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: 'Tradeoff' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Today');
  });
});

describe('routeFromHash', () => {
  it('opens Today for its own hash, an empty hash and a hash it does not know', () => {
    for (const hash of ['#/today', '', '#/nowhere', '#']) expect(routeFromHash(hash)).toBe('today');
  });
});
