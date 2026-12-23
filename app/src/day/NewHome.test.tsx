import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { changeMemo } from '../sessions/memo.ts';
import { NewHome } from './NewHome.tsx';

const OLD = 'tradeoffapp.pages.dev';
const showAt = (hostname: string) => {
  vi.stubGlobal('location', { hostname });
  return render(<NewHome />).container;
};
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  changeMemo({ knowsHome: undefined });
  localStorage.clear();
});

describe('the line about the new address', () => {
  it('at the old address says where the home is, and leads to Export here and Import there', () => {
    expect(showAt(OLD).textContent).toContain(
      'Tradeoff’s home is now https://tradeoff.beaverinblazer.site.',
    );
    const to = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
    expect(to('https://tradeoff.beaverinblazer.site')).toBe(
      'https://tradeoff.beaverinblazer.site/',
    );
    expect(to('export it here')).toBe('#/backup');
    expect(to('import it there')).toBe('https://tradeoff.beaverinblazer.site/#/backup');
  });

  it('shows at no other address: not at the new one, a preview, this machine or a look-alike', () => {
    for (const host of [
      'tradeoff.beaverinblazer.site',
      `abc123.${OLD}`,
      'localhost',
      `${OLD}.elsewhere.test`,
      `my${OLD}`,
    ]) {
      expect(showAt(host).textContent, host).toBe('');
      cleanup();
    }
  });

  it('can be put away, and stays away', () => {
    showAt(OLD);
    fireEvent.click(screen.getByRole('button', { name: 'Hide this' }));
    expect(screen.queryByRole('link')).toBeNull();
    cleanup();
    expect(showAt(OLD).textContent).toBe('');
  });

  it('can be put away where the browser stores nothing, for as long as the tab is open', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    showAt(OLD);
    fireEvent.click(screen.getByRole('button', { name: 'Hide this' }));
    cleanup();
    expect(showAt(OLD).textContent).toBe('');
  });
});
