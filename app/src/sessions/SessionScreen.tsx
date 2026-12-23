// One AI session: what it is, the way into the chat, the way back, and the result once it is in.
import type { Session } from '@tradeoff/content/schema';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { aboutMinutes } from '../day/day.ts';
import { RunBar } from '../look/Head.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { dayInWords } from '../progress/words.ts';
import { ReportProblem } from '../report/ReportProblem.tsx';
import { deckOf } from '../schedule/deck.ts';
import { localDay } from '../schedule/days.ts';
import { isFinalTestOver } from '../schedule/final-test.ts';
import {
  type ChatApp,
  type SessionDone,
  believable,
  emptyHistory,
  recordSession,
  sessionsOnce,
} from '../schedule/history.ts';
import { waitingSessions } from '../schedule/sessions.ts';
import { useMissing } from '../title.ts';
import type { CodeResult, Expected } from './code.ts';
import { type SessionCourse, decisionsOf } from './course.ts';
import { HandOff } from './HandOff.tsx';
import { CONFIDENTIAL, SESSION_KINDS, minutesOf } from './kinds.ts';
import { putOffToday, readMemo, useChat } from './memo.ts';
import { type Place, placeOf, putOffWords } from './place.ts';
import { promptVersion, sessionPrompt } from './prompt.ts';
import { ResultForm } from './ResultForm.tsx';
import { type Earlier, Scores, earlierOf } from './Scores.tsx';
import { doneBefore } from './words.ts';
import './sessions.css';

interface SessionScreenProps {
  number: number;
  course: SessionCourse;
  store: ProgressStore;
  /** How far the day is, for a session that is a part of it. */
  today?: Today;
}

interface Today {
  secondsDone: number;
  secondsLeft: number;
}

/** The day's bar, or for a session beside the day its own: it has no steps that the app could see. */
function Bar({ session, isDone, today }: { session: Session; isDone: boolean; today?: Today }) {
  const { secondsDone, secondsLeft } = today ?? {
    secondsDone: isDone ? 1 : 0,
    secondsLeft: isDone ? 0 : minutesOf(session) * 60,
  };
  return (
    <RunBar
      so={{
        label: today ? 'Today so far' : 'This session so far',
        done: secondsDone,
        all: secondsDone + secondsLeft,
        left: secondsLeft === 0 ? 'Done' : `${aboutMinutes(secondsLeft)} left`,
      }}
    />
  );
}

/** Back into the day, which leads on to Today when nothing is left. A mock review is not part of it. */
const backFrom = ({ kind }: Session) => (kind === 'mock-review' ? '#/today' : '#/day');

const Elsewhere = ({ says }: { says: string }) => (
  <>
    <RunBar />
    <h1>AI session</h1>
    <p>{says}</p>
    <p>
      <a class="button" href="#/sessions">
        All AI sessions
      </a>
    </p>
  </>
);

function Unknown() {
  useMissing('No such AI session');
  return <Elsewhere says="There is no such session." />;
}

/** Another session is another screen: nothing of the last one stays. */
export function SessionScreen({ number, course, store, today: ofDay }: SessionScreenProps) {
  const { ready, history: saved } = useProgress(store);
  const deck = useMemo(() => deckOf(course), [course]);
  const session = course.sessions.find((one) => one.number === number);
  if (!session) return <Unknown />;
  const isClosing = deck.episodes.some(({ id, closing }) => closing && id === session.after);
  if (!ready) {
    return (
      <>
        <RunBar />
        <h1>{isClosing ? 'AI session' : session.title}</h1>
        <p class="empty">One moment…</p>
      </>
    );
  }
  // As the plan sees it: a session dated far ahead is still to do, or the day would lead here for ever.
  const today = localDay(new Date());
  const history = believable(saved, today);
  const done = sessionsOnce(history.sessions).filter((one) => one.session === number);
  const isWaiting = waitingSessions(deck, history).some((one) => one.number === number);
  if (done.length === 0 && !isWaiting) {
    // Before the final test, not even a title tells what the closing unit is about.
    if (isClosing && !isFinalTestOver(deck, saved, today)) return <Unknown />;
    const after = course.episodes.find(({ id }) => id === session.after);
    return <Elsewhere says={`This session comes after the episode “${after?.title ?? ''}”.`} />;
  }
  const place = placeOf(number, deck, history, today, readMemo().putOff);
  return <OneSession key={number} {...{ session, course, store, done, place }} today={ofDay} />;
}

interface OneSessionProps {
  session: Session;
  course: SessionCourse;
  store: ProgressStore;
  /** Each time it was done, in order. */
  done: readonly SessionDone[];
  place: Place;
  today: Today | undefined;
}

