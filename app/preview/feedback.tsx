// The form for feedback, with a choice of answers from the stand-in and what it was sent; not part
// of the build.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { FeedbackTo } from '../src/feedback/Feedback.tsx';
import { FeedbackForm } from '../src/feedback/FeedbackForm.tsx';
import type { About } from '../src/feedback/message.ts';
import { sendHere } from './send.ts';
import '../src/tokens.css';
import '../src/app.css';

const REPLIES = ['', 'tooMany', 'notInstalled', 'noIssue', 'crashed', 'tooLarge', 'strange'];
const NOTHING = ['gone', 'none'];
const card: About = { kind: 'card', id: 'fixture-fork', title: 'FIXTURE' };

function Preview() {
  const [reply, setReply] = useState('');
  const [isOnCard, setIsOnCard] = useState(false);
  const [sent, setSent] = useState('nothing yet');
  const look = async () => {
    const text = await (await fetch('/preview/service')).text();
    setSent(
      JSON.stringify(JSON.parse(text), undefined, 2).replaceAll(/(base64,.{20})[^"]*/g, '$1…'),
    );
  };
  return (
    <main class="screen">
      <h1>Give feedback</h1>
      <FeedbackTo.Provider value={sendHere(reply, reply === 'none' ? () => 3000 : undefined)}>
        <FeedbackForm about={isOnCard ? card : undefined} />
      </FeedbackTo.Provider>
      <hr />
      <p>
        <label>
          The answer:{' '}
          <select
            value={reply}
            onChange={({ currentTarget }) => {
              setReply(currentTarget.value);
            }}
          >
            {[...REPLIES, ...NOTHING].map((one) => (
              <option key={one} value={one}>
                {one || 'as the message deserves'}
              </option>
            ))}
          </select>
        </label>{' '}
        <label>
          <input
            type="checkbox"
            checked={isOnCard}
            onChange={() => {
              setIsOnCard(!isOnCard);
            }}
          />{' '}
          about a card
        </label>{' '}
        <button type="button" onClick={() => void look()}>
          What was sent
        </button>
      </p>
      <pre style="overflow: auto">{sent}</pre>
    </main>
  );
}

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
render(<Preview />, root);
