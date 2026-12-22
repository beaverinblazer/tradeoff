import { type Rule, problem } from '../content.ts';
import { closingUnit } from './controls.ts';

/**
 * The two tests compare what the course taught with the controls, so they need both. The closing
 * unit teaches the controls, so once it has an episode there must be a final test before it.
 */
export const tests: Rule = (content) => {
  const { course, items } = content;
  const { weekZero, final } = course.value.tests;
  const { decisions } = closingUnit(content);
  const closing = course.value.units.at(-1)?.number;

  const tested = new Set(
    items.scenarios.flatMap(({ value }) =>
      value.card !== 'note' && weekZero.includes(value.id) ? [value.decision] : [],
    ),
  );
  const isAsked = weekZero.length > 0;
  const missing = isAsked ? [...decisions].filter((number) => !tested.has(number)) : [];
  const hasTaught = [...tested].some((number) => !decisions.has(number));
  const needsFinal = items.episodes.some(({ value }) => value.unit === closing);
  const at = (test: string, reason: string) => problem(course.file, `tests.${test}`, reason);
  return [
    ...missing.map((number) => at('weekZero', `asks nothing about control decision ${number}`)),
    ...(isAsked && !hasTaught ? [at('weekZero', 'asks nothing about a taught decision')] : []),
    ...(needsFinal && final.length === 0
      ? [at('final', 'is empty, and the closing unit teaches the controls after it')]
      : []),
  ];
};
