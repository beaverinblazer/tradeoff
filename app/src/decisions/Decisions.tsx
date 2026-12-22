import type { Course } from '@tradeoff/content/schema';
import type { CourseContent } from '../course.ts';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { type LocalDay, localDay } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';
import { DecisionPage } from './DecisionPage.tsx';
import { type Listed, standingOf } from './standing.ts';
import './decisions.css';

interface DecisionsProps {
  content: CourseContent;
  history: History;
  today: LocalDay;
  /** The number of one decision, as the address has it; the list without it. */
  detail: string | undefined;
}

function UnitPart({ unit, listed }: { unit: Course['units'][number]; listed: readonly Listed[] }) {
  return (
    <section>
      <h2>
        Unit {unit.number}: {unit.title}
      </h2>
      <ul class="list">
        {listed.map(({ decision, isOpen }) => (
          <li key={decision.number}>
            <a href={`#/decisions/${decision.number}`} class={isOpen ? 'open' : 'later'}>
              <span>{decision.question}</span>
              <span class="state">{isOpen ? 'Open' : 'Later'}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function List({ course, listed }: { course: CourseContent['course']; listed: readonly Listed[] }) {
  const open = listed.filter(({ isOpen }) => isOpen).length;
  return (
    <>
      <h1>Decisions</h1>
      <p>
        {open === listed.length
          ? `All ${listed.length} are open.`
          : `${open} of ${listed.length} are open. The page of a decision opens when its last episode is done.`}
      </p>
      {course.units.map((unit) => {
        const own = listed.filter((one) => one.unit === unit);
        return own.length > 0 && <UnitPart key={unit.number} unit={unit} listed={own} />;
      })}
    </>
  );
}

/** The list of all decisions by unit, or the page of one. */
export function DecisionsView({ content, history, today, detail }: DecisionsProps) {
  const standing = standingOf(content, history, today);
  const { listed } = standing;
  if (listed.length === 0) {
    return (
      <>
        <h1>Decisions</h1>
        <p class="empty">There are no decisions here yet.</p>
      </>
    );
  }
  if (detail === undefined) return <List course={content.course} listed={listed} />;
  const one = listed.find(({ decision }) => String(decision.number) === detail);
  if (one) return <DecisionPage one={one} standing={standing} library={content} />;
  // A control is answered for in the same words as a number that no decision has.
  return (
    <>
      <p class="back">
        <a href="#/decisions">All decisions</a>
      </p>
      <h1>No such decision</h1>
      <p>The address names a decision that is not in the list.</p>
    </>
  );
}

export function Decisions({
  store,
  ...props
}: Pick<DecisionsProps, 'content' | 'detail'> & { store: ProgressStore }) {
  const { ready, history } = useProgress(store);
  return (
    <div class="decisions">
      {ready ? (
        <DecisionsView {...props} history={history} today={localDay(new Date())} />
      ) : (
        <>
          <h1>Decisions</h1>
          <p class="empty">Opening your progress…</p>
        </>
      )}
    </div>
  );
}
