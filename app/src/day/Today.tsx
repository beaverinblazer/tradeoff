// Today: one blue card with what comes next, then the day's parts, the days learned and what is offered.
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { placeIn } from '../growth/course.ts';
import { daysLearned } from '../growth/days.ts';
import { Hero } from '../look/Hero.tsx';
import { PageHead } from '../look/Head.tsx';
import type { IconName } from '../look/Icon.tsx';
import { Meter, shareOf } from '../look/Meter.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import { FinalTestOffer, FirstTestOffer } from '../measuring/Offers.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { counted } from '../progress/words.ts';
import { localDay } from '../schedule/days.ts';
import { type History, believable } from '../schedule/history.ts';
import { changeMemo, readMemo } from '../sessions/memo.ts';
import { MockOffer, MonthlyOffer } from '../sessions/Offers.tsx';
import {
  type Day,
  type DayPart,
  type Step,
  aboutMinutes,
  minutesIn,
  newSince,
  titleOf,
  totals,
} from './day.ts';
import { Finished } from './Finished.tsx';
import { NotReady } from './NotReady.tsx';
import { useDayNow, useToday } from './useDay.ts';
import { Week } from './Week.tsx';
import './day.css';

export interface DayProps {
  content: Content;
  store: ProgressStore;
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
  /** Past midnight another day would begin: that is shown first, for the learner to start. */
  const onTop = (go: () => void) => {
    if (localDay(new Date()) === day.day) go();
    else look();
  };
  const near = believable(history, day.day);
  const days = daysLearned(near);
  const isAhead = day.next !== undefined && !day.isOnTop;
  const isTestNext = day.waitsForTest && !day.next;
  const parts = isAhead ? day.parts : day.parts.filter((part) => part.done > 0);
  const test = { content, store, today };
  return (
    <div class="day wide">
      <PageHead title="Today">
        <span class="brand">Tradeoff</span>
      </PageHead>
      {isTestNext ? (
        <FinalTestOffer {...test} isNext />
      ) : (
        <Main {...{ content, history, day, near, isAhead, onTop }} />
      )}
      <div class="under">
        {parts.length > 0 && (
          <section>
            <h2>{isAhead ? 'Your day' : isTestNext ? 'That’s it for today' : 'You did'}</h2>
            <Parts parts={parts} />
            {/* The blue card is the test's then, so it has no place there. */}
            {isTestNext && <CutShort day={day} />}
          </section>
        )}
        <div class="side">
          {days.length > 0 && (
            <>
              <Week days={days} today={day.day} />
              <CourseSoFar {...day.episodes} />
            </>
          )}
          <FirstTestOffer {...test} />
          {!isTestNext && <FinalTestOffer {...test} />}
          {day.mockReview && <MockOffer key={day.day} {...day.mockReview} />}
          {day.monthly && <MonthlyOffer key={day.day} {...day.monthly} />}
        </div>
        <Ways isNew={!day.isCourseBegun} hasSessions={content.sessions.length > 0} />
      </div>
    </div>
  );
}

interface MainProps {
  content: Content;
  history: History;
  /** The log without what a wrong clock dated far ahead. */
  near: History;
  day: Day;
  /** Something of the day itself is left. */
  isAhead: boolean;
  /** Goes on, if it is still the day on the screen. */
  onTop: (go: () => void) => void;
}

/** The blue card: the end of the course, a welcome, what comes next, or that the day is done. */
function Main({ content, history, near, day, isAhead, onTop }: MainProps) {
  const added = newSince(day, readMemo().finished);
  const over = unitOf(content, history, day);
  const news = added > 0 && (
    <p>
      Since you finished the course, {counted(added, 'new episode')} {added === 1 ? 'has' : 'have'}{' '}
      come.
    </p>
  );
  if (day.isJustFinished) {
    return (
      <Finished
        content={content}
        history={near}
        sessionsLeft={day.sessionsLeft}
        ahead={isAhead && <Ahead day={day} />}
        over={!isAhead && <Over day={day} onTop={onTop} />}
      />
    );
  }
  if (!isAhead || !day.next) {
    return (
      <Hero {...over} title={isDone(day) ? 'That’s it for today' : 'Nothing is due today'}>
        {news}
        <Over day={day} onTop={onTop} />
      </Hero>
    );
  }
  if (!day.isCourseBegun && day.next.part === 'episode') {
    return (
      <Hero {...over} title="Welcome to Tradeoff" kind="welcome">
        <p>
          Learn to judge system designs: when to choose one over another, and what that choice
          costs.
        </p>
        <p>First comes “{day.next.episode.title}”.</p>
        <Ahead day={day} />
      </Hero>
    );
  }
  return (
    <Hero {...over} title={nextTitle(day.next)}>
      {news}
      {day.isForReviews && (
        <p>Many reviews have come due, so today is for them. The story goes on after that.</p>
      )}
      <Ahead day={day} />
    </Hero>
  );
}

