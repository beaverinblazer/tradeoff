import { render } from 'preact';
import { App } from './App';
import { loadContent } from './content/load';
import { keepUpToDate } from './offline/updates';
import { ProgressStore } from './progress/store';
import { isElsewhere } from './routes';
import './tokens.css';
import './app.css';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app');
const store = new ProgressStore();
void store.load();
const content = loadContent();
if (isElsewhere(location.pathname)) history.replaceState(null, '', '/#/unknown');
root.textContent = '';
render(<App store={store} content={content} />, root);
if (import.meta.env.PROD) {
  keepUpToDate({ loaded: content, hasUnsaved: () => store.hasUnsaved });
}
