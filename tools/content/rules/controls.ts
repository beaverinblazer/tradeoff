import { type Content, type Rule, problem } from '../content.ts';
import { type Target, links } from '../links.ts';

const CONTROLS = 5;

/** What belongs to the closing unit: the files, and the decisions and notes others could name. */
export function closingUnit({ course, items }: Content) {
  const unit = course.value.units.at(-1)?.number;
  const decisions = new Set(
    items.decisions.filter(({ value }) => value.unit === unit).map(({ value }) => value.number),
  );
  // A note is the closing unit's when every decision it serves is.
  const ownNotes = items.notes.filter(
    ({ value }) => value.decisions.length > 0 && value.decisions.every((n) => decisions.has(n)),
  );
  const notes = new Set(ownNotes.map(({ value }) => value.id));
  const files = new Set(
    [
      ...items.decisions.filter(({ value }) => decisions.has(value.number)),
      ...ownNotes,
      ...items.ladders.filter(({ value }) => decisions.has(value.decision)),
      ...items.scenarios.filter(({ value }) =>
        value.card === 'note' ? notes.has(value.note) : decisions.has(value.decision),
      ),
      ...items.episodes.filter(({ value }) => value.unit === unit),
      ...items.sessions.filter(({ value }) => value.unit === unit),
    ].map(({ file }) => file),
  );
  const holds = ({ kind, id }: Target) =>
    kind === 'decision' || kind === 'ladder' ? decisions.has(id) : kind === 'note' && notes.has(id);
  return { decisions, files, holds };
}

/**
 * The closing unit's decisions are the controls: tested in week 0 and at the end, untaught until
 * then. Only the tests and the closing unit's own content may refer to them.
 */
export const controls: Rule = (content) => {
  const { decisions, files, holds } = closingUnit(content);
  const count =
    decisions.size === CONTROLS
      ? []
      : [
          problem(
            content.course.file,
            'units',
            `the closing unit must hold exactly ${CONTROLS} decisions, the controls; it has ${decisions.size}`,
          ),
        ];
  // course.json refers to scenarios only, for the tests, so it is never among these.
  const taught = links(content)
    .filter(({ file, to }) => !files.has(file) && holds(to))
    .map(({ file, at, to }) =>
      problem(
        file,
        at,
        `${to.kind} ${to.id} belongs to the control decisions: only the tests and the closing unit may refer to it`,
      ),
    );
  return [...count, ...taught];
};
