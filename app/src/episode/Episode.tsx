// An episode: the story with its diagram and one exercise, the steps of a ladder one by one, then
// the concept notes. Each part takes the page of the one before.
import type { Episode as EpisodeItem, Note } from '@tradeoff/content/schema';
import { useLayoutEffect, useId, useRef, useState } from 'preact/hooks';
import { type Answering, Asked } from '../cards/Asked.tsx';
import { Sources } from '../cards/FeedbackView.tsx';
import type { Given } from '../cards/grade.ts';
import { sourcesOf } from '../cards/library.ts';
import type { Content } from '../content/content.ts';
import { Diagram } from '../diagram/Diagram.tsx';
import { ReportProblem } from '../report/ReportProblem.tsx';
import {
  type Part,
  answersAt,
  diagramOf,
  exerciseFeedback,
  exerciseQuestion,
  marksOf,
  partName,
  partsOf,
  stepFeedback,
  stepQuestion,
  stillFits,
  tappable,
} from './parts.ts';
import { type Place, forgetPlace, readPlace, writePlace } from './place.ts';
import './episode.css';

export interface EpisodeProps {
  episode: EpisodeItem;
  content: Content;
  /** At its end, once. */
  onDone: () => void;
  /** How much of it is behind the learner, from 0 to 1, whenever a part begins. */
  onShare?: (share: number) => void;
}

/** Where the learner left this episode, unless it has changed since. */
function placeIn(episode: EpisodeItem, parts: readonly Part[], content: Content): Place {
  const start = { episode: episode.id, at: 0, given: [] };
  const place = readPlace(episode.id);
  if (!place || place.at >= parts.length) return start;
  const drawn = diagramOf(episode, content);
  const isWhole = parts.slice(0, place.at + 1).every((part, i) => {
    const given = place.given[i];
    if (!given) return i === place.at;
    if (part.is === 'notes') return false;
    return part.is === 'exercise'
      ? stillFits(exerciseQuestion(episode), given, drawn ? tappable(episode, drawn.diagram) : [])
      : stillFits(stepQuestion(part), given, []);
  });
  return isWhole ? place : start;
}

/** Another episode starts anew. */
export const Episode = (props: EpisodeProps) => <OneEpisode key={props.episode.id} {...props} />;

function OneEpisode({ episode, content, onDone, onShare }: EpisodeProps) {
  const [parts] = useState(() => partsOf(episode, content));
  const [place, setPlace] = useState(() => placeIn(episode, parts, content));
  const isDone = useRef(false);
  const share = place.at / parts.length;
  useLayoutEffect(() => {
    onShare?.(share);
  }, [share]);

  const go = (next: Place) => {
    setPlace(next);
    writePlace(next);
  };
  const onAnswer = (given: Given) => {
    go({ ...place, given: [...place.given.slice(0, place.at), given] });
  };
  const onNext = () => {
    if (place.at + 1 < parts.length) {
      go({ ...place, at: place.at + 1 });
      return;
    }
    if (isDone.current) return;
    isDone.current = true;
    forgetPlace();
    onDone();
  };

  const reported = { kind: 'episode', id: episode.id, title: episode.title } as const;
  const part = parts[place.at];
  const before = place.given[place.at];
  if (!part) return null;
  switch (part.is) {
    case 'exercise':
      return (
        <Asked
          key={place.at}
          question={exerciseQuestion(episode)}
          feedbackOf={(given) => exerciseFeedback(episode, given, content)}
          reported={reported}
          before={before}
          onAnswer={onAnswer}
          onNext={onNext}
          intro={
            <>
              <h2 tabIndex={-1}>{episode.title}</h2>
              <p class="text">{episode.story}</p>
            </>
          }
          drawing={(answering) => <Drawing episode={episode} content={content} {...answering} />}
        />
      );
    case 'step':
      return (
        <Asked
          key={place.at}
          question={stepQuestion(part)}
          feedbackOf={(given) => stepFeedback(part, given, content)}
          reported={{ ...reported, at: `decision ${part.decision.number}, step ${part.step}` }}
          before={before}
          onAnswer={onAnswer}
          onNext={onNext}
        />
      );
    case 'notes':
      return <Notes notes={part.notes} content={content} onNext={onNext} />;
  }
}

type DrawingProps = Pick<EpisodeProps, 'episode' | 'content'> & Answering;

/** The diagram at the episode's step, to answer on where the exercise is about its parts. */
function Drawing({ episode, content, given, isAnswered, onPick, goTo }: DrawingProps) {
  const { exercise } = episode;
  const drawn = diagramOf(episode, content);
  /** A tapped part that more than one answer is about. */
  const [shared, setShared] = useState<string>();
  if (!drawn) return null;
  const parts = isAnswered ? [] : tappable(episode, drawn.diagram);

  const choose = (part: string) => {
    const answers = answersAt(exercise, part);
    const [first] = answers;
    if (answers.length === 1 && first !== undefined) {
      setShared(undefined);
      onPick(first);
      return;
    }
    setShared(part);
    goTo(answers.find((answer) => given.picks.includes(answer)) ?? first ?? '');
  };

  const hint = () => {
    if (shared !== undefined) {
      const count = answersAt(exercise, shared).length;
      return `${count} answers are about “${partName(drawn.diagram, shared)}”. Choose one in the list.`;
    }
    if (exercise.kind === 'fork') return 'Choose in the list, or a marked part of the diagram.';
    const [pick] = given.picks;
    return pick === undefined
      ? 'Choose a part of the diagram: any box or arrow.'
      : `Your choice: ${partName(drawn.diagram, pick)}.`;
  };

  return (
    <>
      <Diagram
        diagram={drawn.diagram}
        step={drawn.step}
        marks={marksOf(exercise, given, isAnswered)}
        {...(isAnswered ? {} : { choices: parts, onChoose: choose })}
      />
      {parts.length > 0 && (
        <p class="hint" role="status">
          {hint()}
        </p>
      )}
    </>
  );
}

interface NotesProps {
  notes: readonly Note[];
  content: Content;
  onNext: () => void;
}

function Notes({ notes, content, onNext }: NotesProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <article
      class="card"
      tabIndex={-1}
      aria-labelledby={id}
      onKeyDown={({ key, target, repeat }) => {
        const isOwn = target instanceof Element && target.closest('a, button, .report');
        if (key === 'Enter' && !repeat && !isOwn) onNext();
      }}
    >
      <p class="about">Concept notes</p>
      <h2 id={id} ref={heading} tabIndex={-1}>
        Worth knowing
      </h2>
      {notes.map((note) => (
        <section key={note.id} class="note">
          <h3>{note.title}</h3>
          <p class="text">{note.text}</p>
          <Sources sources={sourcesOf(note.sources, content)} checked={note.checked} />
          <ReportProblem about={{ kind: 'note', id: note.id, title: note.title }} />
        </section>
      ))}
      <button type="button" class="button main next" onClick={onNext}>
        Finish the episode
        <kbd aria-hidden="true">Enter</kbd>
      </button>
    </article>
  );
}
