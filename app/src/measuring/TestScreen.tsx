// One of the two tests, question after question. No answer is shown, and none is lost: each is in
// the log at once, so leaving halfway costs nothing.
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Card } from '../cards/Card.tsx';
import { found } from '../cards/library.ts';
import type { Content } from '../content/content.ts';
import { aboutMinutes } from '../day/day.ts';
import { TestAnswers } from '../growth/TestAnswers.tsx';
import { TestsPart } from '../growth/TestsPart.tsx';
import { RunBar } from '../look/Head.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { localDay } from '../schedule/days.ts';
import { deckOf, topicOf } from '../schedule/deck.ts';
import { testResults } from '../schedule/figures.ts';
import { isFinalTestOver, mayReadAnswers } from '../schedule/final-test.ts';
import { emptyHistory, recordAnswer } from '../schedule/history.ts';
import { readMemo } from '../sessions/memo.ts';
import { firstTestChoice } from './choice.ts';
import { type Which, secondsFor, testNow } from './tests.ts';
import './measuring.css';

const NAMES = { first: 'First test', final: 'Final test' } as const;
const PARTS = { first: 'week-zero-test', final: 'final-test' } as const;

interface TestProps {
  which: Which;
  content: Content;
  store: ProgressStore;
}

/** `which` comes from the address: anything but "final" is the first test. */
export function TestScreen({
  which,
  ...props
}: Omit<TestProps, 'which'> & { which?: string | undefined }) {
  const { ready } = useProgress(props.store);
  const test = which === 'final' ? 'final' : 'first';
  if (!ready) {
    return (
      <>
        <RunBar />
        <h1>{NAMES[test]}</h1>
        <p class="empty">One moment…</p>
      </>
    );
  }
  return <Test key={test} which={test} {...props} />;
}

function Test({ which, content, store }: TestProps) {
  const deck = useMemo(() => deckOf(content), [content]);
  // The day it was opened on: a test begun before midnight does not close under the learner.
  const [today] = useState(() => localDay(new Date()));
  const now = () => testNow(which, deck, store.state.history, today, readMemo().putOff);
  const [{ answered, left }, setAt] = useState(now);

  const [next] = left;
  if (next === undefined) {
    const isDone =
      answered > 0 && (which === 'first' || isFinalTestOver(deck, store.state.history, today));
    if (!isDone) return <Closed which={which} />;
    return (
      <End title={`${NAMES[which]}: done`}>
        {which === 'first' ? (
          <p>
            Your answers are kept. How it went stays closed until the final test: then you see both
            side by side. Until then these questions do not come up in the course.
          </p>
        ) : (
          <div class="growth">
            <TestsPart results={testResults(deck, store.state.history)}>
              <TestAnswers
                content={content}
                deck={deck}
                history={store.state.history}
                today={today}
              />
            </TestsPart>
            <p>
              {!mayReadAnswers(deck, store.state.history, today) && 'The last unit is open now. '}
              You find this again on the progress screen.
            </p>
          </div>
        )}
      </End>
    );
  }

  const scenario = found(
    content.scenarios.find(({ id }) => id === next),
    `scenario "${next}"`,
  );
  const all = answered + left.length;
  return (
    <>
      <RunBar
        so={{
          label: 'The test so far',
          done: answered,
          all,
          left: `${aboutMinutes(secondsFor(left.length))} left`,
        }}
        title={
          <>
            {NAMES[which]}: question {answered + 1} of {all}
          </>
        }
      />
      <Card
        key={next}
        scenario={scenario}
        library={content}
        hidesAnswer
        onAnswer={(answer, { picks, reason }) => {
          const part = PARTS[which];
          // Another tab may have answered it meanwhile.
          const isKnown = store.state.history.answers.some(
            (one) => one.part === part && one.scenario === next,
          );
          if (isKnown) return;
          // Who goes on with it has not put it off any more: Today names it first again.
          if (which === 'first' && firstTestChoice.read() === 'later') firstTestChoice.forget();
          const asked = { topic: topicOf(scenario), scenario: next, card: scenario.card, part };
          const chosen = { picks: [...picks], ...(reason === undefined ? {} : { reason }) };
          void store.record(
            recordAnswer(emptyHistory(), { ...asked, ...answer, ...chosen }, new Date()),
          );
        }}
        onNext={() => {
          setAt(now());
        }}
      />
    </>
  );
}

function End({ title, children }: { title: string; children: ComponentChildren }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus();
    scrollTo(0, 0);
  }, []);
  return (
    <>
      <RunBar />
      <h1 ref={heading} tabIndex={-1} class="test-end">
        {title}
      </h1>
      {children}
      <p>
        <a class="button main" href="#/today">
          Go to Today
        </a>
      </p>
    </>
  );
}

const Closed = ({ which }: { which: Which }) => (
  <End title={NAMES[which]}>
    <p>
      {which === 'first'
        ? 'The first test is not open: it shows how you judge before the course has taught you, so it closes after your first week.'
        : 'The final test opens once you have done everything before the last unit.'}
    </p>
  </End>
);
