import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { useToday } from '../day/useDay.ts';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { testResults } from '../schedule/figures.ts';
import { finalTestLeft, isFinalTestOver } from '../schedule/final-test.ts';
import { type History, believable } from '../schedule/history.ts';
import { COACHING } from '../sessions/words.ts';
import { type SoFar, soFar } from './course.ts';
import { FORGIVEN, daysLearned, streakOf } from './days.ts';
import { type Figure, figuresOf } from './figures.ts';
import { Row, shareOf } from './Row.tsx';
import { type SessionScore, sessionScores } from './scores.ts';
import { TestAnswers } from './TestAnswers.tsx';
import { TestsPart } from './TestsPart.tsx';
import './growth.css';

function CoursePart({ where, episodes, decisions }: SoFar) {
  return (
    <section>
      <h2>The course</h2>
      <p>{where}</p>
      <dl>
        <Row label="Episodes done" share={shareOf(episodes.done, episodes.all)}>
          <strong>{episodes.done}</strong> of {episodes.all}
        </Row>
        <Row label="Decisions open" share={shareOf(decisions.open, decisions.all)}>
          <strong>{decisions.open}</strong> of {decisions.all}
        </Row>
        <Row
          label="Decisions settled: right so often that they come back only after 16 days or more"
          share={shareOf(decisions.settled, decisions.all)}
        >
          <strong>{decisions.settled}</strong> of {decisions.all}
        </Row>
      </dl>
    </section>
  );
}

function DaysPart({ history, today }: Pick<GrowthProps, 'history' | 'today'>) {
  const days = daysLearned(history);
  const streak = streakOf(days, today);
  return (
    <section>
      <h2>Days learned</h2>
      {days.length === 0 ? (
        <p>Your first day starts with Today.</p>
      ) : (
        <p>
          <strong class="big">{days.length}</strong> {days.length === 1 ? 'day' : 'days'} so far.{' '}
          {streak === 0 && 'What you learned waits for you: Today goes on from where you are.'}
          {streak > 1 &&
            `Your streak is ${counted(streak, 'day')} of learning. It goes on through a break of up to ${FORGIVEN} days.`}
        </p>
      )}
    </section>
  );
}

function FigureView({ title, about, bars, meaning }: Figure) {
  return (
    <div class="figure">
      <h3>{title}</h3>
      <p>{meaning}</p>
      {bars.some(({ answers }) => answers > 0) && (
        <dl>
          {bars.map(({ label, percent, answers }) => (
            <Row key={label} label={label} share={percent}>
              {percent === undefined ? (
                `${counted(answers, 'answer')}, too few to say`
              ) : (
                <>
                  <strong>{percent}%</strong> of {counted(answers, 'answer')}
                </>
              )}
            </Row>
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
      <Row key={id} label={label} share={shareOf(points, most)}>
        <strong>{points}</strong> of {most} points
      </Row>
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
      <CoursePart {...course} />
      <DaysPart history={near} today={today} />
      {isTested && (
        <TestsPart results={testResults(deck, history)}>
          <TestAnswers {...{ content, deck, history, today }} />
        </TestsPart>
      )}
      <section>
        <h2>Is it working?</h2>
        {figuresOf(near, today, course.isFinished).map((figure) => (
          <FigureView key={figure.title} {...figure} />
        ))}
      </section>
      {scores.length > 0 && <SessionsPart scores={scores} />}
    </>
  );
}

export function Growth({ store, content }: { store: ProgressStore; content: Content }) {
  const { ready, history } = useProgress(store);
  const [today] = useToday();
  return (
    <div class="growth">
      <h1>Progress</h1>
      {ready ? (
        <GrowthView content={content} history={history} today={today} />
      ) : (
        <p class="empty">Opening your progress…</p>
      )}
    </div>
  );
}