function OneSession({ session, course, store, done, place, today }: OneSessionProps) {
  const last = done.at(-1);
  // The session of the month starts afresh: how it went the last time is shown only afterwards.
  const [isAgain, setAgain] = useState(place.isMonthly);
  const [chat, setChat] = useChat();
  const decisions = decisionsOf(session, course);
  const { name, what, needs, task } = SESSION_KINDS[session.kind];

  const heading = useRef<HTMLHeadingElement>(null);
  const isSwitched = useRef(false);
  useEffect(() => {
    if (!isSwitched.current) return;
    isSwitched.current = false;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: 'nearest' });
  });

  const expected: Expected = {
    kind: 'session',
    number: session.number,
    lines: session.guide.length,
    decisions: session.decisions,
  };
  const save = (used: ChatApp, { scores, weak }: CodeResult, source: 'code' | 'self') => {
    const scoring = {
      scores,
      chat: used,
      prompt: promptVersion(session.version),
      source,
    };
    const entry = recordSession(emptyHistory(), session.number, weak, new Date(), scoring);
    const { sessions } = believable(store.state.history, localDay(new Date()));
    const known = sessionsOnce(sessions).length;
    const all = [...sessions, ...entry.sessions];
    if (sessionsOnce(all).length === known) return false;
    void store.record(entry);
    isSwitched.current = true;
    setAgain(false);
    return true;
  };

  const report = (
    <ReportProblem about={{ kind: 'AI session', id: session.number, title: session.title }} />
  );
  const about = `${name} · about ${minutesOf(session)} minutes`;
  const bar = (isDone: boolean) => (
    <Bar session={session} isDone={isDone} {...(today ? { today } : {})} />
  );
  if (last && !isAgain) {
    return (
      <div class="session">
        {bar(true)}
        <p class="about">{about}</p>
        <h1 ref={heading} tabIndex={-1}>
          {session.title}: done
        </h1>
        <Result session={session} course={course} last={last} earlier={earlierOf(done)} />
        <p class="actions">
          <a class="button main" href={backFrom(session)}>
            {session.kind === 'mock-review' ? 'Back to today' : 'Go on with today'}
          </a>
          <button
            type="button"
            class="button"
            onClick={() => {
              isSwitched.current = true;
              setAgain(true);
            }}
          >
            Do it again
          </button>
        </p>
        {report}
      </div>
    );
  }
  return (
    <div class="session">
      {bar(false)}
      <p class="about">{about}</p>
      <h1 ref={heading} tabIndex={-1}>
        {session.title}
      </h1>
      <p>{what}</p>
      {last && place.isMonthly && <p>{doneBefore(last)}</p>}
      {task !== undefined && (
        <section class="ground">
          <h2>{task}</h2>
          <p class="task">{session.case}</p>
        </section>
      )}
      <p>
        <strong>You need:</strong> {needs}
      </p>
      {session.kind === 'field-mission' && (
        <p class="confidential">
          <strong>Keep work private.</strong> {CONFIDENTIAL}
        </p>
      )}
      <section class="panel">
        <h2>1. Into the chat</h2>
        <HandOff
          prompt={sessionPrompt(session, course.decisions)}
          start="Start session"
          chat={chat}
          onChat={setChat}
          givesAway="The prompt gives the answers away: it tells the chat what to look for."
        />
        <p>Write “grade me” in the chat when you are done. It ends with a result code.</p>
      </section>
      <section class="panel">
        <h2>2. Back here</h2>
        {chat === undefined ? (
          <p>First choose your chat app above: it is kept with your scores.</p>
        ) : (
          <ResultForm
            expected={expected}
            guide={session.guide}
            decisions={decisions}
            onResult={(result, source) => save(chat, result, source)}
          />
        )}
      </section>
      {last && !place.isMonthly ? (
        <p>
          <a class="button" href="#/today">
            Back to today
          </a>
        </p>
      ) : (
        <section>
          <h2>No time now?</h2>
          <p>{putOffWords(session, place)}</p>
          <p class="actions">
            <button
              type="button"
              class="button"
              onClick={() => {
                putOffToday(session.number, localDay(new Date()));
                location.hash = place.isMonthly ? '#/today' : backFrom(session);
              }}
            >
              Not now
            </button>
            <a class="button" href="#/sessions">
              All AI sessions
            </a>
          </p>
        </section>
      )}
      {report}
    </div>
  );
}

function Result({
  session,
  course,
  last,
  earlier,
}: {
  session: Session;
  course: SessionCourse;
  last: SessionDone;
  earlier: Earlier | undefined;
}) {
  const weak = course.decisions.filter(({ number }) => last.weak.includes(number));
  // The scores compare only under the same prompt; the design is the same while the content's part is.
  const isSameGuide = 'prompt' in last && last.prompt === promptVersion(session.version);
  const isSameDesign =
    'prompt' in last ? last.prompt.startsWith(`${session.version}.`) : session.version === 1;
  const designs = session.pitches.length > 0 ? 'designs' : 'design';
  return (
    <>
      <p>Saved on {dayInWords(last.day)}.</p>
      {'scores' in last && (
        <Scores
          scores={last.scores}
          guide={session.guide}
          isSameGuide={isSameGuide}
          isOwnReport={last.source === 'self'}
          earlier={earlier}
        />
      )}
      <section>
        <h2>Weak decisions</h2>
        {weak.length === 0 ? (
          <p>None.</p>
        ) : (
          <>
            <p>They come first in your reviews on the day after:</p>
            <ul>
              {weak.map(({ number, question }) => (
                <li key={number}>{question}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      {session.hiddenFlaws.length > 0 && (
        <section>
          <h2>What was wrong with the {designs}</h2>
          {isSameDesign ? (
            <ul>
              {session.hiddenFlaws.map((flaw) => (
                <li key={flaw}>{flaw}</li>
              ))}
            </ul>
          ) : (
            <p>
              This session has changed since you did it. Do it again to see what is wrong with the{' '}
              {designs} now.
            </p>
          )}
        </section>
      )}
    </>
  );
}
