import type { Course } from '@tradeoff/content/schema';
import type { Content } from '../content/content.ts';
import { useToday } from '../day/useDay.ts';
import { PageHead } from '../look/Head.tsx';
import { Icon } from '../look/Icon.tsx';
import { Meter, shareOf } from '../look/Meter.tsx';
import { Row, Rows } from '../look/Rows.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import type { LocalDay } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';
import { useMissing } from '../title.ts';
import { BackToAll, DecisionPage } from './DecisionPage.tsx';
import { type Listed, standingOf } from './standing.ts';
import './decisions.css';

interface DecisionsProps {
  content: Content;
  history: History;
  today: LocalDay;
  /** The number of one decision, as the address has it; the list without it. */
  detail: string | undefined;
}

/** The units the learner folded or unfolded, by number: kept while they visit a page and come back. */
const byHand = new Map<number, boolean>();

/** Folded, so that the whole course fits on a screen or two and any unit is one press away. */
function UnitPart({
  unit,
  listed,
  isUnfolded,
}: {
  unit: Course['units'][number];
  listed: readonly Listed[];
  isUnfolded: boolean;
}) {
  const open = listed.filter(({ isOpen }) => isOpen).length;
  return (
    <details
      class="unit panel"
      open={byHand.get(unit.number) ?? isUnfolded}
      onToggle={({ currentTarget }) => {
        if (currentTarget.open !== isUnfolded) byHand.set(unit.number, currentTarget.open);
        else byHand.delete(unit.number);
      }}
    >
      <summary>
        <h2>
          Unit {unit.number}: {unit.title}
        </h2>{' '}
        <span class="state">
          {open} of {listed.length} open
        </span>{' '}
        <Icon name="next" size={20} />
      </summary>
      <Rows>
        {listed.map(({ decision, isOpen }) => (
          <Row
            key={decision.number}
            icon={isOpen ? 'decisions' : 'lock'}
            title={decision.question}
            end={isOpen ? 'Open' : 'Later'}
            href={`#/decisions/${decision.number}`}
          />
        ))}
      </Rows>
    </details>
  );
}

function List({ course, listed }: { course: Content['course']; listed: readonly Listed[] }) {
  const open = listed.filter(({ isOpen }) => isOpen).length;
  // Where the learner is: the first unit with something still to open.
  const current = listed.find(({ isOpen }) => !isOpen)?.unit;
  return (
    <>
      <PageHead title="Decisions" />
      <Meter percent={shareOf(open, listed.length)} isWhole={open === listed.length} />
      <p>
        {open === listed.length
          ? `All ${listed.length} are open.`
          : `${open} of ${listed.length} are open. The page of a decision opens when its last episode is done.`}
      </p>
      {course.units.map((unit) => {
        const own = listed.filter((one) => one.unit === unit);
        return (
          own.length > 0 && (
            <UnitPart key={unit.number} unit={unit} listed={own} isUnfolded={unit === current} />
          )
        );
      })}
    </>
  );
}

function Unknown() {
  useMissing('No such decision');
  return (
    <>
      <BackToAll />
      <h1>No such decision</h1>
      <p>The address names a decision that is not in the list.</p>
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
        <PageHead title="Decisions" />
        <p class="empty">There are no decisions here yet.</p>
      </>
    );
  }
  if (detail === undefined) return <List course={content.course} listed={listed} />;
  const one = listed.find(({ decision }) => String(decision.number) === detail);
  if (one) return <DecisionPage one={one} standing={standing} library={content} />;
  // A control is answered for in the same words as a number that no decision has.
  return <Unknown />;
}

export function Decisions({
  store,
  ...props
}: Pick<DecisionsProps, 'content' | 'detail'> & { store: ProgressStore }) {
  const { ready, history } = useProgress(store);
  const [today] = useToday();
  return (
    <div class="decisions wide">
      {ready ? (
        <DecisionsView {...props} history={history} today={today} />
      ) : (
        <>
          <PageHead title="Decisions" />
          <p class="empty">Opening your progress…</p>
        </>
      )}
    </div>
  );
}
