import { type Rule, problem } from '../content.ts';

/** A topic is taught as a decision, or as a concept note with practice of its own. */
export const practice: Rule = ({ items }) => {
  const practised = new Set(
    items.scenarios.flatMap(({ value }) => (value.card === 'note' ? [value.note] : [])),
  );
  return items.notes
    .filter(({ value }) => value.decisions.length === 0 && !practised.has(value.id))
    .map(({ file }) => problem(file, 'decisions', 'serves no decision, so it needs a note card'));
};
