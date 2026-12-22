import { type Episode, partsAt, stepsOf } from '../../../content/schema/index.ts';
import { type Content, type Problem, type Rule, problem } from '../content.ts';
import { type Target, links } from '../links.ts';

/** Everything that can be referred to, by kind. */
function targets({ course, items }: Content): Record<Target['kind'], Set<number | string>> {
  return {
    unit: new Set(course.value.units.map((unit) => unit.number)),
    domain: new Set(course.value.domains.map((domain) => domain.id)),
    decision: new Set(items.decisions.map(({ value }) => value.number)),
    ladder: new Set(items.ladders.map(({ value }) => value.decision)),
    note: new Set(items.notes.map(({ value }) => value.id)),
    source: new Set(items.sources.map(({ value }) => value.id)),
    scenario: new Set(items.scenarios.map(({ value }) => value.id)),
    diagram: new Set(items.diagrams.map(({ value }) => value.id)),
    episode: new Set(items.episodes.map(({ value }) => value.id)),
  };
}

const named = ({ kind, id }: Target) =>
  kind === 'ladder' ? `ladder of decision ${id}` : `${kind} "${id}"`;

/** An answer, with its place. */
type Placed = [at: string, answer: string];

/** Every answer a key names. */
const answersOf = (key: { answer: string; accepted: { answer: string }[]; runs: string[] }) => [
  ['key.answer', key.answer] as Placed,
  ...key.accepted.map(({ answer }, i): Placed => [`key.accepted[${i}].answer`, answer]),
  ...key.runs.map((run, i): Placed => [`key.runs[${i}]`, run]),
];

/** An option named by a ladder or a scenario must be one its decision has. */
function unknownOptions({ items }: Content): Problem[] {
  const options = new Map(
    items.decisions.map(({ value }) => [value.number, value.options.map((o) => o.id as string)]),
  );
  const check = (file: string, decision: number, named: readonly Placed[]) =>
    named
      .filter(([, id]) => options.has(decision) && !options.get(decision)?.includes(id))
      .map(([at, id]) => problem(file, at, `decision ${decision} has no option ${id}`));

  return [
    ...items.ladders.flatMap(({ file, value }) =>
      check(
        file,
        value.decision,
        value.steps.map((step, i) => [`steps[${i}].best`, step.best]),
      ),
    ),
    ...items.scenarios.flatMap(({ file, value }) => {
      if (value.card === 'fork' || value.card === 'messy') {
        return check(file, value.decision, answersOf(value.key));
      }
      return value.card === 'shift' || value.card === 'price'
        ? check(file, value.decision, [['option', value.option]])
        : [];
    }),
  ];
}

/** The parts of the diagram an exercise's answers stand for. */
function tappedParts({ exercise }: Episode): Placed[] {
  if (exercise.kind === 'flaw') return answersOf(exercise.key);
  return exercise.kind === 'fork'
    ? exercise.choices.flatMap(({ part }, i): Placed[] =>
        part === undefined ? [] : [[`choices[${i}].part`, part]],
      )
    : [];
}

/** An episode's ladder steps and diagram parts must be there. */
function unknownSteps({ items }: Content): Problem[] {
  const steps = new Map(items.ladders.map(({ value }) => [value.decision, value.steps.length]));
  const diagrams = new Map(items.diagrams.map(({ value }) => [value.id, value]));
  return items.episodes.flatMap(({ file, value }) => {
    const { ladder, diagram } = value;
    const last = ladder && steps.get(ladder.decision);
    const missing = (ladder?.steps ?? []).filter((step) => last !== undefined && step > last);
    const problems = missing.map((step) =>
      problem(file, 'ladder.steps', `the ladder has ${last} steps, so no step ${step}`),
    );
    const drawn = diagram && diagrams.get(diagram.id);
    if (drawn && diagram.step > stepsOf(drawn)) {
      problems.push(
        problem(
          file,
          'diagram.step',
          `"${drawn.id}" has ${stepsOf(drawn)} steps, so no step ${diagram.step}`,
        ),
      );
    }
    const visible = drawn ? partsAt(drawn, diagram.step) : [];
    if (!diagram || drawn) {
      problems.push(
        ...tappedParts(value)
          .filter(([, part]) => !visible.includes(part))
          .map(([at, part]) =>
            problem(
              file,
              `exercise.${at}`,
              `"${part}" is not on the episode's diagram at its step`,
            ),
          ),
      );
    }
    return problems;
  });
}

/** Every reference leads somewhere: to an item, an option, a ladder step, a part of a diagram. */
export const references: Rule = (content) => {
  const known = targets(content);
  return [
    ...links(content)
      .filter(({ to }) => !known[to.kind].has(to.id))
      .map(({ file, at, to }) => problem(file, at, `there is no ${named(to)}`)),
    ...unknownOptions(content),
    ...unknownSteps(content),
  ];
};
