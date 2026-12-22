// Where everything on a diagram goes: a pure function of the diagram, the step and the width.
import { type Diagram, partsAt } from '@tradeoff/content/schema';
import {
  type Arrow,
  type Axis,
  BOX_SIDES,
  type Box,
  type Grid,
  LABEL,
  type Stretch,
  TOUCH,
  type Way,
  across,
  gridFor,
  shift,
  sum,
  through,
} from './grid.ts';
import { type Cell, boxCell } from './route.ts';
import { longestWord, widthOf, wrap } from './text.ts';

export { LABEL, TOUCH } from './grid.ts';

/** What a diagram has on a phone 360px wide: that, less the screen's sides. */
export const PHONE = 328;

export interface Point {
  x: number;
  y: number;
}
/** A rectangle by its middle. */
export interface Area extends Point {
  width: number;
  height: number;
}
interface Placed extends Area {
  isNew: boolean;
  /** Its place on the grid: parts in one row share its y, even on different tracks. */
  cell: Cell;
}
export interface PlacedBox extends Placed {
  part: Box;
  lines: string[];
}
export interface PlacedArrow extends Placed {
  part: Arrow;
  points: Point[];
  /** Its label, if it has room; otherwise its number in the list under the diagram. */
  lines: string[];
  number?: number;
}
export interface Layout {
  width: number;
  height: number;
  /** Whether the content's grid is drawn on its side, its rows as columns. */
  turned: boolean;
  boxes: PlacedBox[];
  arrows: PlacedArrow[];
}

export const NOTE = { size: 13, line: 16 };
/** The top of a box, down to its label: the icon and the space around it. */
export const BOX_HEAD = 32;
const BOX_FOOT = 8;
const BOX_MAX = 160;
const WIDE_GAP = 96;
/** Room for the focus ring at the sides, and for the marks that stick out at the top. */
const MARGIN = { x: 4, y: 10 };
/** What of an arrow stays in sight, both sides of its label together: its head and some line. */
const VISIBLE_LINE = 32;
const BESIDE_LINE = 10;

type Labels = ReadonlyMap<string, string>;
const labelsOf = (parts: readonly { id: string; label?: string | undefined }[]): Labels =>
  new Map(parts.flatMap(({ id, label }) => (label === undefined ? [] : [[id, label] as const])));

/** Shares out the room that is left, evenly and in whole units, until each has what it wants. */
function grow(sizes: number[], wants: ReadonlyMap<number, number>, room: number): number {
  const missing = [...wants]
    .map(([i, want]) => ({ i, more: want - (sizes[i] ?? 0) }))
    .filter(({ more }) => more > 0)
    .sort((a, b) => a.more - b.more);
  missing.forEach(({ i, more }, done) => {
    const given = Math.min(more, Math.floor(room / (missing.length - done)));
    sizes[i] = (sizes[i] ?? 0) + given;
    room -= given;
  });
  return room;
}

/** What a label can't use of its spot, along an axis. */
function kept(grid: Grid, way: Way, axis: Axis): number {
  const run = through(way);
  const off = run[across[axis]];
  return (run[axis] ? VISIBLE_LINE : BESIDE_LINE) + (off ? 2 * Math.abs(shift(grid, off)) : 0);
}

/** The widths of the columns: room to spare goes to arrows' labels, then to boxes, then to gaps. */
function widthsOf(grid: Grid, boxLabels: Labels, notes: Labels, room: number): number[] {
  const widths = [...grid.widths];
  const forNotes = new Map<number, number>();
  for (const way of grid.ways) {
    const label = notes.get(way.route.id);
    if (label === undefined) continue;
    const { x } = way.route.spot;
    const want = Math.ceil(longestWord(label, NOTE.size) + kept(grid, way, 'x'));
    forNotes.set(x, Math.max(forNotes.get(x) ?? 0, want));
  }
  const oneLine = [...boxLabels.values()].map((text) => widthOf(text, LABEL.size) + 2 * BOX_SIDES);
  const forBox = Math.min(BOX_MAX, Math.ceil(Math.max(2 * TOUCH, ...oneLine)));
  const columns = widths.map((width, i) => ({ width, i }));
  const boxes = columns.filter(({ i }) => i % 2 === 1);
  const gaps = columns.filter(({ width, i }) => i % 2 === 0 && width >= TOUCH);

  let left = Math.max(0, Math.floor(room) - sum(widths));
  left = grow(widths, forNotes, left);
  left = grow(widths, new Map(boxes.map(({ i }) => [i, forBox])), left);
  grow(widths, new Map(gaps.map(({ i }) => [i, WIDE_GAP])), left);
  return widths;
}

/** The labels that have room at their arrow's spot, in lines; the rows grow to hold them. */
function placeNotes(grid: Grid, notes: Labels, widths: readonly number[], heights: number[]) {
  const placed = new Map<string, string[]>();
  for (const way of grid.ways) {
    const { id, spot } = way.route;
    const label = notes.get(id);
    const width = (widths[spot.x] ?? 0) - kept(grid, way, 'x');
    if (label === undefined || longestWord(label, NOTE.size) > width) continue;
    const lines = wrap(label, NOTE.size, width);
    placed.set(id, lines);
    const height = lines.length * NOTE.line + kept(grid, way, 'y');
    heights[spot.y] = Math.max(heights[spot.y] ?? 0, height);
  }
  return placed;
}

