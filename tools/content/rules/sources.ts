import type { Citation } from '../../../content/schema/index.ts';
import { type Rule, problem } from '../content.ts';

/** Claims rest on papers, documentation, postmortems and laws; an outage on its postmortem. */
export const sources: Rule = ({ items }) => {
  const kinds = new Map(items.sources.map(({ value }) => [value.id, value.kind]));
  const onEssays = (file: string, at: string, citations: readonly Citation[]) =>
    citations.every(({ source }) => kinds.get(source) === 'essay')
      ? [
          problem(
            file,
            at,
            'rests on essays alone: it needs a paper, documentation, a postmortem or a law',
          ),
        ]
      : [];
  return [
    ...[...items.decisions, ...items.notes, ...items.ladders].flatMap(({ file, value }) =>
      onEssays(file, 'sources', value.sources),
    ),
    ...items.scenarios.flatMap(({ file, value }) =>
      onEssays(file, 'key.sources', value.key.sources),
    ),
    ...items.episodes.flatMap(({ file, value: { exercise } }) => {
      const kind = exercise.kind === 'outage' ? kinds.get(exercise.postmortem) : undefined;
      return kind === undefined || kind === 'postmortem'
        ? []
        : [problem(file, 'exercise.postmortem', `must be a postmortem, not of the kind "${kind}"`)];
    }),
  ];
};
