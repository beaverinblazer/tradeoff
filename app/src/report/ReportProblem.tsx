// "Report a problem": folded and quiet, it leads to an email that the learner sends themselves. The
// app sends nothing, and there is nothing about the learner in it.
import { createContext } from 'preact';
import { useContext, useId, useState } from 'preact/hooks';
import { appVersion } from '../offline/updates.ts';
import { copyLater, copyNow } from '../sessions/clipboard.ts';
import { type Reported, letterOn, mailLink } from './report.ts';
import './report.css';

/** How long the last message is gone before the next: the same words twice are not read out again. */
const PAUSE = 100;

/** The address reports go to; while it is empty, nothing here is shown. */
export const ReportTo = createContext('');

/** To tell one from another on a page with several; a test has one, and its title is a whole text. */
const nameOf = ({ kind, title }: Reported) =>
  title === undefined || kind === 'test card' ? `this ${kind}` : `the ${kind} “${title}”`;

export function ReportProblem({ about }: { about: Reported | undefined }) {
  const address = useContext(ReportTo);
  const [said, setSaid] = useState('');
  const id = useId();
  if (address === '') return null;
  const letter = letterOn(about, appVersion());
  const copy = async (what: string, text: string) => {
    const isCopied = copyNow(text) || (await copyLater(text));
    setSaid('');
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
    setSaid(
      isCopied
        ? `The ${what} is copied.`
        : `This browser did not let Tradeoff copy the ${what}. Select it here and copy it by hand.`,
    );
  };
  return (
    <details class="report">
      <summary class="ask">
        Report a problem<span class="unseen"> with {about ? nameOf(about) : 'the app'}</span>
      </summary>
      {/* It takes the focus when its text is clicked, or Enter would be the card's and lead on. */}
      <div class="letter" tabIndex={-1}>
        <p>
          This opens an email in your mail program: write what is wrong or unclear, and send it.
          Whoever reads it sees your mail address, but nothing about your answers or your progress.
        </p>
        <p>
          <a class="button" href={mailLink(address, letter)}>
            Open the email
          </a>
        </p>
        <label for={id}>
          If nothing opens, write to <strong>{address}</strong> from where you read your mail, with
          this text:
        </label>
        <textarea id={id} readOnly rows={5} value={letter.text} />
        <p class="copies">
          <button type="button" class="button" onClick={() => void copy('address', address)}>
            Copy the address
          </button>
          <button type="button" class="button" onClick={() => void copy('text', letter.text)}>
            Copy the text
          </button>
        </p>
        <p role="status">{said}</p>
      </div>
    </details>
  );
}
