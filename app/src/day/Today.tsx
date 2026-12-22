// Today: what the day holds, how far the learner is, and the one button that runs it.
import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { FinalTestOffer, FirstTestOffer } from '../measuring/Offers.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import { type Day, type DayPart, aboutMinutes, totals } from './day.ts';
import { useDayNow, useToday } from './useDay.ts';
import './day.css';

export interface DayProps {
  content: Content;
  store: ProgressStore;
}

/** In place of a day that can't be planned yet; what is wrong stands in the message over it. */
export function NotReady({ store }: { store: ProgressStore }) {
  const { problem } = useProgress(store);
  return (
    <>
      <h1>Today</h1>
      <p class="empty">
        {problem ? 'Your day appears here once your progress can be read.' : 'One moment…'}
      </p>
    </>
  );
}

export function Today({ content, store }: DayProps) {
  const { ready, history } = useProgress(store);
  const today = useToday();
  const dayNow = useDayNow(content, store);
  // Worked out again when the log or the date changes.
  const day = useMemo(() => (ready ? dayNow() : undefined), [ready, history, today, dayNow]);
  if (!day) return <NotReady store={store} />;
  return (
    <div class="day">
      <h1>Today</h1>
      <FirstTestOffer content={content} store={store} today={today} />
      <FinalTestOffer content={content} store={store} today={today} isNext={!day.next} />
      {day.next && <Ahead day={day} />}
      {/* With the final test to do, it is not true that nothing is. */}
      {!day.next && !(day.waitsForTest && day.parts.length === 0) && <Over day={day} />}
      {content.sessions.length > 0 && (
        <p>
          <a class="button" href="#/sessions">
            All AI sessions
          </a>
        </p>
      )}
    </div>
  );
}

function Ahead({ day }: { day: Day }) {
  const { done, left, secondsLeft } = totals(day);
  return (
    <>
      <p>
        {done === 0
          ? `Today takes ${aboutMinutes(secondsLeft)}.`
          : `${done} of ${done + left} done, ${aboutMinutes(secondsLeft)} left.`}
      </p>
      <Parts parts={day.parts} />
      <button
        type="button"
        class="button main"
        onClick={() => {
          location.hash = '#/day';
        }}
      >
        {done === 0 ? 'Start' : 'Go on'}
      </button>
    </>
  );
}

function Parts({ parts }: { parts: readonly DayPart[] }) {
  return (
    <ul class="parts">
      {parts.map(({ id, title, done, left, secondsLeft }) => (
        <li key={title} {...(left === 0 ? { class: 'done' } : {})}>
          <span>{title}</span>
          <span class="much">{howMuch(id, done, left, secondsLeft)}</span>
        </li>
      ))}
    </ul>
  );
}

function howMuch(id: DayPart['id'], done: number, left: number, seconds: number): string {
  const isOne = id === 'episode' || id === 'session' || id === 'messy';
  if (left === 0) return isOne ? 'Done' : `${done} done`;
  if (isOne) return aboutMinutes(seconds);
  const cards = done === 0 ? counted(left, 'card') : `${done} of ${done + left} done`;
  return `${cards}, ${aboutMinutes(seconds)}`;
}

const doneIn = ({ id, title, done }: DayPart): string => {
  if (id === 'reviews') return counted(done, 'review');
  if (id === 'new') return `${counted(done, 'card')} on new decisions`;
  return id === 'messy' ? 'a messy case' : title;
};

/** Nothing is left: calm, and no word about other days. */
function Over({ day }: { day: Day }) {
  const { done } = totals(day);
  return (
    <section>
      <h2>{done === 0 ? 'Nothing is due today' : 'That’s it for today'}</h2>
      {done > 0 && (
        <>
          <p>You did:</p>
          <ul>
            {day.parts.map((part) => (
              <li key={part.title}>{doneIn(part)}</li>
            ))}
          </ul>
        </>
      )}
      <p>
        {day.isCourseDone
          ? 'You have done every episode. Reviews come back when it is their time.'
          : 'What comes next is here when you are.'}
      </p>
    </section>
  );
}
