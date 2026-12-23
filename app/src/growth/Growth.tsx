import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { useToday } from '../day/useDay.ts';
import { PageHead } from '../look/Head.tsx';
import { Icon } from '../look/Icon.tsx';
import { Meter, Ring, shareOf } from '../look/Meter.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { testResults } from '../schedule/figures.ts';
import { finalTestLeft, isFinalTestOver } from '../schedule/final-test.ts';
import { type History, believable } from '../schedule/history.ts';
import { COACHING } from '../sessions/words.ts';
import { type SoFar, type UnitSoFar, soFar, unitsSoFar } from './course.ts';
import { FORGIVEN, daysLearned, streakOf } from './days.ts';
import { type Figure, figuresOf } from './figures.ts';
import { ShareRow } from './ShareRow.tsx';
import { type SessionScore, sessionScores } from './scores.ts';
import { TestAnswers } from './TestAnswers.tsx';
import { TestsPart } from './TestsPart.tsx';
import './growth.css';

/** All of it at a glance: a ring, and a few big figures. */
function Glance({ course, history, today }: { course: SoFar } & Omit<GrowthProps, 'content'>) {
  const { where, episodes, decisions } = course;
  const days = daysLearned(history);
  const streak = streakOf(days, today);
  const figures = [
    { count: decisions.open, what: `of ${decisions.all} decisions open` },
    { count: decisions.settled, what: 'settled' },
    ...(streak > 1 ? [{ count: streak, what: 'days in a row' }] : []),
    { count: days.length, what: `${days.length === 1 ? 'day' : 'days'} learned` },
  ];
  return (
    <section class="glance">
      <div class="numbers">
        <Ring percent={shareOf(episodes.done, episodes.all)}>
          <strong>{episodes.done}</strong> <span>of {episodes.all} episodes</span>
        </Ring>
        <ul>
          {figures.map(({ count, what }) => (
            <li key={what}>
              <strong>{count}</strong> <span>{what}</span>
            </li>
          ))}
        </ul>
      </div>
      <p>{where}</p>
      {days.length === 0 && <p>Your first day starts with Today.</p>}
      {days.length > 0 && streak === 0 && (
        <p>What you learned waits for you: Today goes on from where you are.</p>
      )}
      {streak > 1 && <p>Your days in a row go on through a break of up to {FORGIVEN} days.</p>}
      <p class="aside">
        A decision is settled when it was right so often that it comes back only after 16 days or
        more.
      </p>
    </section>
  );
}

const Units = ({ units }: { units: readonly UnitSoFar[] }) => (
  <section>
    <h2>The course</h2>
    <ul class="units">
      {units.map(({ number, title, done, all }) => (
        <li key={number} {...(done > 0 && done < all ? { class: 'begun' } : {})}>
          <span class="name">
            {number}. {title}
          </span>{' '}
          {done === all ? (
            <span class="whole">
              <Icon name="check" size={18} label="Done" />
            </span>
          ) : (
            <span class="much">
              {done} of {all}
            </span>
          )}
          <Meter percent={shareOf(done, all)} isWhole={done === all} />
        </li>
      ))}
    </ul>
  </section>
);

function FigureView({ title, about, bars, meaning }: Figure) {
  return (
    <div class="figure panel">
      <h3>{title}</h3>
      <p>{meaning}</p>
      {bars.some(({ answers }) => answers > 0) && (
        <dl>
          {bars.map(({ label, percent, answers }) => (
            <ShareRow key={label} label={label} share={percent}>
              {percent === undefined ? (
                `${counted(answers, 'answer')}, too few to say`
              ) : (
                <>
                  <strong>{percent}%</strong> of {counted(answers, 'answer')}
                </>
              )}
            </ShareRow>
          ))}
        </dl>
      )}
      <p class="aside">{about}</p>
    </div>
  );
}

/** The last sessions stand open; the ones before them are folded. */
const OPEN_SESSIONS = 5;

const Scores = ({ scores }: { scores: readonly SessionScore[] }) => (
  <dl>
    {scores.map(({ id, label, points, most }) => (
      <ShareRow key={id} label={label} share={shareOf(points, most)}>
        <strong>{points}</strong> of {most} points
      </ShareRow>
    ))}
  </dl>
);

function SessionsPart({ scores }: { scores: readonly SessionScore[] }) {
  const earlier = scores.slice(0, -OPEN_SESSIONS);
  return (
    <section>
      <h2>AI sessions</h2>
      {earlier.length > 0 && (
        <details>
          <summary>{counted(earlier.length, 'earlier session')}</summary>
          <Scores scores={earlier} />
        </details>
      )}
      <Scores scores={scores.slice(-OPEN_SESSIONS)} />
      <p class="aside">{COACHING}</p>
    </section>
  );
}

interface GrowthProps {
  content: Content;
  history: History;
  today: LocalDay;
}

/** How far the learner is, and whether it works: memory, judgment and confidence. */
export function GrowthView({ content, history, today }: GrowthProps) {
  const deck = useMemo(() => deckOf(content), [content]);
  if (content.episodes.length === 0) {
    return <p class="empty">There is no course here yet, so there is nothing to show.</p>;
  }
  const near = believable(history, today);
  const course = soFar(content, history, today);
  const scores = sessionScores(content.sessions, near);
  // Before that, a result could tell which questions the course leaves out.
  const isTested =
    isFinalTestOver(deck, history, today) &&
    finalTestLeft(deck, history).length < deck.finalTest.length;
  return (
    <>
      <Glance course={course} history={near} today={today} />
      <Units units={unitsSoFar(content, history, today)} />
      {isTested && (
        <TestsPart results={testResults(deck, history)}>
          <TestAnswers {...{ content, deck, history, today }} />
        </TestsPart>
      )}
      <section>
        <h2>Is it working?</h2>
        <div class="figures">
          {figuresOf(near, today, course.isFinished).map((figure) => (
            <FigureView key={figure.title} {...figure} />
          ))}
        </div>
      </section>
      {scores.length > 0 && <SessionsPart scores={scores} />}
      <Rows>
        <Row
          icon="save"
          title="Keep a copy"
          about="Your progress is only on this device"
          href="#/backup"
        />
      </Rows>
    </>
  );
}

export function Growth({ store, content }: { store: ProgressStore; content: Content }) {
  const { ready, history } = useProgress(store);
  const [today] = useToday();
  return (
    <div class="growth wide">
      <PageHead title="Progress" />
      {ready ? (
        <GrowthView content={content} history={history} today={today} />
      ) : (
        <p class="empty">Opening your progress…</p>
      )}
    </div>
  );
}
