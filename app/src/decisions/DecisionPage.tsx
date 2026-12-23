// The page a learner comes back to: one decision, whole once it is open.
import type { Citation, Decision, Note } from '@tradeoff/content/schema';
import type { ComponentChildren } from 'preact';
import { type Library, sourcesOf } from '../cards/library.ts';
import { Icon } from '../look/Icon.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import { WhenOffline } from '../offline/WhenOffline.tsx';
import { dayInWords } from '../progress/words.ts';
import { ReportProblem } from '../report/ReportProblem.tsx';
import { type Listed, type Standing, whenItComes } from './standing.ts';

interface PartProps {
  title: string;
  /** What it is, for its look. */
  kind?: string;
  children: ComponentChildren;
}

function Part({ title, kind, children }: PartProps) {
  return (
    <section {...(kind === undefined ? {} : { class: kind })}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const Points = ({ points }: { points: readonly string[] }) => (
  <ul class="points">
    {points.map((point) => (
      <li key={point}>{point}</li>
    ))}
  </ul>
);

const nameOf = ({ id, name }: Decision['options'][number]) => `${id}. ${name}`;

function Options({ options }: Pick<Decision, 'options'>) {
  return (
    <div class="options">
      {options.map((option) => (
        <div key={option.id} class="option panel">
          <h3>{nameOf(option)}</h3>
          <dl>
            <div>
              <dt>Wins when</dt>
              <dd>{option.winsWhen}</dd>
            </div>
            <div>
              <dt>What it costs</dt>
              <dd>{option.costs}</dd>
            </div>
          </dl>
        </div>
      ))}
    </div>
  );
}

/**
 * The options against the dimensions. On a narrow screen each dimension becomes a block with the
 * options under each other, and then every value has its option's name beside it. The roles are
 * written out because a table that is laid out as blocks loses its own.
 */
function SideBySide({ options, dimensions }: Pick<Decision, 'options' | 'dimensions'>) {
  return (
    <table
      role="table"
      aria-label="The options side by side"
      style={{ '--columns': options.length + 1 }}
    >
      <thead role="rowgroup">
        <tr role="row">
          <td role="cell" />
          {options.map((option) => (
            <th key={option.id} role="columnheader" scope="col">
              {nameOf(option)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {dimensions.map(({ name, values }) => (
          <tr key={name} role="row">
            <th role="rowheader" scope="row">
              {name}
            </th>
            {options.map((option) => (
              <td key={option.id} role="cell">
                <span class="which" aria-hidden="true">
                  {nameOf(option)}
                </span>
                <span>{values[option.id]}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Lens({ lens }: Pick<Decision, 'lens'>) {
  return (
    <Part title="When you review someone’s design" kind="lens">
      <h3>Ask</h3>
      <Points points={lens.questions} />
      <h3>Warning signs</h3>
      <Points points={lens.warningSigns} />
      <h3>What a strong answer sounds like</h3>
      <p>{lens.strongAnswer}</p>
    </Part>
  );
}

/** Another decision not open yet says only its name and when it comes. */
function ConfusedWith({ others }: { others: readonly { one: Listed; why: string }[] }) {
  return (
    <Rows>
      {others.map(({ one, why }) => (
        <Row
          key={one.decision.number}
          icon={one.isOpen ? 'decisions' : 'lock'}
          title={one.decision.question}
          about={one.isOpen ? why : whenItComes(one)}
          href={`#/decisions/${one.decision.number}`}
        />
      ))}
    </Rows>
  );
}

/** Each source once, with everything it is cited for. */
function Sources({ citations, library }: { citations: readonly Citation[]; library: Library }) {
  return (
    <>
      <ul class="sources">
        {sourcesOf(citations, library).map(({ id, title, url }) => (
          <li key={id}>
            <a href={url} target="_blank" rel="noreferrer">
              <span>
                {title}
                <span class="unseen"> (opens in a new tab)</span>
              </span>
            </a>
            <p>
              {citations
                .filter(({ source }) => source === id)
                .map((citation) => citation.for)
                .join('; ')}
            </p>
          </li>
        ))}
      </ul>
      <WhenOffline>These pages open once you have a connection.</WhenOffline>
    </>
  );
}

const Checked = ({ day }: { day: string | undefined }) =>
  day === undefined ? null : (
    <p class="aside">This changes fast. Last checked on {dayInWords(day)}.</p>
  );

/** The chapters to read in the book, as a pointer only. */
const Chapters = ({ ddia }: { ddia: readonly number[] | undefined }) =>
  ddia === undefined ? null : (
    <p class="aside">
      To read more: <cite>Designing Data-Intensive Applications</cite>, 2nd edition,{' '}
      {ddia.length === 1 ? 'chapter' : 'chapters'} {ddia.join(', ')}.
    </p>
  );

/** Folded: the page is to look things up in, and a note is read when its fact is needed. */
function NoteView({ note, library }: { note: Note; library: Library }) {
  return (
    <details class="panel">
      <summary>
        {note.title} <Icon name="next" size={20} />
      </summary>
      <p class="lines">{note.text}</p>
      <Checked day={note.checked} />
      <Sources citations={note.sources} library={library} />
      <Chapters ddia={note.ddia} />
      <ReportProblem about={{ kind: 'note', id: note.id, title: note.title }} />
    </details>
  );
}

function Whole({
  decision,
  standing,
  library,
}: {
  decision: Decision;
  standing: Standing;
  library: Library;
}) {
  const { listed, noteState } = standing;
  // What may not be named yet is not listed, so it is left out here too.
  const others = decision.confusedWith.flatMap(({ decision: number, why }) => {
    const one = listed.find((other) => other.decision.number === number);
    return one ? [{ one, why }] : [];
  });
  const notes = library.notes.filter((note) => note.decisions.includes(decision.number));
  const met = notes.filter((note) => noteState(note) === 'met');
  const later = notes.filter((note) => noteState(note) === 'later');
  return (
    <>
      <Checked day={decision.checked} />
      <Part title="The options" kind="wide">
        <Options options={decision.options} />
      </Part>
      {decision.contested && (
        <div class="contested">
          <h2>Experts split on this one</h2>
          <p>{decision.contested.why}</p>
        </div>
      )}
      <Part title="What decides">
        <Points points={decision.whatDecides} />
      </Part>
      <Part title="What flips the choice">
        <Points points={decision.whatFlips} />
      </Part>
      {decision.keepInMind.length > 0 && (
        <Part title="Keep in mind, whichever wins">
          <Points points={decision.keepInMind} />
        </Part>
      )}
      <Part title="Side by side" kind="wide">
        <SideBySide options={decision.options} dimensions={decision.dimensions} />
      </Part>
      <Lens lens={decision.lens} />
      {others.length > 0 && (
        <Part title="Easily confused with">
          <ConfusedWith others={others} />
        </Part>
      )}
      {met.length + later.length > 0 && (
        <Part title="Concept notes">
          {met.map((note) => (
            <NoteView key={note.id} note={note} library={library} />
          ))}
          {later.length > 0 && (
            <p class="aside">
              Coming in later episodes: {later.map(({ title }) => title).join('; ')}.
            </p>
          )}
        </Part>
      )}
      <Part title={decision.sources.length === 1 ? 'Source' : 'Sources'}>
        <Sources citations={decision.sources} library={library} />
        <Chapters ddia={decision.ddia} />
      </Part>
    </>
  );
}

export const BackToAll = () => (
  <p class="back">
    <a href="#/decisions">
      <Icon name="back" size={20} /> All decisions
    </a>
  </p>
);

export function DecisionPage({
  one,
  standing,
  library,
}: {
  one: Listed;
  standing: Standing;
  library: Library;
}) {
  const { decision, unit, isOpen } = one;
  return (
    <>
      <BackToAll />
      <h1>{decision.question}</h1>
      {isOpen ? (
        <>
          <p class="aside">
            Unit {unit.number}: {unit.title}
          </p>
          <Whole decision={decision} standing={standing} library={library} />
        </>
      ) : (
        <>
          <p>{whenItComes(one)}</p>
          <p class="aside">
            Its page opens then: the options would give away the answers of its episodes.
          </p>
        </>
      )}
      <ReportProblem about={{ kind: 'decision', id: decision.number, title: decision.question }} />
    </>
  );
}
