// The made-up AI sessions, a card with its Defend and Ask why, and what the day's plan makes of them,
// to try in the dev server; not part of the build. It writes to the dev server's own site data.
import '../src/tokens.css';
import '../src/app.css';
import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Card } from '../src/cards/Card.tsx';
import { contestedFork, fork, library, messy } from '../src/cards/fixture.ts';
import { DATABASE } from '../src/progress/database.ts';
import { ProgressStore } from '../src/progress/store.ts';
import { useProgress } from '../src/progress/useProgress.ts';
import { ReportTo } from '../src/report/ReportProblem.tsx';
import type { Confidence } from '../src/schedule/history.ts';
import { addDays, localDay } from '../src/schedule/days.ts';
import { deckOf } from '../src/schedule/deck.ts';
import { emptyHistory, recordAnswer, recordEpisode } from '../src/schedule/history.ts';
import { planDay } from '../src/schedule/plan.ts';
import { AfterCard } from '../src/sessions/AfterCard.tsx';
import { DefendScreen } from '../src/sessions/DefendScreen.tsx';
import { course } from '../src/sessions/fixture.ts';
import { readMemo } from '../src/sessions/memo.ts';
import { SessionScreen } from '../src/sessions/SessionScreen.tsx';
import { Sessions } from '../src/sessions/Sessions.tsx';

const store = new ProgressStore();
void store.load();

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const follow = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', follow);
    return () => {
      removeEventListener('hashchange', follow);
    };
  }, []);
  return hash;
}

/** In place of the real Today: the plan of today and tomorrow, and buttons that move the course on. */
function FakeToday() {
  const { history, ready } = useProgress(store);
  const deck = useMemo(() => deckOf(course), []);
  const [at, setAt] = useState(0);
  if (!ready) return null;
  const today = localDay(new Date());
  const { putOff } = readMemo();
  const plan = planDay(deck, history, today, putOff);
  const tomorrow = planDay(deck, history, addDays(today, 1), putOff);
  const cards = [fork, messy, contestedFork];
  const card = cards[at % cards.length] ?? fork;
  const part = 'review';
  const [confidence, setConfidence] = useState<Confidence>('medium');
  const next = deck.episodes.find(({ id }) => !history.episodes.some((one) => one.episode === id));
  return (
    <>
      <h1>Preview: AI sessions</h1>
      <p>
        Due today:{' '}
        {plan.session === undefined ? (
          'no session'
        ) : (
          <a href={`#/session/${plan.session}`}>session {plan.session}</a>
        )}
        ; tomorrow: {tomorrow.session === undefined ? 'no session' : `session ${tomorrow.session}`}.
        Defends left today: {plan.defends}. <a href="#/sessions">All sessions</a>
      </p>
      <p>
        First reviews tomorrow:{' '}
        {tomorrow.reviews.map(({ topic }) => `decision ${topic}`).join(', ') || 'none'}
      </p>
      <p>
        <button
          type="button"
          disabled={!next}
          onClick={() => {
            if (next) void store.record(recordEpisode(emptyHistory(), next.id, new Date()));
          }}
        >
          Do the next episode
        </button>{' '}
        <button
          type="button"
          onClick={() => {
            localStorage.clear();
            indexedDB.deleteDatabase(DATABASE).onsuccess = () => {
              location.reload();
            };
          }}
        >
          Delete everything
        </button>
      </p>
      <Card
        key={at}
        scenario={card}
        library={library}
        onAnswer={(answer) => {
          setConfidence(answer.confidence);
          void store.record(
            recordAnswer(
              emptyHistory(),
              { topic: card.decision, scenario: card.id, card: card.card, part, ...answer },
              new Date(),
            ),
          );
        }}
        onNext={() => {
          setAt((now) => now + 1);
        }}
        more={(given) => (
          <AfterCard
            scenario={card}
            library={library}
            planned={{ part }}
            given={given}
            confidence={confidence}
            defends={plan.defends}
          />
        )}
      />
    </>
  );
}

function Preview() {
  const hash = useHash();
  const number = /^#\/session\/(\d+)$/.exec(hash)?.[1];
  return (
    <main class="screen">
      {number !== undefined ? (
        <SessionScreen number={Number(number)} course={course} store={store} />
      ) : hash === '#/sessions' ? (
        <Sessions course={course} store={store} />
      ) : hash === '#/defend' ? (
        <DefendScreen course={course} store={store} />
      ) : (
        <FakeToday />
      )}
      {hash !== '' && (
        <p>
          <a href="#/today">Preview’s start</a>
        </p>
      )}
    </main>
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
