import { useContext } from 'preact/hooks';
import { expect, it, vi } from 'vitest';

vi.mock('../content/load', () => ({ loadContent: () => Promise.resolve(undefined) }));
vi.mock('../progress/store', () => ({
  ProgressStore: class {
    load = () => Promise.resolve();
  },
}));

/** What the app is given when the setting says this. */
async function givenBy(TAKES_FEEDBACK: boolean, COFFEE_ADDRESS: string) {
  vi.resetModules();
  vi.doMock('./setting', () => ({ SERVICE: {}, TAKES_FEEDBACK, COFFEE_ADDRESS }));
  // Anew each time: it must read the same contexts as the page that is started.
  vi.doMock('../App', async () => {
    const { CoffeeAt } = await import('./Coffee.tsx');
    const { FeedbackTo } = await import('./Feedback.tsx');
    return { App: () => `${typeof useContext(FeedbackTo)} ${useContext(CoffeeAt)}` };
  });
  document.body.innerHTML = '<div id="app"></div>';
  await import('../main.tsx');
  return document.body.textContent;
}

it('the app has its feedback and its coffee link from the one setting', async () => {
  expect(await givenBy(false, '')).toBe('undefined ');
  expect(await givenBy(true, 'https://example.com/')).toBe('function https://example.com/');
});
