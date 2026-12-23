// The app with a made-up course of the real size and learners at different points of it, to look at
// the decisions and the progress screen in the dev server; not part of the build. Nothing
// is saved unless a card is answered on Today.
import '../src/tokens.css';
import '../src/app.css';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { App } from '../src/App.tsx';
import {
  afterTheCourse,
  course,
  learnerAfter,
  testCard,
  upToFinalTest,
} from '../src/decisions/fixture.ts';
import { ProgressStore } from '../src/progress/store.ts';
import { ReportTo } from '../src/report/ReportProblem.tsx';
import { type LocalDay, addDays, localDay } from '../src/schedule/days.ts';
import { type History, emptyHistory } from '../src/schedule/history.ts';

const days = (from: LocalDay, to: LocalDay) =>
  Math.round((Date.parse(`${to}T00:00Z`) - Date.parse(`${from}T00:00Z`)) / 86_400_000);

/** The log moved in time, so that its last day is today. */
function upToToday(log: History): History {
  const entries = [...log.answers, ...log.episodes, ...log.sessions];
  const last = entries.reduce((late, { day }) => (day > late ? day : late), '');
  const by = days(last, localDay(new Date()));
  const move = <E extends { at: string; day: LocalDay }>(one: E): E => ({
    ...one,
    at: `${addDays(one.at.slice(0, 10), by)}${one.at.slice(10)}`,
    day: addDays(one.day, by),
  });
  return {
    answers: log.answers.map(move),
    episodes: log.episodes.map(move),
    sessions: log.sessions.map(move),
  };
}

const LEARNERS: Record<string, () => History> = {
  'Third week': () => upToToday(learnerAfter(3).history),
  'First day': emptyHistory,
  'Half a year': () => upToToday(learnerAfter(26).history),
  'After the final test': () =>
    upToToday(
      upToFinalTest().answers(testCard('test-90', 90)).answers(testCard('test-1', 1)).history,
    ),
  'After the course': () => upToToday(afterTheCourse().history),
};

/** A store that is never opened and hears no other tab, which would make it save what it holds. */
function storeWith(history: History) {
  const store = new ProgressStore();
  store.close();
  store.state = { ...store.state, ready: true, loaded: true, history };
  return store;
}

const content = Promise.resolve(course);

function Preview() {
  const [store, setStore] = useState(() => storeWith(upToToday(learnerAfter(3).history)));
  return (
    <>
      <App key={store.state.history} store={store} content={content} />
      <footer class="screen">
        {Object.entries(LEARNERS).map(([name, history]) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setStore(storeWith(history()));
            }}
          >
            {name}
          </button>
        ))}
      </footer>
    </>
  );
}

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
render(
  <ReportTo.Provider value="reports@example.com">
    <Preview />
  </ReportTo.Provider>,
  root,
);
