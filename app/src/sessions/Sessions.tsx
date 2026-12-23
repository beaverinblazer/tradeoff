// Every AI session the learner has come to: those that wait, put off or not, and those done.
import { useMemo } from 'preact/hooks';
import { PageHead } from '../look/Head.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { dayInWords } from '../progress/words.ts';
import { deckOf } from '../schedule/deck.ts';
import { localDay } from '../schedule/days.ts';
import { episodesDone } from '../schedule/boxes.ts';
import { believable, sessionsOnce } from '../schedule/history.ts';
import { courseEnd, waitingSessions } from '../schedule/sessions.ts';
import type { SessionCourse } from './course.ts';
import { SESSION_KINDS, minutesOf } from './kinds.ts';
import './sessions.css';

interface SessionsProps {
  course: SessionCourse;
  store: ProgressStore;
}

export function Sessions({ course, store }: SessionsProps) {
  const { ready, history: saved } = useProgress(store);
  const history = believable(saved, localDay(new Date()));
  const deck = useMemo(() => deckOf(course), [course]);
  const lastDone = new Map(
    sessionsOnce(history.sessions).map(({ session, day }) => [session, day]),
  );
  const waiting = new Set(waitingSessions(deck, history).map(({ number }) => number));
  const isAfterCourse = courseEnd(deck, episodesDone(history)) !== undefined;
  const rows = deck.sessions.flatMap(({ number }) => {
    const session = course.sessions.find((one) => one.number === number);
    return session ? [session] : [];
  });
  const list = (sessions: typeof rows) => (
    <Rows>
      {sessions.map((session) => {
        const day = lastDone.get(session.number);
        return (
          <Row
            key={session.number}
            icon="chat"
            title={session.title}
            about={`${SESSION_KINDS[session.kind].name}, ${
              day === undefined
                ? `about ${minutesOf(session)} minutes`
                : `done on ${dayInWords(day)}`
            }`}
            href={`#/session/${session.number}`}
            isDone={day !== undefined}
          />
        );
      })}
    </Rows>
  );
  const toDo = rows.filter(({ number }) => waiting.has(number));
  const done = rows.filter(({ number }) => lastDone.has(number));
  return (
    <div class="session">
      <PageHead title="AI sessions" back={{ href: '#/today', name: 'Today' }} />
      <p>They run in your own chat app, and the result comes back here.</p>
      {!ready ? (
        <p class="empty">One moment…</p>
      ) : (
        <>
          <section>
            <h2>Waiting for you</h2>
            {toDo.length > 0 ? (
              list(toDo)
            ) : (
              <p>
                None now.{' '}
                {isAfterCourse
                  ? 'Once a month, Today offers one to do again.'
                  : 'The next comes with the story.'}
              </p>
            )}
          </section>
          {done.length > 0 && (
            <section>
              <h2>Done</h2>
              {list(done)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
