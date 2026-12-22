// The part of a card that is answered: the choice, what goes with it, and the confidence tap.
import { useId } from 'preact/hooks';
import type { Confidence } from '../schedule/history.ts';
import type { Given } from './grade.ts';
import { CONFIDENCE, type Item, type Question, missingFrom } from './question.ts';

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
          <span>{lettered ? `${id}. ${text}` : text}</span>
          <kbd aria-hidden="true">{lettered ? id : i + 1}</kbd>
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
  onConfidence: (confidence: Confidence) => void;
}

export function QuestionForm(props: QuestionFormProps) {
  const { question, given, onPick, onReason, onCost, onConfidence } = props;
  const id = useId();
  const missing = missingFrom(question, given);
  return (
    <div class="question">
      <Choices
        label={question.label}
        items={question.items}
        chosen={given.picks}
        onChoose={onPick}
        lettered={question.lettered}
        most={question.picks}
      />
      {question.reasons && (
        <Choices
          label="Your main reason"
          items={question.reasons}
          chosen={given.reason === undefined ? [] : [given.reason]}
          onChoose={onReason}
        />
      )}
      {question.asksCost && (
        <label class="cost">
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
      <div class="confidence" role="group" aria-labelledby={`${id}-sure`}>
        <p id={`${id}-sure`}>How sure are you?</p>
        <div class="taps">
          {CONFIDENCE.map(({ id: confidence, text, key }) => (
            <button
              key={confidence}
              type="button"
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
          {missing ?? 'Your tap gives the answer. It can’t be changed after.'}
        </p>
      </div>
    </div>
  );
}
