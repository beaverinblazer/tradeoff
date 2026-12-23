// First, so that a screen's own styles come after them.
import './tokens.css';
import './app.css';
import { render } from 'preact';
import { App } from './App';
import { loadContent } from './content/load';
import { CoffeeAt } from './feedback/Coffee';
import { FeedbackTo } from './feedback/Feedback';
import { isSending, sendTo } from './feedback/send';
import { COFFEE_ADDRESS, SERVICE, TAKES_FEEDBACK } from './feedback/setting';
import { coverApp } from './offline/Updating';
import { keepUpToDate, versionName } from './offline/updates';
import { ProgressStore } from './progress/store';
import { isElsewhere } from './routes';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app');
const store = new ProgressStore();
void store.load();
const content = loadContent();
if (isElsewhere(location.pathname)) history.replaceState(null, '', '/#/unknown');
root.textContent = '';
render(
  <FeedbackTo.Provider value={TAKES_FEEDBACK ? sendTo(SERVICE, versionName) : undefined}>
    <CoffeeAt.Provider value={COFFEE_ADDRESS}>
      <App store={store} content={content} />
    </CoffeeAt.Provider>
  </FeedbackTo.Provider>,
  root,
);
if (import.meta.env.PROD) {
  keepUpToDate({
    loaded: content,
    hasUnsaved: () => store.hasUnsaved || isSending(),
    cover: () => coverApp(root),
  });
}
