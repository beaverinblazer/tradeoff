// "Report a problem": folded and quiet, it leads to an email that the learner sends themselves. The
// app sends nothing, and there is nothing about the learner in it.
import { createContext } from 'preact';
import { useContext, useId, useState } from 'preact/hooks';
import { appVersion } from '../offline/updates.ts';
import { copyLater, copyNow } from '../sessions/clipboard.ts';
import { type Reported, letterOn, mailLink } from './report.ts';
import './report.css';

/** The address reports go to; while it is empty, nothing here is shown. */
export const ReportTo = createContext('');

/** What it is about, to tell one from another on a page with several. */
const nameOf = ({ kind, title }: Reported) =>
  title === undefined ? `this ${kind}` : `the ${kind} “${title}”`;

export function ReportProblem({ about }: { about: Reported | undefined }) {
  const address = useContext(ReportTo);
  const [said, setSaid] = useState('');
  const id = useId();
  if (address === '') return null;
  const letter = letterOn(about, appVersion());
  const copy = async (what: string, text: string) => {
    const isCopied = copyNow(text) || (await copyLater(text));
    setSaid(
      isCopied
        ? `The ${what} is copied.`
        : `This browser did not let Tradeoff copy the ${what}. Select it here and copy it by hand.`,
    );
  };
  return (
    <details class="report">
      <summary>
        Report a problem<span class="unseen"> with {about ? nameOf(about) : 'the app'}</span>
      </summary>
      <p>
        This opens an email in your mail program. Write what is wrong or unclear, and send it
        yourself. Whoever reads it sees your mail address. It says what it is about and the app’s
        version, and nothing about your answers or your progress.
      </p>
      <p>
        <a class="button" href={mailLink(address, letter)}>
          Open the email
        </a>
      </p>
      <p>
        If nothing opens, write to <strong>{address}</strong> from where you read your mail, with
        this text:
      </p>
      <label for={id}>The text of the email</label>
      <textarea id={id} readOnly rows={6} value={letter.text} />
      <p class="copies">
        <button type="button" class="button" onClick={() => void copy('address', address)}>
          Copy the address
        </button>
        <button type="button" class="button" onClick={() => void copy('text', letter.text)}>
          Copy the text
        </button>
      </p>
      <p role="status">{said}</p>
    </details>
  );
}
