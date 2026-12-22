// The day itself, one thing after the other. What is on the screen changes only with Next: an
// answer is in the log at once, but the learner still reads what it was worth.
import { useState } from 'preact/hooks';
import { Card } from '../cards/Card.tsx';
import { found } from '../cards/library.ts';
import type { Content } from '../content/content.ts';
import { Episode } from '../episode/Episode.tsx';
import { episodeName } from '../episode/parts.ts';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { emptyHistory, recordAnswer, recordEpisode } from '../schedule/history.ts';
import { type Day, type Step, aboutMinutes, totals } from './day.ts';
import { type Sessions, noSessions } from './sessions.ts';
import { type DayProps, NotReady, Today } from './Today.tsx';
import { useDayNow } from './useDay.ts';
import './day.css';

/** Planned only once the log is here: before that, everything would look new. */
export function DayRun({ sessions = noSessions, ...props }: DayProps) {
  const { ready } = useProgress(props.store);
  return ready ? <Run {...props} sessions={sessions} /> : <NotReady store={props.store} />;
}

/** In place of this screen, so that Back does not lead into a day that is over. */
const toToday = () => {
  location.replace('#/today');
};

function Run({ content, store, sessions }: Required<DayProps>) {
  const dayNow = useDayNow(content, store, sessions);
  const [{ day, count }, setAt] = useState(() => ({ day: dayNow(), count: 0 }));
  /** How much of an episode is done: it is one thing to do, but a long one. */
  const [share, setShare] = useState(0);

  const onNext = () => {
    const next = dayNow();
    // Past midnight another day would begin: that is for the learner to start.
    if (!next.next || next.day !== day.day) toToday();
    else {
      setAt({ day: next, count: count + 1 });
      setShare(0);
    }
  };

  if (!day.next) return <Today content={content} store={store} sessions={sessions} />;
  return (
    <div class="day">
      <Bar day={day} step={day.next} share={share} />
      <StepScreen
        key={count}
        step={day.next}
        content={content}
        store={store}
        Session={sessions.Screen}
        onNext={onNext}
        onShare={setShare}
      />
    </div>
  );
}

/** Where the learner is in the day. */
function Bar({ day, step, share }: { day: Day; step: Step; share: number }) {
  const { done, left, secondsLeft } = totals(day);
  const part = day.parts.find((one) => one.id === step.part && one.left > 0);
  const name = { reviews: 'Reviews', messy: 'Messy case', new: 'New decisions' };
  const title =
    step.part === 'episode'
      ? episodeName(step.episode)
      : step.part === 'session'
        ? 'AI session'
        : name[step.part];
  const count = part ? part.done + part.left : 0;
  return (
    <header class="bar">
      <h1>
        {title}
        {part && count > 1 && ` ${part.done + 1} of ${count}`}
      </h1>
      <p>{aboutMinutes(secondsLeft - share * (part?.secondsLeft ?? 0))} left</p>
      <progress aria-label="Today so far" value={done + share} max={done + left} />
    </header>
  );
}

interface StepProps {
  step: Step;
  content: Content;
  store: ProgressStore;
  Session: Sessions['Screen'];
  onNext: () => void;
  onShare: (share: number) => void;
}

function StepScreen({ step, content, store, Session, onNext, onShare }: StepProps) {
  switch (step.part) {
    case 'session':
      return <Session session={step.session} content={content} store={store} onNext={onNext} />;
    case 'episode': {
      const { episode } = step;
      return (
        <Episode
          episode={episode}
          content={content}
          onShare={onShare}
          onDone={() => {
            // Another tab may have ended it meanwhile.
            const isDone = store.state.history.episodes.some((one) => one.episode === episode.id);
            if (!isDone) void store.record(recordEpisode(emptyHistory(), episode.id, new Date()));
            onNext();
          }}
        />
      );
    }
    default: {
      const { card } = step;
      const scenario = found(
        content.scenarios.find(({ id }) => id === card.scenario),
        `scenario "${card.scenario}"`,
      );
      return (
        <Card
          scenario={scenario}
          library={content}
          onAnswer={(answer) => {
            void store.record(recordAnswer(emptyHistory(), { ...card, ...answer }, new Date()));
          }}
          onNext={onNext}
        />
      );
    }
  }
}
