// The app with buttons that record made-up answers, to try saving, two tabs, export and import in
// the dev server; not part of the build. It writes to the dev server's own site data.
import { render } from 'preact';
import { App } from '../src/App.tsx';
import { loadContent } from '../src/content/load.ts';
import { VERSION } from '../src/progress/log.ts';
import { DATABASE } from '../src/progress/database.ts';
import { ProgressStore } from '../src/progress/store.ts';
import { emptyHistory, recordAnswer } from '../src/schedule/history.ts';
import '../src/tokens.css';
import '../src/app.css';

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
const store = new ProgressStore();
void store.load();
const content = loadContent();

/** Made-up answers a minute apart, the last one now. */
const answers = (count: number) => {
  const now = Date.now();
  const first = store.state.history.answers.length;
  let log = emptyHistory();
  for (let n = 0; n < count; n += 1) {
    const answer = {
      topic: (n % 80) + 1,
      scenario: `fixture-${first + n}`,
      card: 'fork',
      part: 'review',
      result: 'right',
      confidence: 'medium',
    } as const;
    log = recordAnswer(log, answer, new Date(now - (count - 1 - n) * 60_000));
  }
  return log;
};

/** Writes to the database as only a fault or a newer version would. */
const tamper = (version: number, change: (transaction: IDBTransaction) => void) => {
  const request = indexedDB.open(DATABASE, version);
  request.onupgradeneeded = () => {
    if (request.transaction) change(request.transaction);
  };
  request.onsuccess = () => {
    if (version === VERSION) change(request.result.transaction('answers', 'readwrite'));
    request.result.close();
    location.reload();
  };
};

const actions: Record<string, () => void> = {
  'Record an answer': () => void store.record(answers(1)),
  'Import 30,000': () => void store.import(answers(30_000)),
  'Damage an entry': () => {
    tamper(VERSION, (transaction) => {
      transaction.objectStore('answers').put({ at: 'FIXTURE' }, 'bad');
    });
  },
  'Come from a newer version': () => {
    tamper(VERSION + 1, () => undefined);
  },
  'Delete everything': () => {
    localStorage.clear();
    indexedDB.deleteDatabase(DATABASE).onsuccess = () => {
      location.reload();
    };
  },
};

render(
  <>
    <App store={store} content={content} />
    <footer class="screen">
      {Object.entries(actions).map(([name, act]) => (
        <button key={name} type="button" onClick={act}>
          {name}
        </button>
      ))}
    </footer>
  </>,
  root,
);
