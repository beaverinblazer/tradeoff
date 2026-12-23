import { expect, it, vi } from 'vitest';
import { keepUpToDate } from './updates.ts';

vi.mock('../../worker/switch.ts', () => ({ OFFLINE: false }));

it('with offline switched off the page asks for no worker, or it would bring it back', async () => {
  const register = vi.fn();
  const value = Object.assign(new EventTarget(), { controller: null, register });
  Object.defineProperty(navigator, 'serviceWorker', { value, configurable: true });
  keepUpToDate({ loaded: Promise.resolve(), hasUnsaved: () => false, cover: vi.fn() });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(register).not.toHaveBeenCalled();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});