/** From cells to points, once every column and row has its size. */
interface Scale {
  size: (axis: Axis, i: number) => number;
  middle: (axis: Axis, i: number) => number;
  /** Where a stretch lies, on the axis it does not run along. */
  lies: (one: Stretch) => number;
}

function scaleOf(grid: Grid, widths: readonly number[], heights: readonly number[]): Scale {
  const sizes = { x: widths, y: heights };
  const size = (axis: Axis, i: number) => sizes[axis][i] ?? 0;
  const middle = (axis: Axis, i: number) =>
    MARGIN[axis] + sum(sizes[axis].slice(0, i)) + size(axis, i) / 2;
  return { size, middle, lies: (one) => middle(across[one.axis], one.line) + shift(grid, one) };
}

/** An arrow's corners: the edge of its first box, each bend, the edge of its last box. */
function pointsOf({ route, stretches }: Way, { size, middle, lies }: Scale): Point[] {
  const point = (axis: Axis, along: number, beside: number): Point =>
    axis === 'x' ? { x: along, y: beside } : { x: beside, y: along };
  const edge = (one: Stretch, box: Cell, next: Cell) => {
    const at = boxCell(box)[one.axis];
    const side = Math.sign(next[one.axis] - at);
    return point(one.axis, middle(one.axis, at) + (side * size(one.axis, at)) / 2, lies(one));
  };
  const [first, last] = [stretches[0], stretches.at(-1)];
  const [enter, leave] = [route.path[0], route.path.at(-1)];
  if (!first || !last || !enter || !leave) return [];
  const bends = stretches
    .slice(1)
    .map((one, i) => point(one.axis, lies(stretches[i] ?? one), lies(one)));
  return [edge(first, route.start, enter), ...bends, edge(last, route.end, leave)];
}

/** An arrow's spot, at least a finger wide and high, and as large as its label. */
function spotOf(way: Way, lines: readonly string[], { middle, lies }: Scale) {
  const run = through(way);
  const cell = way.route.spot;
  return {
    cell,
    x: run.y ? lies(run.y) : middle('x', cell.x),
    y: run.x ? lies(run.x) : middle('y', cell.y),
    width: Math.max(TOUCH, ...lines.map((line) => widthOf(line, NOTE.size) + 8)),
    height: Math.max(TOUCH, lines.length * NOTE.line + 8),
  };
}

export function layout(diagram: Diagram, step: number, room: number): Layout {
  const shown = new Set(partsAt(diagram, step));
  const boxes = diagram.boxes.filter((box) => shown.has(box.id));
  const arrows = diagram.arrows.filter((arrow) => shown.has(arrow.id));
  // When everything is new, saying so says nothing.
  const grew = [...boxes, ...arrows].some((part) => part.from < step);
  const isNew = (part: Box | Arrow) => grew && part.from === step;

  const free = room - 2 * MARGIN.x;
  const grid = gridFor(boxes, arrows, free);
  const [boxLabels, notes] = [labelsOf(boxes), labelsOf(arrows)];
  const widths = widthsOf(grid, boxLabels, notes, free);
  const cellOf = (id: string) => boxCell(grid.cells.get(id) ?? { x: 0, y: 0 });
  const linesOf = (id: string) =>
    wrap(boxLabels.get(id) ?? '', LABEL.size, (widths[cellOf(id).x] ?? 0) - BOX_SIDES);
  const heights = grid.heightsFor((id) => BOX_HEAD + BOX_FOOT + LABEL.line * linesOf(id).length);
  const placed = placeNotes(grid, notes, widths, heights);
  const scale = scaleOf(grid, widths, heights);

  let numbers = 0;
  const wayOf = new Map(grid.ways.map((way) => [way.route.id, way]));
  return {
    width: sum(widths) + 2 * MARGIN.x,
    height: sum(heights) + 2 * MARGIN.y,
    turned: grid.turned,
    boxes: boxes.map((part) => {
      const cell = cellOf(part.id);
      return {
        part,
        isNew: isNew(part),
        lines: linesOf(part.id),
        cell,
        x: scale.middle('x', cell.x),
        y: scale.middle('y', cell.y),
        width: scale.size('x', cell.x),
        height: scale.size('y', cell.y),
      };
    }),
    arrows: arrows.flatMap((part) => {
      const way = wayOf.get(part.id);
      if (!way) return [];
      const lines = placed.get(part.id) ?? [];
      const numbered = part.label !== undefined && lines.length === 0;
      return [
        {
          part,
          isNew: isNew(part),
          points: pointsOf(way, scale),
          lines,
          ...(numbered ? { number: (numbers += 1) } : {}),
          ...spotOf(way, lines, scale),
        },
      ];
    }),
  };
}
