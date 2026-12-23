// Where feedback is offered: a page under Help, and “Report a problem”, folded and quiet, on what a
// learner has answered. The form itself is loaded once somebody opens it.
import { type ComponentType, createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import { Nowhere } from '../Nowhere.tsx';
import { PageHead } from '../look/Head.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import { type About, lineOn } from './message.ts';
import type { Send } from './send.ts';
import './offer.css';

/** What takes a message; while there is none, nothing about feedback is shown. */
export const FeedbackTo = createContext<Send | undefined>(undefined);

interface FormProps {
  about: About | undefined;
}

function LaterForm({ about }: FormProps) {
  const [form, setForm] = useState<{ Form: ComponentType<FormProps> } | 'failed'>();
  useEffect(() => {
    if (form !== undefined) return;
    import('./FeedbackForm.tsx').then(
      ({ FeedbackForm }) => {
        setForm({ Form: FeedbackForm });
      },
      () => {
        setForm('failed');
      },
    );
  }, [form]);
  if (form === undefined) return <p role="status">Loading…</p>;
  if (form !== 'failed') return <form.Form about={about} />;
  return (
    <>
      <p role="status">The form could not be loaded. Are you offline?</p>
      <p>
        <button
          type="button"
          class="button"
          onClick={() => {
            setForm(undefined);
          }}
        >
          Try again
        </button>
      </p>
    </>
  );
}

/** To tell one from another on a page with several; a test has one, and its title is a whole text. */
const nameOf = ({ kind, title }: About) =>
  title === undefined || kind === 'test card' ? `this ${kind}` : `the ${kind} “${title}”`;

/** Anew for each thing it is about: words written about one must not go out as about the next. */
export const ReportProblem = ({ about }: FormProps) =>
  useContext(FeedbackTo) === undefined ? null : <Folded key={lineOn(about)} about={about} />;

function Folded({ about }: FormProps) {
  const [wasOpened, setWasOpened] = useState(false);
  return (
    <details
      class="report"
      onToggle={({ currentTarget }) => {
        if (currentTarget.open) setWasOpened(true);
      }}
    >
      <summary class="ask">
        Report a problem<span class="unseen"> with {about ? nameOf(about) : 'the app'}</span>
      </summary>
      {/* It takes the focus when its text is clicked, or Enter would be the card's and lead on. */}
      {wasOpened && (
        <div class="inside" tabIndex={-1}>
          <LaterForm about={about} />
        </div>
      )}
    </details>
  );
}

/** The page under Help. */
export function GiveFeedback() {
  if (useContext(FeedbackTo) === undefined) return <Nowhere />;
  return (
    <>
      <PageHead title="Give feedback" back={{ href: '#/help', name: 'Help' }} />
      <LaterForm about={undefined} />
    </>
  );
}

/** Its place on Help. */
export function TellUs() {
  if (useContext(FeedbackTo) === undefined) return null;
  return (
    <section>
      <h2>Tell us</h2>
      <Rows>
        <Row
          icon="chat"
          title="Give feedback"
          about="A problem, an idea or a question"
          href="#/feedback"
        />
      </Rows>
    </section>
  );
}
