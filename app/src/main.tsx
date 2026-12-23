// First, so that a screen's own styles come after them.
import './tokens.css';
import './app.css';
import { render } from 'preact';
import { App } from './App';
import { loadContent } from './content/load';
import { keepUpToDate } from './offline/updates';
import { ProgressStore } from './progress/store';
import { REPORT_ADDRESS } from './report/address';
import { ReportTo } from './report/ReportProblem';
import { isElsewhere } from './routes';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app');
const store = new ProgressStore();
void store.load();
const content = loadContent();
if (isElsewhere(location.pathname)) history.replaceState(null, '', '/#/unknown');
root.textContent = '';
render(
  <ReportTo.Provider value={REPORT_ADDRESS}>
    <App store={store} content={content} />
  </ReportTo.Provider>,
  root,
);
if (import.meta.env.PROD) {
  keepUpToDate({ loaded: content, hasUnsaved: () => store.hasUnsaved });
}
