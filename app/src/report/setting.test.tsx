import { useContext } from 'preact/hooks';
import { expect, it, vi } from 'vitest';
import { ReportTo } from './ReportProblem.tsx';

vi.mock('./address', () => ({ REPORT_ADDRESS: 'reports@example.com' }));
vi.mock('../content/load', () => ({ loadContent: () => Promise.resolve(undefined) }));
vi.mock('../progress/store', () => ({
  ProgressStore: class {
    load = () => Promise.resolve();
  },
}));
vi.mock('../App', () => ({ App: () => <>{useContext(ReportTo)}</> }));

it('the app has the address for reports from its one setting', async () => {
  document.body.innerHTML = '<div id="app"></div>';
  await import('../main.tsx');
  expect(document.body.textContent).toBe('reports@example.com');
});
