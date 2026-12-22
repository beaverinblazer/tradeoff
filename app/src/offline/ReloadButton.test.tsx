import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, expect, it, vi } from 'vitest';
import { ReloadButton } from './ReloadButton.tsx';
import * as updates from './updates.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('a reload first fetches the newest version, once, and says that it is coming', () => {
  const fetching = vi.spyOn(updates, 'fetchNewest').mockReturnValue(new Promise(() => undefined));
  render(<ReloadButton text="Reload" />);
  const button = screen.getByRole('button', { name: 'Reload' });
  fireEvent.click(button);
  expect(button.textContent).toBe('One moment…');
  fireEvent.click(button);
  expect(fetching).toHaveBeenCalledOnce();
});
