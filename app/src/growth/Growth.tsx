import type { ComponentChildren } from 'preact';
import type { CourseContent } from '../course.ts';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import { type LocalDay, localDay } from '../schedule/days.ts';
import { type History, believable } from '../schedule/history.ts';
import { soFar } from './course.ts';
import { FORGIVEN, daysLearned, streakOf } from './days.ts';
import { type Figure, figuresOf } from './figures.ts';
import './growth.css';

/** A share as a bar. The number stands beside it in words, so a reader is not told it twice. */
const Track = ({ percent }: { percent: number }) => (
  <span class="track" aria-hidden="true">
    <span style={{ width: `${percent}%` }} />
  </span>
);

function Row({
  label,
  share,
  children,
}: {
  label: string;
  share?: number | undefined;
  children: ComponentChildren;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span>{children}</span>
        {share !== undefined && <Track percent={share} />}
      </dd>
    </div>
  );
}

const shareOf = (part: number, all: number) => (all === 0 ? 0 : (100 * part) / all);

function CoursePart({ content, history, today }: GrowthProps) {
  const { where, episodes, decisions } = soFar(content, history, today);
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
          label="Decisions settled: 16 days or more between reviews"
          share={shareOf(decisions.settled, decisions.all)}
        >
          <strong>{decisions.settled}</strong> of {decisions.all}
        </Row>
      </dl>
    </section>
  );
}

function DaysPart({ history, today }: Omit<GrowthProps, 'content'>) {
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

interface GrowthProps {
  content: CourseContent;
  history: History;
  today: LocalDay;
}

/** How far the learner is, and whether it works: memory, judgment and confidence. */
export function GrowthView({ content, history, today }: GrowthProps) {
  if (content.episodes.length === 0) {
    return <p class="empty">There is no course here yet, so there is nothing to show.</p>;
  }
  const near = believable(history, today);
  return (
    <>
      <CoursePart content={content} history={history} today={today} />
      <DaysPart history={near} today={today} />
      <section>
        <h2>Is it working?</h2>
        {figuresOf(near, today).map((figure) => (
          <FigureView key={figure.title} {...figure} />
        ))}
      </section>
    </>
  );
}

export function Growth({ store, content }: { store: ProgressStore; content: CourseContent }) {
  const { ready, history } = useProgress(store);
  return (
    <div class="growth">
      <h1>Progress</h1>
      {ready ? (
        <GrowthView content={content} history={history} today={localDay(new Date())} />
      ) : (
        <p class="empty">Opening your progress…</p>
      )}
    </div>
  );
}
