// The app on the made-up course, with a button for the next day, in the dev server; not part of the
// build. It writes to the dev server's own site data.
import '../src/tokens.css';
import '../src/app.css';
import { render } from 'preact';
import { App } from '../src/App.tsx';
import { fixtureContent } from '../src/content/fixture.ts';
import { DATABASE } from '../src/progress/database.ts';
import { ProgressStore } from '../src/progress/store.ts';
import { ReportTo } from '../src/report/ReportProblem.tsx';
import { emptyHistory, recordEpisode, recordSession } from '../src/schedule/history.ts';
import { promptVersion } from '../src/sessions/prompt.ts';

/** How many days this page is ahead of the clock. */
const KEY = 'preview-days-ahead';
const ahead = Number(localStorage.getItem(KEY) ?? 0);
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...given: [] | [string | number | Date]) {
    if (given.length > 0) {
      super(...(given as [string]));
      return;
    }
    super();
    // By the calendar, so that a clock change does not move the hour.
    this.setDate(this.getDate() + ahead);
  }
} as DateConstructor;

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
const store = new ProgressStore();
void store.load();
const content = Promise.resolve(fixtureContent());

const actions: Record<string, () => void> = {
  'Next day': () => {
    localStorage.setItem(KEY, String(ahead + 1));
    location.reload();
  },
  'A month later': () => {
    localStorage.setItem(KEY, String(ahead + 30));
    location.reload();
  },
  'Do all but the last unit': () => {
    const now = new Date();
    const { course, episodes, sessions } = fixtureContent();
    const before = episodes.filter(({ unit }) => unit !== course.units.at(-1)?.number);
    const done = before.reduce((log, { id }) => recordEpisode(log, id, now), emptyHistory());
    void store.record(sessions.reduce((log, one) => recordSession(log, one.number, [], now), done));
  },
  'Do the whole course': () => {
    const now = new Date();
    const { episodes, sessions } = fixtureContent();
    const done = episodes.reduce((log, { id }) => recordEpisode(log, id, now), emptyHistory());
    void store.record(
      sessions.reduce(
        (log, one) =>
          recordSession(log, one.number, one.decisions, now, {
            scores: one.guide.map((_, i) => i % 4),
            chat: 'claude',
            prompt: promptVersion(one.version),
            source: 'code',
          }),
        done,
      ),
    );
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
    <ReportTo.Provider value="reports@example.com">
      <App store={store} content={content} />
    </ReportTo.Provider>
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
