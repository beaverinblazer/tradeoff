import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { coverApp } from './Updating.tsx';

let app: HTMLElement;
const screen = () => document.querySelector<HTMLElement>('.updating');
const text = (id: string | null | undefined) =>
  document.getElementById(id ?? '')?.textContent ?? '';

beforeEach(() => {
  document.body.innerHTML = '<div id="app"><button>Start</button></div>';
  const root = document.getElementById('app');
  if (!root) throw new Error('no app');
  app = root;
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('the updating screen', () => {
  it('is read out as it comes: what happens, and that progress stays', () => {
    coverApp(app);
    const it = screen();
    expect(document.activeElement).toBe(it);
    expect(it?.getAttribute('role')).toBe('dialog');
    expect(text(it?.getAttribute('aria-labelledby'))).toBe('Updating Tradeoff…');
    expect(text(it?.getAttribute('aria-describedby'))).toBe('Your progress stays as it is.');
  });

  it('says the version as soon as it is known, and that is read out too', () => {
    const { name } = coverApp(app);
    const status = screen()?.querySelector('[role="status"]');
    expect(status?.textContent).toBe('');
    void act(() => {
      name('413 · 23 December 2026');
    });
    expect(status?.textContent).toBe('Version 413 · 23 December 2026');
  });

  it('keeps the app under it out of reach, and gives it back as it was', () => {
    const start = app.querySelector('button');
    start?.focus();
    const { end } = coverApp(app);
    expect(app.inert).toBe(true);
    end();
    expect(app.inert).toBe(false);
    expect(document.activeElement).toBe(start);
    expect(document.body.children).toHaveLength(1);
  });
});
