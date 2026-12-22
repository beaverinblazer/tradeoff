// The small drawings on a diagram: a box's kind, an arrow's head, the sign of a mark.
import { type Point } from './layout.ts';
import type { BoxKind, Mark } from './words.ts';

/** One line drawing per kind of box, 16 by 16. */
const ICONS: Readonly<Record<BoxKind, string>> = {
  client: 'M5 1.5h6a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM7 12h2',
  service: 'M8 1.5l5.6 3.25v6.5L8 14.5l-5.6-3.25v-6.5z',
  store:
    'M2.5 4c0-1.4 2.5-2.2 5.5-2.2s5.5.8 5.5 2.2v8c0 1.4-2.5 2.2-5.5 2.2S2.5 13.4 2.5 12zM2.5 4c0 1.4 2.5 2.2 5.5 2.2s5.5-.8 5.5-2.2',
  cache: 'M9 1.5L3 9h4.5L7 14.5 13 7H8.5z',
  queue: 'M1.5 4.5h13v7h-13zM5.8 4.5v7M10.2 4.5v7',
  external: 'M7 3H2.5v10.5H13V9M9.5 1.5h5v5M14.5 1.5L8 8',
  model:
    'M8 1.5c.6 4 2.5 5.9 6.5 6.5-4 .6-5.9 2.5-6.5 6.5-.6-4-2.5-5.9-6.5-6.5 4-.6 5.9-2.5 6.5-6.5z',
};

export function Icon({ kind, x, y }: { kind: BoxKind } & Point) {
  return <path class="icon" data-kind={kind} d={ICONS[kind]} transform={`translate(${x} ${y})`} />;
}

/** `open` is a part that can be chosen and is not: an empty ring. */
export type Sign = Mark | 'open';

const SIGNS: Readonly<Record<Sign, string>> = {
  open: '',
  selected: 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0z',
  right: 'M-4 .5l2.8 2.8L4.2-3',
  wrong: 'M-3.2-3.2l6.4 6.4M3.2-3.2l-6.4 6.4',
};

export function MarkSign({ sign, x, y }: { sign: Sign } & Point) {
  return (
    <g class="sign" data-sign={sign} transform={`translate(${x} ${y})`}>
      <circle r="9" />
      <path d={SIGNS[sign]} />
    </g>
  );
}

const CORNER = 8;
const HEAD = 8;

/** From `from` towards `to`, so far. */
function towards(from: Point, to: Point, far: number): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const part = Math.min(1, far / length);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/** An arrow's line, its bends rounded. */
export function lineOf(points: readonly Point[]): string {
  return points
    .map((at, i) => {
      const before = points[i - 1];
      const after = points[i + 1];
      if (!before) return `M${at.x} ${at.y}`;
      if (!after) return `L${at.x} ${at.y}`;
      const [enter, leave] = [towards(at, before, CORNER), towards(at, after, CORNER)];
      return `L${enter.x} ${enter.y}Q${at.x} ${at.y} ${leave.x} ${leave.y}`;
    })
    .join('');
}

/** An arrow's head, at the end of its line. */
export function headOf(points: readonly Point[]): string {
  const tip = points.at(-1) ?? { x: 0, y: 0 };
  const back = towards(tip, points.at(-2) ?? tip, HEAD);
  const [x, y] = [(tip.y - back.y) / 2, (back.x - tip.x) / 2];
  return `M${back.x + x} ${back.y + y}L${tip.x} ${tip.y}L${back.x - x} ${back.y - y}`;
}
