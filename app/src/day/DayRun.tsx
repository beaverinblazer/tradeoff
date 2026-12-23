// The day itself, one thing after the other. What is on the screen changes only with Next: an
// answer is in the log at once, but the learner still reads what it was worth.
import { useLayoutEffect, useState } from 'preact/hooks';
import { Card } from '../cards/Card.tsx';
import type { Given } from '../cards/grade.ts';
import { found } from '../cards/library.ts';
import { questionOf } from '../cards/question.ts';
import type { Content } from '../content/content.ts';
import { Episode } from '../episode/Episode.tsx';
import { episodeName, stillFits } from '../episode/parts.ts';
import { RunBar } from '../look/Head.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import {
  believable,
  emptyHistory,
  isTest,
  recordAnswer,
  recordEpisode,
} from '../schedule/history.ts';
import { AfterCard } from '../sessions/AfterCard.tsx';
import { answered } from './answered.ts';
import { type Day, type Step, aboutMinutes, totals } from './day.ts';
import { NotReady } from './NotReady.tsx';
import type { DayProps } from './Today.tsx';
import { type DayNow, useDayNow } from './useDay.ts';

/** Planned only once the log is here: before that, everything would look new. */
export function DayRun(props: DayProps) {
  const { ready } = useProgress(props.store);
  return ready ? <Run {...props} /> : <NotReady store={props.store} isRunning />;
}

/** In place of this screen, so that Back does not lead into a day that is over. */
const toToday = () => {
  location.replace('#/today');
};

interface At {
  day: Day;
  /** Of the things done here, so that each gets a screen of its own. */
  count: number;
  /** What the learner gave to the card they are at, if they have. */
  before?: Given;
}

/** What comes next; or the card answered last, if they left while its answer was on the screen. */
function start(content: Content, store: ProgressStore, dayNow: DayNow): At {
  const { history } = store.state;
  const last = answered.read();
  const isLast = (one: { at: string; scenario: string }) =>
    one.at === last?.at && one.scenario === last.scenario;
  const entry = history.answers.find(isLast);
  if (last && entry) {
    // The day as it was when that card was asked.
    const day = dayNow({ ...history, answers: history.answers.filter((one) => !isLast(one)) });
    const scenario = content.scenarios.find(({ id }) => id === last.scenario);
    if (
      scenario &&
      entry.day === day.day &&
      day.next &&
      'card' in day.next &&
      day.next.card.scenario === scenario.id &&
      stillFits(questionOf(scenario, content), last.given, [])
    ) {
      return { day, count: 0, before: last.given };
    }
  }
  return { day: dayNow(), count: 0 };
}

function Run({ content, store }: DayProps) {
  const dayNow = useDayNow(content, store);
  const [{ day, count, before }, setAt] = useState(() => start(content, store, dayNow));
  /** How much of an episode is done: it is one thing to do, but a long one. */
  const [share, setShare] = useState(0);

  // A session has an address of its own: the learner comes back to it from another app.
  const { next } = day;
  const away = !next ? '#/today' : next.part === 'session' && `#/session/${next.session.number}`;
  useLayoutEffect(() => {
    if (away) location.replace(away);
  }, [away]);

  const onNext = () => {
    answered.forget();
    const next = dayNow();
    // Past midnight another day would begin: that is for the learner to start.
    if (!next.next || next.day !== day.day) toToday();
    else {
      setAt({ day: next, count: count + 1 });
      setShare(0);
    }
  };

  if (!next || next.part === 'session') return null;
  return (
    <>
      <Bar day={day} step={next} share={share} />
      <StepScreen
        key={count}
        step={next}
        day={day.day}
        before={before}
        content={content}
        store={store}
        dayNow={dayNow}
        onNext={onNext}
        onShare={setShare}
      />
    </>
  );
}

/** What is done on this screen. */
type StepHere = Exclude<Step, { part: 'session' }>;

/** Where the learner is in the day. */
function Bar({ day, step, share }: { day: Day; step: StepHere; share: number }) {
  const { secondsDone, secondsLeft } = totals(day);
  const part = day.parts.find((one) => one.id === step.part && one.left > 0);
  const name = { reviews: 'Reviews', messy: 'Messy case', new: 'New decisions' };
  const title = step.part === 'episode' ? episodeName(step.episode) : name[step.part];
  const count = part ? part.done + part.left : 0;
  const isAgain = 'card' in step && step.isAgain;
  // In time, as the text says it: an episode is one thing, and most of the day.
  const secondsShared = share * (part?.secondsLeft ?? 0);
  return (
    <RunBar
      so={{
        label: 'Today so far',
        done: secondsDone + secondsShared,
        all: secondsDone + secondsLeft,
        left: `${aboutMinutes(secondsLeft - secondsShared)} left`,
      }}
      title={
        <>
          {title}
          {part && count > 1 && !isAgain && ` ${part.done + 1} of ${count}`}
          {isAgain && ', once more'}
        </>
      }
    />
  );
}

interface StepProps {
  step: StepHere;
  /** The day it was planned for. */
  day: Day['day'];
  before: Given | undefined;
  content: Content;
  store: ProgressStore;
  dayNow: DayNow;
  onNext: () => void;
  onShare: (share: number) => void;
}

function StepScreen(props: StepProps) {
  const { step, day, before, content, store, dayNow, onNext, onShare } = props;
  /** The log as the plan sees it: what is dated far ahead is still to do, or it would come for ever. */
  const planned = () => believable(store.state.history, day);
  switch (step.part) {
    case 'episode': {
      const { episode } = step;
      return (
        <Episode
          episode={episode}
          content={content}
          onShare={onShare}
          onDone={() => {
            // Another tab may have ended it meanwhile.
            const isDone = planned().episodes.some((one) => one.episode === episode.id);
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
          before={before}
          // The log has this card too, once it is answered.
          isNewKind={store.state.history.answers.every(
            (one) => isTest(one) || one.card !== card.card || one.scenario === card.scenario,
          )}
          onAnswer={(answer, given) => {
            // Another tab may have answered it meanwhile; no scenario comes twice in a day.
            const isDone = planned().answers.some(
              (one) => one.scenario === card.scenario && one.day >= day,
            );
            if (isDone) return;
            const entry = recordAnswer(emptyHistory(), { ...card, ...answer }, new Date());
            void store.record(entry);
            for (const { at } of entry.answers) {
              answered.write({ scenario: card.scenario, at, given });
            }
          }}
          onNext={onNext}
          more={(given) => {
            const { answers } = planned();
            const answer = answers.findLast((one) => one.scenario === card.scenario);
            return (
              answer && (
                <AfterCard
                  scenario={scenario}
                  library={content}
                  planned={card}
                  given={given}
                  confidence={answer.confidence}
                  defends={dayNow().defends}
                />
              )
            );
          }}
        />
      );
    }
  }
}
