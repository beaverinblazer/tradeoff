// One card: the question, and once it is answered, what the answer was worth and why.
import type { Scenario } from '@tradeoff/content/schema';
import type { ComponentChildren, RefObject } from 'preact';
import { useLayoutEffect, useId, useRef, useState } from 'preact/hooks';
import type { Answer, Confidence } from '../schedule/history.ts';
import { AnsweredCard, FeedbackView } from './FeedbackView.tsx';
import { type Feedback, feedbackOf } from './feedback.ts';
import { type Given, grade } from './grade.ts';
import type { Library } from './library.ts';
import { piecesOf } from './marked.ts';
import { QuestionForm } from './QuestionForm.tsx';
import { type Question, missingFrom, picked, questionOf, shortcut } from './question.ts';
import './cards.css';

export interface CardProps {
  scenario: Scenario;
  library: Library;
  /**
   * Once, when the answer is given: with the planned card, it is the answer to record. What was
   * picked comes apart from it, since the log does not hold it.
   */
  onAnswer: (answer: Pick<Answer, 'result' | 'confidence'>, given: Given) => void;
  /** The learner has read the answer. */
  onNext: () => void;
  /** More to do with an answered card, above Next; never in a test. */
  more?: (given: Given, confidence: Confidence) => ComponentChildren;
  /** In a test: the card says only that the answer is in. */
  hidesAnswer?: boolean;
}

/** A new scenario is a new card: nothing of the last one stays. */
export const Card = (props: CardProps) => <OneCard key={props.scenario.id} {...props} />;

function OneCard(props: CardProps) {
  const { scenario, library, onAnswer, onNext, more, hidesAnswer = false } = props;
  const [given, setGiven] = useState<Given>({ picks: [] });
  /** The confidence tap, which gives the answer. */
  const [tapped, setTapped] = useState<Confidence>();
  const isAnswered = tapped !== undefined;
  const question = questionOf(scenario, library);
  const feedback = isAnswered && !hidesAnswer ? feedbackOf(scenario, given, library) : undefined;

  const id = useId();
  const start = useRef<HTMLParagraphElement>(null);
  const asked = useRef<HTMLHeadingElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    // Back up to the card's start, or to the scenario with its marks; the focus has the last word.
    // Before the page is drawn, so that a key pressed right after is not lost.
    (isAnswered ? scene : start).current?.scrollIntoView({ block: 'nearest' });
    (isAnswered ? result : asked).current?.focus();
  }, [isAnswered]);

  const pick = (one: string) => {
    setGiven((now) => ({ ...now, picks: picked(question, now.picks, one) }));
  };
  const reason = (one: string) => {
    setGiven((now) => ({ ...now, reason: one }));
  };
  const answer = (confidence: Confidence) => {
    if (missingFrom(question, given) !== undefined) return;
    setTapped(confidence);
    onAnswer({ result: grade(scenario, given), confidence }, given);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!(target instanceof Element) || target.matches('input[type="text"]')) return;
    if (isAnswered) {
      // On a link or a button, Enter is that one's own.
      if (key === 'Enter' && !target.closest('a, button, summary, textarea')) onNext();
      return;
    }
    const meant = shortcut(question, key);
    if (!meant) return;
    event.preventDefault();
    if ('pick' in meant) pick(meant.pick);
    else if ('reason' in meant) reason(meant.reason);
    else answer(meant.confidence);
  };

  return (
    <article class="card" tabIndex={-1} aria-labelledby={id} onKeyDown={onKeyDown}>
      <p class="about" ref={start}>
        {question.about}
      </p>
      <h2 id={id} ref={asked} tabIndex={-1}>
        {question.heading}
      </h2>
      <Scene sceneRef={scene} question={question} marks={feedback?.marks} />
      {!isAnswered && (
        <QuestionForm
          question={question}
          given={given}
          onPick={pick}
          onReason={reason}
          onCost={(cost) => {
            setGiven((now) => ({ ...now, cost }));
          }}
          onConfidence={answer}
        />
      )}
      {isAnswered && !feedback && (
        <AnsweredCard headingRef={result} heading="Your answer is in" onNext={onNext} />
      )}
      {feedback && tapped && (
        <FeedbackView headingRef={result} feedback={feedback} onNext={onNext}>
          {more?.(given, tapped)}
        </FeedbackView>
      )}
    </article>
  );
}

interface SceneProps {
  sceneRef: RefObject<HTMLDivElement | null>;
  question: Question;
  marks: Feedback['marks'];
}

function Scene({ sceneRef, question, marks }: SceneProps) {
  return (
    <div class="scene" ref={sceneRef}>
      {question.scenes.map(({ title, text }) => (
        <section key={text}>
          {title !== undefined && <h3>{title}</h3>}
          <p>
            {piecesOf(text, marks?.quotes ?? []).map((piece, i) =>
              piece.isMarked ? (
                <mark key={i}>
                  <span class="unseen">marked: </span>
                  {piece.text}
                </mark>
              ) : (
                piece.text
              ),
            )}
          </p>
        </section>
      ))}
      {question.fact && (
        <p class="fact">
          <strong>{question.fact.label}:</strong> {question.fact.text}
        </p>
      )}
      {marks && <p class="hint">{marks.caption}</p>}
    </div>
  );
}
