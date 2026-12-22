// What each item refers to, in one list, so that a rule about references covers every kind.
import type { Citation } from '../../content/schema/index.ts';
import type { Content, Item } from './content.ts';

export type Target =
  | { kind: 'decision' | 'ladder' | 'unit'; id: number }
  | { kind: 'note' | 'source' | 'scenario' | 'diagram' | 'domain' | 'episode'; id: string };

/** A reference in an item, and the unit or subject the item belongs to. */
export interface Link {
  file: string;
  at: string;
  to: Target;
}

const cited = (citations: readonly Citation[], at: string) =>
  citations.map((citation, i) => ({
    at: `${at}[${i}].source`,
    to: { kind: 'source', id: citation.source } as const,
  }));

type Found = Omit<Link, 'file'>;
const linksOf = <T>(items: readonly Item<T>[], find: (value: T) => Found[]): Link[] =>
  items.flatMap(({ file, value }) => find(value).map((link) => ({ file, ...link })));

const decisionsAt = (numbers: readonly number[]) =>
  numbers.map((id, i) => ({ at: `decisions[${i}]`, to: { kind: 'decision', id } as const }));

export function links({ course, items }: Content): Link[] {
  return [
    ...linksOf([course], ({ tests }) =>
      (['weekZero', 'final'] as const).flatMap((test) =>
        tests[test].map((id, i) => ({
          at: `tests.${test}[${i}]`,
          to: { kind: 'scenario', id } as const,
        })),
      ),
    ),
    ...linksOf(items.decisions, (decision) => [
      { at: 'unit', to: { kind: 'unit', id: decision.unit } },
      ...decision.confusedWith.map((other, i) => ({
        at: `confusedWith[${i}].decision`,
        to: { kind: 'decision', id: other.decision } as const,
      })),
      ...cited(decision.sources, 'sources'),
    ]),
    ...linksOf(items.notes, (note) => [
      ...decisionsAt(note.decisions),
      ...cited(note.sources, 'sources'),
    ]),
    ...linksOf(items.ladders, (ladder) => [
      { at: 'decision', to: { kind: 'decision', id: ladder.decision } },
      ...cited(ladder.sources, 'sources'),
    ]),
    ...linksOf(items.scenarios, (scenario) => [
      scenario.card === 'note'
        ? { at: 'note', to: { kind: 'note', id: scenario.note } }
        : { at: 'decision', to: { kind: 'decision', id: scenario.decision } },
      ...(scenario.card === 'compare'
        ? scenario.cases.map((one, i) => ({
            at: `cases[${i}].domain`,
            to: { kind: 'domain', id: one.domain } as const,
          }))
        : [{ at: 'domain', to: { kind: 'domain', id: scenario.domain } as const }]),
      ...cited(scenario.key.sources, 'key.sources'),
    ]),
    ...linksOf(items.episodes, (episode) => [
      { at: 'unit', to: { kind: 'unit', id: episode.unit } },
      ...(episode.diagram
        ? [{ at: 'diagram.id', to: { kind: 'diagram', id: episode.diagram.id } as const }]
        : []),
      ...(episode.ladder
        ? [{ at: 'ladder.decision', to: { kind: 'ladder', id: episode.ladder.decision } as const }]
        : []),
      ...episode.notes.map((id, i) => ({
        at: `notes[${i}]`,
        to: { kind: 'note', id } as const,
      })),
      ...(episode.exercise.kind === 'outage'
        ? [
            {
              at: 'exercise.postmortem',
              to: { kind: 'source', id: episode.exercise.postmortem } as const,
            },
          ]
        : []),
    ]),
    ...linksOf(items.sessions, (session) => [
      ...(session.unit === undefined
        ? []
        : [{ at: 'unit', to: { kind: 'unit', id: session.unit } as const }]),
      ...(session.after === undefined
        ? []
        : [{ at: 'after', to: { kind: 'episode', id: session.after } as const }]),
      ...decisionsAt(session.decisions),
    ]),
  ];
}
