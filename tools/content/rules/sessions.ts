import type { Session } from '../../../content/schema/index.ts';
import { type Content, type Problem, type Rule, problem } from '../content.ts';

/** Where each episode stands in the course, and its unit. */
function placesIn({ items }: Content) {
  const inOrder = items.episodes
    .map(({ value }) => value)
    .sort((a, b) => a.unit - b.unit || a.place - b.place);
  return new Map(inOrder.map(({ id, unit }, i) => [id, { place: i, unit }]));
}

/** Why a decision's ladder is not done at a place in the course; undefined if it is. */
function notDone({ items }: Content, places: ReturnType<typeof placesIn>) {
  return (decision: number, at: number): string | undefined => {
    const ladder = items.ladders.find(({ value }) => value.decision === decision)?.value;
    if (!ladder) return `decision ${decision} has no ladder yet`;
    const isBefore = (id: string) => (places.get(id)?.place ?? Infinity) <= at;
    const teaching = items.episodes.filter(({ value }) => value.ladder?.decision === decision);
    const taught = new Set(
      teaching.flatMap(({ value }) => (isBefore(value.id) ? (value.ladder?.steps ?? []) : [])),
    );
    const isDone =
      ladder.steps.every((_, i) => taught.has(i + 1)) &&
      teaching.every(({ value }) => isBefore(value.id));
    return isDone ? undefined : `the ladder of decision ${decision} isn't done by then`;
  };
}

/**
 * A session has its place: in the unit it names, about decisions whose ladders are done by then,
 * since a weak one comes back as a review the next day. The checkpoints come in their order.
 */
export const sessions: Rule = (content) => {
  const places = placesIn(content);
  const why = notDone(content, places);
  const known = new Set(content.items.decisions.map(({ value }) => value.number));
  // Before the first episode, where the mock review of week 0 is.
  const placeOf = ({ after }: Session) =>
    after === undefined ? { place: -1, unit: undefined } : places.get(after);

  const reviews = content.items.sessions.flatMap(({ file, value }) => {
    const place = placeOf(value)?.place;
    const { checkpoint } = value;
    return place === undefined || checkpoint === undefined ? [] : [{ file, checkpoint, place }];
  });

  return content.items.sessions.flatMap(({ file, value }): Problem[] => {
    const at = placeOf(value);
    if (!at) return [];
    const { unit, checkpoint } = value;
    const late = reviews.find(
      (other) =>
        checkpoint !== undefined && other.checkpoint < checkpoint && other.place >= at.place,
    );
    return [
      ...(unit !== undefined && at.unit !== undefined && unit !== at.unit
        ? [problem(file, 'unit', `the episode it follows is in unit ${at.unit}, not ${unit}`)]
        : []),
      ...(late
        ? [problem(file, 'after', `checkpoint ${late.checkpoint} is not before it: ${late.file}`)]
        : []),
      ...value.decisions.flatMap((decision, i) => {
        const reason = known.has(decision) ? why(decision, at.place) : undefined;
        return reason === undefined ? [] : [problem(file, `decisions[${i}]`, reason)];
      }),
    ];
  });
};
