// Today: what the day holds, how far the learner is, and the one button that runs it.
import { useLayoutEffect, useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { FinalTestOffer, FirstTestOffer } from '../measuring/Offers.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import { localDay } from '../schedule/days.ts';
import { believable } from '../schedule/history.ts';
import { changeMemo, readMemo } from '../sessions/memo.ts';
import { MockOffer, MonthlyOffer } from '../sessions/Offers.tsx';
import { type Day, type DayPart, aboutMinutes, newSince, titleOf, totals } from './day.ts';
import { Finished } from './Finished.tsx';
import { useDayNow, useToday } from './useDay.ts';
import { Welcome } from './Welcome.tsx';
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
  const [today, look] = useToday();
  const dayNow = useDayNow(content, store);
  // Worked out again when the log or the date changes.
  const day = useMemo(() => (ready ? dayNow() : undefined), [ready, history, today, dayNow]);
  const finished = day?.isCourseDone ? day.episodes.all : undefined;
  useLayoutEffect(() => {
    if (finished !== undefined) changeMemo({ finished });
  }, [finished]);
  if (!day) return <NotReady store={store} />;
  const added = newSince(day, readMemo().finished);
  /** Past midnight another day would begin: that is shown first, for the learner to start. */
  const onTop = (go: () => void) => {
    if (localDay(new Date()) === day.day) go();
    else look();
  };
  return (
    <div class="day">
      <h1>Today</h1>
      {!day.isCourseBegun && <Welcome episodes={content.episodes.length} />}
      {day.isJustFinished && (
        <Finished
          content={content}
          history={believable(history, day.day)}
          sessionsLeft={day.sessionsLeft}
          hasMore={day.next !== undefined && !day.isOnTop}
        />
      )}
      {added > 0 && (
        <p>
          Since you finished the course, {counted(added, 'new episode')}{' '}
          {added === 1 ? 'has' : 'have'} come.
        </p>
      )}
      <FirstTestOffer content={content} store={store} today={today} />
      <FinalTestOffer content={content} store={store} today={today} isNext={!day.next} />
      {day.next && !day.isOnTop ? (
        <Ahead day={day} />
      ) : (
        // With only the final test to do, it is not true that nothing is.
        !(day.waitsForTest && day.parts.length === 0) && <Over day={day} onTop={onTop} />
      )}
      {day.mockReview && <MockOffer key={day.day} {...day.mockReview} />}
      {day.monthly && <MonthlyOffer key={day.day} {...day.monthly} />}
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

const goOn = () => {
  location.hash = '#/day';
};

function Ahead({ day }: { day: Day }) {
  const { done, left, secondsLeft } = totals(day);
  return (
    <>
      <p>
        {done === 0
          ? `Today takes ${aboutMinutes(secondsLeft)}.`
          : `${left === 0 ? 'Nearly done' : `${done} of ${done + left} done`}, ${aboutMinutes(secondsLeft)} left.`}
      </p>
      {day.isForReviews && (
        <p>Many reviews have come due, so today is for them. The story goes on after that.</p>
      )}
      <Parts parts={day.parts} />
      <button type="button" class="button main" onClick={goOn}>
        {done === 0 ? 'Start' : 'Go on'}
      </button>
    </>
  );
}

function Parts({ parts }: { parts: readonly DayPart[] }) {
  return (
    <ul class="parts">
      {parts.map((part) => (
        <li key={part.title} {...(part.left + part.again === 0 ? { class: 'done' } : {})}>
          <span>{part.title}</span>
          <span class="much">{howMuch(part)}</span>
        </li>
      ))}
    </ul>
  );
}

function howMuch({ id, done, left, again, secondsLeft }: DayPart): string {
  const isOne = id === 'episode' || id === 'session' || id === 'messy';
  if (left + again === 0) return isOne ? 'Done' : `${done} done`;
  const time = aboutMinutes(secondsLeft);
  if (isOne) return time;
  const cards = done === 0 ? counted(left, 'card') : `${done} of ${done + left} done`;
  return [
    ...(done + left > 0 ? [cards] : []),
    ...(again > 0 ? [`${again} once more`] : []),
    time,
  ].join(', ');
}

const doneIn = ({ id, title, done }: DayPart): string => {
  if (id === 'reviews') return counted(done, 'review');
  if (id === 'new') return `${counted(done, 'card')} on new decisions`;
  return id === 'messy' ? 'a messy case' : title;
};

interface OverProps {
  day: Day;
  /** Goes on, if it is still the day on the screen. */
  onTop: (go: () => void) => void;
}

/** Nothing is left: calm, and no word about days before or missed. */
function Over({ day, onTop }: OverProps) {
  const { done } = totals(day);
  return (
    <section>
      <h2>{done === 0 ? 'Nothing is due today' : 'That’s it for today'}</h2>
      {done > 0 && (
        <>
          <p>You did:</p>
          <ul>
            {day.parts
              .filter((part) => part.done > 0)
              .map((part) => (
                <li key={part.title}>{doneIn(part)}</li>
              ))}
          </ul>
        </>
      )}
      {day.isCutShort && <p>The day is full, so the other reviews come another day.</p>}
      {!day.isJustFinished && (
        <p>
          {day.isCourseDone
            ? 'You have done every episode. Reviews come back when it is their time, and once a month there is an AI session if you like.'
            : 'What comes next is here when you are.'}
        </p>
      )}
      <OnTop day={day} onTop={onTop} />
    </section>
  );
}

/** For a learner with time left: an offer of what comes next, or what they went on with. */
function OnTop({ day: { day, parts, next, more }, onTop }: OverProps) {
  if (next) {
    return (
      <>
        <p>
          You can go on {next.part === 'episode' ? `with ${titleOf(next)}` : 'where you left off'},{' '}
          {aboutMinutes(totals({ parts }).secondsLeft)}.
        </p>
        <button
          type="button"
          class="button"
          onClick={() => {
            onTop(goOn);
          }}
        >
          Go on
        </button>
      </>
    );
  }
  if (!more) return null;
  return (
    <>
      <p>
        If you want to go on now, next is {titleOf(more)}, {aboutMinutes(more.seconds)}.
      </p>
      {more.part === 'session' ? (
        <a class="button" href={`#/session/${more.session.number}`}>
          To the AI session
        </a>
      ) : (
        <button
          type="button"
          class="button"
          onClick={() => {
            onTop(() => {
              changeMemo({ asked: { day, episode: more.episode.id } });
              goOn();
            });
          }}
        >
          One more episode
        </button>
      )}
    </>
  );
}
