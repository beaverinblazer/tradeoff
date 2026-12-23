// The part of a card that is answered: the choice, what goes with it, and what gives the answer.
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import type { Confidence } from '../schedule/history.ts';
import type { Given } from './grade.ts';
import { hasOtherUnit, inUnit, numberFrom } from './number.ts';
import { CONFIDENCE, type Item, LETTERS, type Question } from './question.ts';

interface ChoicesProps {
  label: string;
  items: readonly Item[];
  chosen: readonly string[];
  onChoose: (id: string) => void;
  lettered?: boolean;
  /** Several can be chosen, up to this many. */
  most?: number;
}

/** A group of native radio buttons, or of checkboxes when more than one is asked for. */
function Choices({ label, items, chosen, onChoose, lettered = false, most = 1 }: ChoicesProps) {
  const name = useId();
  /** Closed, not disabled: a disabled box would drop the focus out of the card, and the keys with it. */
  const isClosed = (id: string) => most > 1 && chosen.length >= most && !chosen.includes(id);
  return (
    <fieldset>
      <legend>{label}</legend>
      {items.map(({ id, text }, i) => (
        <label key={id} class="choice">
          <input
            type={most > 1 ? 'checkbox' : 'radio'}
            name={name}
            value={id}
            checked={chosen.includes(id)}
            aria-disabled={isClosed(id)}
            onClick={(event) => {
              // Or the browser would tick a box that is not chosen.
              if (isClosed(id)) event.preventDefault();
            }}
            onChange={() => {
              onChoose(id);
            }}
          />
          <span>{lettered ? `${LETTERS.charAt(i)}. ${text}` : text}</span>
          <kbd aria-hidden="true">{lettered ? LETTERS.charAt(i) : i + 1}</kbd>
        </label>
      ))}
      {most > 1 && (
        <p class="hint" role="status">
          {chosen.length} of {most} chosen.
          {chosen.length >= most && ' To change one, untick it first.'}
        </p>
      )}
    </fieldset>
  );
}

interface QuestionFormProps {
  question: Question;
  given: Given;
  onPick: (id: string) => void;
  onReason: (id: string) => void;
  onCost: (text: string) => void;
  onNumber: (text: string) => void;
  /** What gives the answer: the last step. */
  children: ComponentChildren;
}

export function QuestionForm(props: QuestionFormProps) {
  const { question, given, onPick, onReason, onCost, onNumber, children } = props;
  return (
    <div class="question">
      {question.items.length > 0 && (
        <Choices
          label={question.label}
          items={question.items}
          chosen={given.picks}
          onChoose={onPick}
          lettered={question.lettered}
          most={question.picks}
        />
      )}
      {question.asksNumber && (
        <NumberField
          label={question.label}
          unit={question.asksNumber.unit}
          typed={given.number ?? ''}
          onType={onNumber}
        />
      )}
      {question.reasons && (
        <Choices
          label="Your main reason"
          items={question.reasons}
          chosen={given.reason === undefined ? [] : [given.reason]}
          onChoose={onReason}
        />
      )}
      {question.asksCost && (
        <label class="typed">
          <span>The cost you accept, in a few words</span>
          <input
            type="text"
            autocomplete="off"
            maxLength={140}
            value={given.cost ?? ''}
            onInput={(event) => {
              onCost(event.currentTarget.value);
            }}
          />
        </label>
      )}
      {children}
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  unit: string;
  typed: string;
  onType: (text: string) => void;
}

/** A number in any way people write one, and under it how it was read. */
function NumberField({ label, unit, typed, onType }: NumberFieldProps) {
  const id = useId();
  const number = numberFrom(typed, unit);
  return (
    <div class="typed">
      <label for={id}>
        {label} <span class="unit">({unit})</span>
      </label>
      <input
        id={id}
        type="text"
        autocomplete="off"
        maxLength={60}
        aria-describedby={`${id}-read`}
        value={typed}
        onInput={(event) => {
          onType(event.currentTarget.value);
        }}
      />
      <p class="hint" id={`${id}-read`}>
        {number !== undefined
          ? `Read as ${inUnit(number, unit)}.`
          : hasOtherUnit(typed, unit)
            ? `Leave out what is not the number. It is read in ${unit}.`
            : 'As you like to write it: 1,200 or 80k or 3 million.'}
      </p>
    </div>
  );
}

const NO_WAY_BACK = 'It can’t be changed after.';

interface ConfidenceTapsProps {
  /** What still has to be given, in words. */
  missing: string | undefined;
  onConfidence: (confidence: Confidence) => void;
}

export function ConfidenceTaps({ missing, onConfidence }: ConfidenceTapsProps) {
  const id = useId();
  return (
    <div class="confidence" role="group" aria-labelledby={`${id}-sure`}>
      <p id={`${id}-sure`}>How sure are you?</p>
      <div class="taps">
        {CONFIDENCE.map(({ id: confidence, text, key }) => (
          <button
            key={confidence}
            type="button"
            class="button soft"
            aria-disabled={missing !== undefined}
            aria-describedby={`${id}-hint`}
            onClick={() => {
              onConfidence(confidence);
            }}
          >
            {text}
            <kbd aria-hidden="true">{key.toUpperCase()}</kbd>
          </button>
        ))}
      </div>
      <p class="hint" id={`${id}-hint`}>
        {missing ?? `Your tap gives the answer. ${NO_WAY_BACK}`}
      </p>
    </div>
  );
}

interface AnswerButtonProps {
  missing: string | undefined;
  onAnswer: () => void;
}

export function AnswerButton({ missing, onAnswer }: AnswerButtonProps) {
  const id = useId();
  return (
    <div class="confidence">
      <div class="taps">
        <button
          type="button"
          class="button main"
          aria-disabled={missing !== undefined}
          aria-describedby={id}
          onClick={() => {
            onAnswer();
          }}
        >
          Answer
          <kbd aria-hidden="true">Enter</kbd>
        </button>
      </div>
      <p class="hint" id={id}>
        {missing ?? NO_WAY_BACK}
      </p>
    </div>
  );
}
