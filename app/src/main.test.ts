import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const keepUpToDate =
  vi.fn<
    (options: {
      loaded: unknown;
      hasUnsaved: () => boolean;
      cover: () => { end: () => void };
    }) => void
  >();
const content = Promise.resolve(undefined);
const sendTo = vi.fn<(service: unknown, version: () => string) => undefined>();
let isUnsaved = false;
let isSending = false;
vi.mock('./feedback/send', () => ({ isSending: () => isSending, sendTo }));
vi.mock('./feedback/setting', () => ({ TAKES_FEEDBACK: true, COFFEE_ADDRESS: '', SERVICE: {} }));
vi.mock('./offline/updates', () => ({ keepUpToDate, versionName: () => 'dev' }));
vi.mock('./content/load', () => ({ loadContent: () => content }));
vi.mock('./App', () => ({ App: () => 'the app' }));
vi.mock('./progress/store', () => ({
  ProgressStore: class {
    load = () => Promise.resolve();
    get hasUnsaved() {
      return isUnsaved;
    }
  },
}));

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"><p>Loading Tradeoff…</p></div>';
});
afterEach(() => {
  vi.unstubAllEnvs();
  keepUpToDate.mockReset();
});

it('the built app takes the place of the loading line, and keeps itself on the device', async () => {
  vi.stubEnv('PROD', true);
  await import('./main');
  expect(document.body.textContent).toBe('the app');
  expect(keepUpToDate).toHaveBeenCalledOnce();
  const options = keepUpToDate.mock.calls[0]?.[0];
  expect(options?.loaded).toBe(content);
  expect(options?.hasUnsaved()).toBe(false);
  isUnsaved = true;
  expect(options?.hasUnsaved()).toBe(true);
  isUnsaved = false;
  // A message on its way, which a new version's reload would cut off.
  isSending = true;
  expect(options?.hasUnsaved()).toBe(true);
});

it('a problem report names the version as Help does', async () => {
  await import('./main');
  expect(sendTo.mock.lastCall?.[1]()).toBe('dev');
});

it('the updating screen covers the whole app', async () => {
  vi.stubEnv('PROD', true);
  await import('./main');
  const screen = keepUpToDate.mock.calls[0]?.[0].cover();
  expect(document.getElementById('app')?.inert).toBe(true);
  expect(document.body.textContent).toContain('Updating Tradeoff…');
  screen?.end();
  expect(document.body.textContent).toBe('the app');
});

it('an address beside the page becomes one that says there is nothing', async () => {
  history.replaceState(null, '', '/foo');
  await import('./main');
  expect(location.pathname + location.hash).toBe('/#/unknown');
  vi.resetModules();
  history.replaceState(null, '', '/index.html#/progress');
  await import('./main');
  expect(location.pathname + location.hash).toBe('/index.html#/progress');
  history.replaceState(null, '', '/');
});

it('the dev server has no worker, which would keep old code', async () => {
  vi.stubEnv('PROD', false);
  await import('./main');
  expect(keepUpToDate).not.toHaveBeenCalled();
});
