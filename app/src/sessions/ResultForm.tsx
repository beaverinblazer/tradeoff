// The way back: the result code pasted, or the scores and the weak decisions tapped in.
import type { Decision } from '@tradeoff/content/schema';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Score, type Scoring } from '../schedule/history.ts';
import { type CodeResult, type Expected, readCode } from './code.ts';
import { refusalText } from './words.ts';
import './sessions.css';

export interface GuideLine {
  dimension: string;
  /** What each score from 0 to 4 looks like. */
  scores: readonly string[];
}

interface ResultFormProps {
  expected: Expected;
  guide: readonly GuideLine[];
  /** The decisions that can be weak. */
  decisions: readonly Pick<Decision, 'number' | 'question'>[];
  /** Saves the result; false when this very code is saved already. */
  onResult: (result: CodeResult, source: Scoring['source']) => boolean;
}

export function ResultForm({ expected, guide, decisions, onResult }: ResultFormProps) {
  const id = useId();
  const [said, setSaid] = useState('');
  const [isTapping, setTapping] = useState(false);
  const read = (text: string) => {
    if (text.trim() === '') {
      setSaid('');
      return;
    }
    const result = readCode(text, expected);
    if ('refused' in result) setSaid(refusalText(result.refused, expected));
    else if (!onResult(result, 'code'))
      setSaid(
        expected.kind === 'session'
          ? 'This result is saved already, so nothing was added. If you did the session again and got the same, tap the scores in below.'
          : 'This result is saved already, so nothing was added.',
      );
  };
  return (
    <div class="result-form">
      <label for={id}>Paste result</label>
      <textarea
        id={id}
        rows={3}
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        aria-describedby={`${id}-hint ${id}-said`}
        onInput={(event) => {
          read(event.currentTarget.value);
        }}
      />
      <p class="aside" id={`${id}-hint`}>
        The code at the end of the chat, or the whole message with it. A good code is saved at once.
      </p>
      <p role="status" class="said" id={`${id}-said`}>
        {said}
      </p>
      {isTapping ? (
        <TapForm
          guide={guide}
          decisions={decisions}
          onSave={(result) => {
            onResult(result, 'self');
          }}
        />
      ) : (
        <p>
          <button
            type="button"
            class="quiet"
            onClick={() => {
              setTapping(true);
            }}
          >
            No code? Tap the scores in
          </button>
        </p>
      )}
    </div>
  );
}

interface TapFormProps {
  guide: readonly GuideLine[];
  decisions: readonly Pick<Decision, 'number' | 'question'>[];
  onSave: (result: CodeResult) => void;
}

const SCORES = [0, 1, 2, 3, 4].map((score) => Score.parse(score));

function TapForm({ guide, decisions, onSave }: TapFormProps) {
  const id = useId();
  const [scores, setScores] = useState<readonly (number | undefined)[]>(guide.map(() => undefined));
  const [weak, setWeak] = useState<readonly number[]>([]);
  // The button that opened the form is gone, so the keyboard goes on inside it.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.querySelector('input')?.focus();
  }, []);
  const given = scores.filter((score) => score !== undefined);
  const left = guide.length - given.length;
  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        if (left === 0) onSave({ scores: given, weak: [...weak] });
      }}
    >
      <p>Tap the scores the chat gave you, from 0 to 4. They are kept as your own report.</p>
      {guide.map(({ dimension, scores: texts }, line) => {
        const score = scores[line];
        return (
          <fieldset key={dimension}>
            <legend>{dimension}</legend>
            <div class="scores">
              {SCORES.map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={`${id}-${line}`}
                    checked={score === value}
                    onChange={() => {
                      setScores((now) => now.map((one, i) => (i === line ? value : one)));
                    }}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </div>
            {score !== undefined && <p class="aside">{texts[score]}</p>}
          </fieldset>
        );
      })}
      {decisions.length > 0 && (
        <fieldset>
          <legend>Which decisions were weak? None is fine.</legend>
          {decisions.map(({ number, question }) => (
            <label key={number} class="weak">
              <input
                type="checkbox"
                checked={weak.includes(number)}
                onChange={() => {
                  setWeak((now) =>
                    now.includes(number) ? now.filter((one) => one !== number) : [...now, number],
                  );
                }}
              />
              <span>{question}</span>
            </label>
          ))}
        </fieldset>
      )}
      <p>
        <button
          type="submit"
          class="button main"
          aria-disabled={left > 0}
          aria-describedby={`${id}-left`}
        >
          Save my result
        </button>
      </p>
      <p class="aside" id={`${id}-left`} role="status">
        {left > 0 ? `${left} of ${guide.length} scores still to tap.` : 'All scores are in.'}
      </p>
    </form>
  );
}