const isDone = (day: Day) => totals(day).done > 0;

const NAMES = { reviews: 'Reviews', messy: 'Messy case', new: 'New decisions' } as const;

function nextTitle(next: Step): string {
  if (next.part === 'episode') return next.episode.title;
  return next.part === 'session' ? titleOf(next) : NAMES[next.part];
}

/** The unit of the day's episode; without one, of the next. */
function unitOf(content: Content, history: History, day: Day): { over?: string } {
  const today = day.parts.findLast(({ unit }) => unit !== undefined)?.unit;
  const place = placeIn(content, history, day.day);
  const unit =
    content.course.units.find(({ number }) => number === today) ??
    (place.is === 'unit' ? place.unit : undefined);
  return unit ? { over: `Unit ${unit.number}: ${unit.title}` } : {};
}

const goOn = () => {
  location.hash = '#/day';
};

/** How far the day is, and the button that runs it. */
function Ahead({ day }: { day: Day }) {
  const { done, left, secondsDone, secondsLeft } = totals(day);
  return (
    <>
      <div class="far">
        <Meter percent={shareOf(secondsDone, secondsDone + secondsLeft)} />
        <p>
          {done === 0
            ? `Today takes ${aboutMinutes(secondsLeft)}.`
            : `${left === 0 ? 'Nearly done' : `${done} of ${done + left} done`}, ${aboutMinutes(secondsLeft)} left.`}
        </p>
      </div>
      <button type="button" class="button main" onClick={goOn}>
        {done === 0 ? 'Start' : 'Go on'}
      </button>
    </>
  );
}

const ICONS: Readonly<Record<DayPart['id'], IconName>> = {
  reviews: 'review',
  messy: 'decisions',
  session: 'chat',
  episode: 'book',
  new: 'plus',
};

const Parts = ({ parts }: { parts: readonly DayPart[] }) => (
  <div class="parts">
    <Rows>
      {parts.map((part) => {
        const isOver = part.left + part.again === 0;
        const about = part.about ?? howMany(part);
        return (
          <Row
            key={part.title}
            icon={ICONS[part.id]}
            title={part.name}
            {...(about === undefined ? {} : { about })}
            end={isOver ? 'Done' : `${minutesIn(part.secondsLeft)} min`}
            isDone={isOver}
          />
        );
      })}
    </Rows>
  </div>
);

function howMany({ id, done, left, again }: DayPart): string | undefined {
  const isStarted = done > 0 && left + again > 0;
  const cards = isStarted ? `${done} of ${done + left} done` : counted(done + left, 'card');
  const said = [
    ...(done + left > 0 && id !== 'messy' ? [cards] : []),
    ...(again > 0 ? [`${again} once more`] : []),
  ];
  return said.length > 0 ? said.join(', ') : undefined;
}

/** On a laptop, beside the day; a phone has it on the progress screen. */
const CourseSoFar = ({ done, all }: Day['episodes']) => (
  <section class="course-so-far">
    <div class="line">
      <h2>The course</h2>
      <p class="aside">
        {done} of {all} episodes
      </p>
    </div>
    <Meter percent={shareOf(done, all)} />
  </section>
);

/** The ways to what is not of this day. */
function Ways({ isNew, hasSessions }: { isNew: boolean; hasSessions: boolean }) {
  if (!isNew && !hasSessions) return null;
  return (
    <Rows>
      {isNew && (
        <>
          <Row
            icon="help"
            title="How Tradeoff works"
            about="Episodes, reviews and tests"
            href="#/how"
          />
          <Row
            icon="save"
            title="Import your progress"
            about="Coming from another device?"
            href="#/backup"
          />
        </>
      )}
      {hasSessions && (
        <Row icon="chat" title="All AI sessions" about="Waiting, and done" href="#/sessions" />
      )}
    </Rows>
  );
}

const CutShort = ({ day }: { day: Day }) =>
  day.isCutShort ? <p>The day is full, so the other reviews come another day.</p> : null;

interface OverProps {
  day: Day;
  onTop: MainProps['onTop'];
}

/** Nothing is left: calm, and no word about days before or missed. */
const Over = ({ day, onTop }: OverProps): ComponentChildren => (
  <>
    <CutShort day={day} />
    {!day.isJustFinished && (
      <p>
        {day.isCourseDone
          ? 'You have done every episode. Reviews come back when it is their time, and once a month there is an AI session if you like.'
          : 'What comes next is here when you are.'}
      </p>
    )}
    <OnTop day={day} onTop={onTop} />
  </>
);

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
