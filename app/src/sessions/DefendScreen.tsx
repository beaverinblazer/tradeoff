// Defend: the choice made on a card, taken to the chat and its scores brought back. It has a screen
// of its own, so that it is still there when a phone reloads the page behind the chat app.
import { useEffect, useRef, useState } from 'preact/hooks';
import { RESULT_WORDS } from '../cards/feedback.ts';
import { decisionOf, optionOf } from '../cards/library.ts';
import { RunBar } from '../look/Head.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { ReportProblem } from '../report/ReportProblem.tsx';
import { localDay } from '../schedule/days.ts';
import { type ChatApp, believable, emptyHistory, recordAnswer } from '../schedule/history.ts';
import type { CodeResult } from './code.ts';
import type { SessionCourse } from './course.ts';
import {
  DEFEND_GUIDE,
  DEFEND_VERSION,
  canDefend,
  defendCode,
  defendPrompt,
  defendResult,
} from './defend.ts';
import { HandOff } from './HandOff.tsx';
import { type WaitingDefend, changeMemo, readMemo, useChat } from './memo.ts';
import { ResultForm } from './ResultForm.tsx';
import { Scores } from './Scores.tsx';
import './sessions.css';

interface DefendScreenProps {
  course: SessionCourse;
  store: ProgressStore;
}

const GoOn = () => (
  <a class="button" href="#/day">
    Go on with today
  </a>
);

export function DefendScreen({ course, store }: DefendScreenProps) {
  const { ready } = useProgress(store);
  const [waiting] = useState(() => readMemo().defend);
  const scenario = course.scenarios.find(({ id }) => id === waiting?.scenario);
  if (!ready) {
    return (
      <>
        <RunBar />
        <h1>Defend your choice</h1>
        <p class="empty">One moment…</p>
      </>
    );
  }
  if (!waiting || !scenario || !canDefend(scenario)) {
    return (
      <>
        <RunBar />
        <h1>Defend your choice</h1>
        <p>There is no choice to defend just now. Some cards offer it once you have answered.</p>
        <p>
          <GoOn />
        </p>
      </>
    );
  }
  return <OneDefend waiting={waiting} scenario={scenario} course={course} store={store} />;
}

interface OneDefendProps extends DefendScreenProps {
  waiting: WaitingDefend;
  scenario: Parameters<typeof defendPrompt>[0];
}

function OneDefend({ waiting, scenario, course, store }: OneDefendProps) {
  const [chat, setChat] = useChat();
  const [saved, setSaved] = useState<{ scores: readonly number[]; isOwnReport: boolean }>();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (saved) heading.current?.focus();
  }, [saved]);

  const save = (used: ChatApp, { scores }: CodeResult, source: 'code' | 'self') => {
    // Another tab may have saved it already; one dated far ahead is an older one, by a wrong clock.
    const isKnown = believable(store.state.history, localDay(new Date())).answers.some(
      ({ card, scenario: id, at }) =>
        card === 'defend' && id === waiting.scenario && at >= waiting.at,
    );
    if (isKnown) return false;
    const { topic, part, confidence } = waiting;
    const answer = {
      topic,
      scenario: waiting.scenario,
      card: 'defend',
      part,
      result: defendResult(scores),
      confidence,
      scores,
      chat: used,
      prompt: DEFEND_VERSION,
      source,
    } as const;
    void store.record(recordAnswer(emptyHistory(), answer, new Date()));
    changeMemo({ defend: undefined });
    setSaved({ scores, isOwnReport: source === 'self' });
    return true;
  };

  const report = <ReportProblem about={{ kind: 'defended card', id: scenario.id }} />;
  if (saved) {
    return (
      <div class="session">
        <RunBar so={{ label: 'This Defend so far', done: 1, all: 1, left: 'Done' }} />
        <p class="about">Defend</p>
        <h1 ref={heading} tabIndex={-1}>
          {RESULT_WORDS[defendResult(saved.scores)]}
        </h1>
        <Scores
          scores={saved.scores}
          guide={DEFEND_GUIDE}
          isSameGuide
          isOwnReport={saved.isOwnReport}
        />
        <p>
          <GoOn />
        </p>
        {report}
      </div>
    );
  }
  const decision = decisionOf(scenario.decision, course);
  return (
    <div class="session">
      <RunBar so={{ label: 'This Defend so far', done: 0, all: 1, left: 'about 2 minutes left' }} />
      <p class="about">Defend · about 2 minutes</p>
      <h1>Defend your choice</h1>
      <p>{decision.question}</p>
      <p>
        <strong>You chose:</strong> {optionOf(decision, waiting.option).name}
      </p>
      <details>
        <summary>The case</summary>
        <p>{scenario.text}</p>
      </details>
      <p>
        The chat argues against it once. You answer in about 60 seconds, by voice or by typing. Name
        the constraint that decides, admit the cost, and say what would flip it.
      </p>
      <section class="panel">
        <h2>1. Into the chat</h2>
        <HandOff
          prompt={defendPrompt(scenario, waiting, course)}
          start="Start"
          chat={chat}
          onChat={setChat}
          givesAway="The prompt tells the chat what a good answer holds."
        />
      </section>
      <section class="panel">
        <h2>2. Back here</h2>
        {chat === undefined ? (
          <p>First choose your chat app above: it is kept with your scores.</p>
        ) : (
          <ResultForm
            expected={defendCode(scenario.decision)}
            guide={DEFEND_GUIDE}
            decisions={[]}
            onResult={(result, source) => save(chat, result, source)}
          />
        )}
      </section>
      <p>
        <button
          type="button"
          class="button plain"
          onClick={() => {
            changeMemo({ defend: undefined });
            location.hash = '#/day';
          }}
        >
          Leave it
        </button>
      </p>
      {report}
    </div>
  );
}
