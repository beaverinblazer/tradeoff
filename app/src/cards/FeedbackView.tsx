// The part of a card that is read once it is answered.
import type { Source } from '@tradeoff/content/schema';
import type { ComponentChildren, RefObject } from 'preact';
import { WhenOffline } from '../offline/WhenOffline.tsx';
import { ReportProblem } from '../report/ReportProblem.tsx';
import type { Reported } from '../report/report.ts';
import { type Feedback, type Group, RESULT_WORDS, type Row } from './feedback.ts';
import { Sign } from './Sign.tsx';

function Rows({ rows }: { rows: readonly Row[] }) {
  return (
    <dl>
      {rows.map(({ label, text, sign, detail, isYours }) => (
        <div key={`${label} ${text}`}>
          <dt>
            {label}
            {isYours && (
              <>
                {/* Or a screen reader joins the two. */}
                <span class="unseen">. </span>
                <span class="yours">You picked this</span>
              </>
            )}
          </dt>
          <dd>
            {sign && <Sign result={sign} spoken />}
            <span>
              {text}
              {detail !== undefined && <span class="detail">{detail}</span>}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function GroupView({ title, rows, isFolded = false }: Group) {
  if (isFolded) {
    return (
      <details>
        <summary>{title}</summary>
        <Rows rows={rows} />
      </details>
    );
  }
  return (
    <div class="group">
      {title !== undefined && <h4>{title}</h4>}
      <Rows rows={rows} />
    </div>
  );
}

/** A day as "1 December 2026", the same wherever the learner is. */
const dayInWords = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

interface SourcesProps {
  sources: readonly Source[];
  title?: string | undefined;
  checked: string | undefined;
}

/** What a claim rests on, each opened in a new tab, and when fast-moving content was last checked. */
export function Sources({ sources, title, checked }: SourcesProps) {
  if (sources.length === 0) return null;
  return (
    <div class="sources">
      <h4>{title ?? (sources.length === 1 ? 'Source' : 'Sources')}</h4>
      <ul>
        {sources.map(({ id, title: name, url }) => (
          <li key={id}>
            <a href={url} target="_blank" rel="noreferrer">
              {name}
              <span class="unseen"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      <WhenOffline>These pages open once you have a connection.</WhenOffline>
      {checked !== undefined && <p class="hint">Last checked on {dayInWords(checked)}.</p>}
    </div>
  );
}

/** What there is to read about an answer, under whatever stands over it. */
export function FeedbackBody({ feedback }: { feedback: Omit<Feedback, 'result'> }) {
  const { contested, groups, sources, sourcesTitle, checked } = feedback;
  return (
    <>
      {contested !== undefined && (
        <div class="contested">
          <h4>Experts split on this one</h4>
          <p>{contested}</p>
        </div>
      )}
      {groups.map((group, i) => (
        <GroupView key={i} {...group} />
      ))}
      <Sources sources={sources} title={sourcesTitle} checked={checked} />
    </>
  );
}

interface EndProps {
  /** Takes the focus when the card is answered. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  onNext: () => void;
  /** What the learner can report here. */
  reported: Reported;
}

/** What every answered card has: a heading that takes the focus, the way on, and a way to report it. */
export function AnsweredCard({
  headingRef,
  heading,
  onNext,
  reported,
  children,
}: EndProps & { heading: ComponentChildren; children?: ComponentChildren }) {
  return (
    <div class="feedback">
      <h3 class="result" ref={headingRef} tabIndex={-1}>
        {heading}
      </h3>
      {children}
      <button type="button" class="button main next" onClick={onNext}>
        Next
        <kbd aria-hidden="true">Enter</kbd>
      </button>
      <ReportProblem about={reported} />
    </div>
  );
}

export function FeedbackView({
  feedback,
  children,
  ...end
}: EndProps & { feedback: Feedback; children?: ComponentChildren }) {
  const { result } = feedback;
  const heading = (
    <>
      <Sign result={result} />
      {RESULT_WORDS[result]}
    </>
  );
  return (
    <AnsweredCard {...end} heading={heading}>
      <FeedbackBody feedback={feedback} />
      {children}
    </AnsweredCard>
  );
}
