// One question: what is asked, and once it is answered, what the answer was worth and why. A card,
// an episode's exercise and a ladder's step are all one of these.
import type { ComponentChildren, RefObject } from 'preact';
import { useLayoutEffect, useId, useRef, useState } from 'preact/hooks';
import type { Reported } from '../report/report.ts';
import type { Confidence } from '../schedule/history.ts';
import { AnsweredCard, FeedbackView } from './FeedbackView.tsx';
import type { Feedback } from './feedback.ts';
import type { Given } from './grade.ts';
import { piecesOf } from './marked.ts';
import { AnswerButton, ConfidenceTaps, QuestionForm } from './QuestionForm.tsx';
import { type Question, missingFrom, picked, shortcut } from './question.ts';
import './cards.css';

/** What a drawing over the question can see and do. */
export interface Answering {
  given: Given;
  isAnswered: boolean;
  onPick: (id: string) => void;
  /** Leads the keyboard and the eye to a choice in the list, without choosing it. */
  goTo: (id: string) => void;
}

interface CommonProps {
  question: Question;
  /** Undefined: the learner is told only that the answer is in. */
  feedbackOf: (given: Given) => Feedback | undefined;
  /** What the learner can report once it is answered. */
  reported: Reported;
  /** The learner has read the answer. */
  onNext: () => void;
  /** More to do once the feedback is there, above Next. */
  more?: ((given: Given) => ComponentChildren) | undefined;
  /** An answer given before, shown again with what came after it. */
  before?: Given | undefined;
  /** What stands over the question. Its first h2, with a tabIndex, then takes the focus at the start. */
  intro?: ComponentChildren;
  /** Stands over the question too, or under it where it is the only place to answer. */
  drawing?: (answering: Answering) => ComponentChildren;
}

/** The answer is given with the confidence tap, or, where that would be kept nowhere, a button. */
type AnswerProps =
  | { asksConfidence: true; onAnswer: (given: Given, confidence: Confidence) => void }
  | { asksConfidence?: false; onAnswer: (given: Given) => void };

export type AskedProps = CommonProps & AnswerProps;

/** Give it a key of its own for each question: nothing of the last one may stay. */
export function Asked(props: AskedProps) {
  const { question, feedbackOf, reported, onNext, more, before, intro, drawing } = props;
  const [given, setGiven] = useState<Given>(before ?? { picks: [] });
  const [isAnswered, setAnswered] = useState(before !== undefined);
  const feedback = isAnswered ? feedbackOf(given) : undefined;

  const id = useId();
  const card = useRef<HTMLElement>(null);
  const start = useRef<HTMLParagraphElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    // Back up to the card's start, or to the scenario with its marks; the focus has the last word.
    // Before the page is drawn, so that a key pressed right after is not lost.
    (isAnswered ? scene : start).current?.scrollIntoView({ block: 'nearest' });
    (isAnswered ? result.current : card.current?.querySelector('h2'))?.focus();
  }, [isAnswered]);

  const pick = (one: string) => {
    setGiven((now) => ({ ...now, picks: picked(question, now.picks, one) }));
  };
  const reason = (one: string) => {
    setGiven((now) => ({ ...now, reason: one }));
  };
  const missing = missingFrom(question, given);
  const answer = (confidence?: Confidence) => {
    if (missing !== undefined || isAnswered) return;
    if (!props.asksConfidence) props.onAnswer(given);
    else if (confidence) props.onAnswer(given, confidence);
    else return;
    setAnswered(true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!(target instanceof Element)) return;
    // On a link, a button, a text or a report, Enter is that one's own; on the part that is already chosen, it answers.
    const own = target.closest('a, button, summary, textarea, .report');
    const isChosen = own?.getAttribute('aria-pressed') === 'true' && missing === undefined;
    const isEnter = key === 'Enter' && (!own || isChosen);
    if (isAnswered) {
      if (isEnter) onNext();
      return;
    }
    if (isEnter && !props.asksConfidence) {
      // Or the same press would go on to what takes the focus next.
      event.preventDefault();
      answer();
      return;
    }
    if (target.matches('input[type="text"]')) return;
    const meant = shortcut(question, key);
    if (!meant) return;
    event.preventDefault();
    if ('pick' in meant) pick(meant.pick);
    else if ('reason' in meant) reason(meant.reason);
    else if (props.asksConfidence) answer(meant.confidence);
  };

  const goTo = (choice: string) => {
    card.current?.querySelector<HTMLInputElement>(`input[value="${choice}"]`)?.focus();
  };
  const isOnDrawing = question.items.length === 0 && !question.asksNumber;
  const drawn = drawing?.({ given, isAnswered, onPick: pick, goTo });
  // Under an intro with a heading of its own, the question is one level down.
  const Heading = intro ? 'h3' : 'h2';

  return (
    <article class="card" tabIndex={-1} aria-labelledby={id} onKeyDown={onKeyDown} ref={card}>
      <p class="about" ref={start}>
        {question.about}
      </p>
      {question.explains !== undefined && <p class="hint">{question.explains}</p>}
      {intro}
      {!isOnDrawing && drawn}
      <Heading id={id} class="asked" tabIndex={-1}>
        {question.heading}
      </Heading>
      <Scene sceneRef={scene} question={question} marks={feedback?.marks} />
      {isOnDrawing && drawn}
      {!isAnswered && (
        <QuestionForm
          question={question}
          given={given}
          onPick={pick}
          onReason={reason}
          onCost={(cost) => {
            setGiven((now) => ({ ...now, cost }));
          }}
          onNumber={(number) => {
            setGiven((now) => ({ ...now, number }));
          }}
        >
          {props.asksConfidence ? (
            <ConfidenceTaps missing={missing} onConfidence={answer} />
          ) : (
            <AnswerButton missing={missing} onAnswer={answer} />
          )}
        </QuestionForm>
      )}
      {isAnswered && !feedback && (
        <AnsweredCard
          headingRef={result}
          heading="Your answer is in"
          reported={reported}
          onNext={onNext}
        />
      )}
      {feedback && (
        <FeedbackView headingRef={result} feedback={feedback} reported={reported} onNext={onNext}>
          {more?.(given)}
        </FeedbackView>
      )}
    </article>
  );
}

interface SceneProps {
  sceneRef?: RefObject<HTMLDivElement | null>;
  question: Question;
  marks: Feedback['marks'];
}

export function Scene({ sceneRef, question, marks }: SceneProps) {
  const { scenes, soFar = [], fact } = question;
  if (scenes.length === 0 && !fact) return null;
  return (
    <div class="scene" {...(sceneRef ? { ref: sceneRef } : {})}>
      {scenes.map(({ title, text }) => (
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
      {soFar.length > 0 && (
        <ol class="so-far" aria-label="The steps before">
          {soFar.map(({ change, best }) => (
            <li key={change}>
              {change} <strong>{best}</strong>
            </li>
          ))}
        </ol>
      )}
      {fact && (
        <p class="fact">
          <strong>{fact.label}:</strong> {fact.text}
        </p>
      )}
      {marks && <p class="hint">{marks.caption}</p>}
    </div>
  );
}
