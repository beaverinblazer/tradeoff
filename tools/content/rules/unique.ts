import { type Item, type Rule, problem } from '../content.ts';

/** Every item whose `key` an earlier item already has; an undefined key is not compared. */
function clashes<T>(items: readonly Item<T>[], at: string, key: (value: T) => string | undefined) {
  const first = new Map<string, string>();
  return items.flatMap(({ file, value }) => {
    const name = key(value);
    if (name === undefined) return [];
    const earlier = first.get(name);
    if (earlier !== undefined) return [problem(file, at, `${name} is already ${earlier}`)];
    first.set(name, file);
    return [];
  });
}

/** Numbers and places that only one item may have. Ids are file names, so they can't repeat. */
export const unique: Rule = ({ items }) => [
  ...clashes(items.decisions, 'number', (decision) => `decision ${decision.number}`),
  ...clashes(items.ladders, 'decision', (ladder) => `the ladder of decision ${ladder.decision}`),
  ...clashes(items.sessions, 'number', (session) => `session ${session.number}`),
  ...clashes(items.sessions, 'checkpoint', ({ checkpoint }) =>
    checkpoint === undefined ? undefined : `the mock review of checkpoint ${checkpoint}`,
  ),
  // A mock review is extra, so it may come after the boss fight that closes the same unit.
  ...clashes(items.sessions, 'after', ({ kind, after }) =>
    after === undefined || kind === 'mock-review' ? undefined : `the session after "${after}"`,
  ),
  // Writers work side by side, and each would name the same page after their own fashion.
  ...clashes(items.sources, 'url', ({ url }) => `the page ${url.replace(/\/$/, '')}`),
  ...clashes(items.episodes, 'place', ({ unit, place }) => `episode ${place} of unit ${unit}`),
];
