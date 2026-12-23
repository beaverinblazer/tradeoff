// How the learner comes to the two tests: on Today, plainly said once, and never pushed.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { aboutMinutes } from '../day/day.ts';
import { Hero } from '../look/Hero.tsx';
import { Meter, shareOf } from '../look/Meter.tsx';
import { Tile } from '../look/Rows.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import type { LocalDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import type { History } from '../schedule/history.ts';
import { counted } from '../progress/words.ts';
import { readMemo } from '../sessions/memo.ts';
import { firstTestChoice } from './choice.ts';
import { type TestNow, secondsFor, testNow } from './tests.ts';
import './measuring.css';

interface TestProps {
  content: Content;
  store: ProgressStore;
  today: LocalDay;
}

/** Means something only once the log is here; before that everything looks unanswered. */
const useTest = (which: 'first' | 'final', { content, store, today }: TestProps): TestNow => {
  const { history } = useProgress(store);
  const deck = useMemo(() => deckOf(content), [content]);
  return testNow(which, deck, history, today, readMemo().putOff);
};

export const useFinalTest = (props: TestProps) => useTest('final', props);

/** The first test, with what the learner says to its offer, wherever on Today that stands. */
export function useFirstTest(props: TestProps) {
  const test = useTest('first', props);
  const [choice, setChoice] = useState(() => firstTestChoice.read());
  /** Skipped on this visit, so it can still be taken back. */
  const [isJustSkipped, setJustSkipped] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  const hasChosen = useRef(false);
  useEffect(() => {
    // The button that was pressed is gone, and the keyboard with it.
    if (hasChosen.current) status.current?.focus();
  }, [choice]);
  const choose = (one: 'later' | 'never') => {
    firstTestChoice.write(one);
    hasChosen.current = true;
    setJustSkipped(one === 'never');
    setChoice(one);
  };
  return { ...test, choice, choose, isJustSkipped, status };
}

export const isHalfDone = ({ answered, left }: TestNow) => answered > 0 && left.length > 0;

const soFar = ({ answered, left }: TestNow) => `${answered} of ${answered + left.length} done`;

interface OfferProps {
  title: string;
  test: TestNow;
  /** Nothing of the day comes before it, so it is the one main thing. */
  isNext: boolean;
  children: ComponentChildren;
}

/** A test in the blue card, or in a card beside it; of one that is half done, how far it is. */
function Offer({ title, test, isNext, children }: OfferProps) {
  const { answered, left } = test;
  const isBegun = answered > 0;
  const name = isBegun ? `${title}: ${soFar(test)}` : title;
  const inside = (
    <>
      {isBegun && <Meter percent={shareOf(answered, answered + left.length)} />}
      {children}
    </>
  );
  if (isNext) return <Hero title={name}>{inside}</Hero>;
  return (
    <section class="offer panel">
      <header>
        <Tile icon="flag" />
        <h2>{name}</h2>
      </header>
      {inside}
    </section>
  );
}

/** Once it has been said: a small card, without the reasons for it. */
const TestLine = ({ children }: { children: ComponentChildren }) => (
  <section class="test-line panel">
    <Tile icon="flag" />
    <div>{children}</div>
  </section>
);

interface FirstTestProps {
  test: ReturnType<typeof useFirstTest>;
  isCourseBegun: boolean;
  isNext: boolean;
}

export function FirstTestOffer({ test, isCourseBegun, isNext }: FirstTestProps) {
  const { answered, left, choice, choose, isJustSkipped, status } = test;
  if (left.length === 0) return null;
  const time = aboutMinutes(secondsFor(left.length));
  if (choice === 'never') {
    if (!isJustSkipped) return null;
    return (
      <TestLine>
        <p ref={status} tabIndex={-1}>
          Skipped for good. After the final test you will see how you do then,{' '}
          {answered > 0
            ? `and compare it with the ${counted(answered, 'question')} you answered here.`
            : 'but not how far you have come.'}
        </p>
        <button
          type="button"
          class="button"
          onClick={() => {
            choose('later');
          }}
        >
          Undo
        </button>
      </TestLine>
    );
  }
  // Once the course has begun, it has been said.
  if (!isNext && (choice === 'later' || isCourseBegun)) {
    return (
      <TestLine>
        <p ref={status} tabIndex={-1}>
          The first test is open until the end of your first week.
          {answered > 0 && ` ${soFar(test)}.`}
        </p>
        <p class="actions">
          <a class="button" href="#/test/first">
            {answered > 0 ? 'Go on with it' : 'Take it'}: {counted(left.length, 'question')}
          </a>
          <button
            type="button"
            class="button plain"
            onClick={() => {
              choose('never');
            }}
          >
            Skip it for good
          </button>
        </p>
      </TestLine>
    );
  }
  return (
    <Offer
      title={answered > 0 ? 'The first test' : 'Before you start: a first test'}
      test={test}
      isNext={isNext}
    >
      <p>
        It shows how you judge designs today. The final test, at the end of the course, asks the
        same questions, so you can see how far you have come.
      </p>
      <p>
        {counted(left.length, 'question')}, {time}. You see no answers yet. Not knowing is fine:
        choose what seems best, and say that you are not sure. You can stop at any point and go on
        later.
      </p>
      <p class="actions">
        <a class={isNext ? 'button main' : 'button'} href="#/test/first">
          {answered > 0 ? 'Go on with the test' : 'Take the first test'}
        </a>
        <button
          type="button"
          class="button plain"
          onClick={() => {
            choose('later');
          }}
        >
          Not now
        </button>
        <button
          type="button"
          class="button plain"
          onClick={() => {
            choose('never');
          }}
        >
          Skip it for good
        </button>
      </p>
    </Offer>
  );
}

/** With fewer questions asked again, the result can hardly say it: a test of 10 has five of each side. */
const ENOUGH_AGAIN = 10;

/** `again`: how many of its questions were answered in the first test; `others`: how many were not. */
export function whatItAsks(again: number, others: number): string {
  if (again === 0) return 'It shows how you judge new cases at the end of the course.';
  const what =
    others === 0
      ? 'the same questions as the first test'
      : `the ${counted(again, 'question')} you answered in the first test, and ${counted(others, 'other')}`;
  return again >= ENOUGH_AGAIN
    ? `It asks ${what}, so you can see how far you have come.`
    : `It asks ${what}.`;
}

interface FinalTestProps {
  test: TestNow;
  content: Content;
  history: History;
  isNext: boolean;
}

export function FinalTestOffer({ test, content, history, isNext }: FinalTestProps) {
  const { answered, left } = test;
  if (left.length === 0) return null;
  const first = new Set(
    history.answers.flatMap((one) => (one.part === 'week-zero-test' ? [one.scenario] : [])),
  );
  const asked = content.course.tests.final;
  const again = asked.filter((id) => first.has(id)).length;
  return (
    <Offer title="The final test" test={test} isNext={isNext}>
      <p>{whatItAsks(again, asked.length - again)} The last unit opens after it.</p>
      <p>
        {counted(left.length, 'question')}, {aboutMinutes(secondsFor(left.length))}. You see how it
        went after the last one. You can stop at any point and go on later.
      </p>
      <p class="actions">
        <a class={isNext ? 'button main' : 'button'} href="#/test/final">
          {answered > 0 ? 'Go on with the final test' : 'Start the final test'}
        </a>
      </p>
    </Offer>
  );
}
