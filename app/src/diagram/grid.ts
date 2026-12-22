// The diagram on its grid of cells, before anything has a size but the narrowest widths: which box
// stands where, which way each arrow runs, and on which track where several run side by side.
import type { Diagram } from '@tradeoff/content/schema';
import { type Cell, type Route, boxCell, related, routes } from './route.ts';
import { longestWord } from './text.ts';

export type Box = Diagram['boxes'][number];
export type Arrow = Diagram['arrows'][number];

/** A finger's size: the --touch token. */
export const TOUCH = 44;
export const LABEL = { size: 13, line: 17 };
/** What a label can't use of its box's width. */
export const BOX_SIDES = 8;
const BOX_MIN = 60;
const EMPTY_GAP = 24;
/** Between two arrows that run side by side. */
const TRACK = 10;

export type Axis = 'x' | 'y';
export const across = { x: 'y', y: 'x' } as const;

/** A straight stretch of an arrow: it runs along an axis, on a line of cells, from one to another. */
export interface Stretch {
  axis: Axis;
  line: number;
  from: number;
  to: number;
  track: number;
}

export interface Way {
  route: Route;
  stretches: Stretch[];
}

export interface Grid {
  /** Whether columns became rows. */
  turned: boolean;
  /** The cell of each box, by its id. */
  cells: Map<string, Cell>;
  ways: Way[];
  /** How many tracks a column (x) or row (y) of cells has, where it has more than one. */
  tracks: Record<Axis, Map<number, number>>;
  widths: number[];
  /** The least height of each row of cells, given what a box needs. */
  heightsFor: (box: (id: string) => number) => number[];
}

function stretchesOf({ start, end, path }: Route): Stretch[] {
  const cells = [boxCell(start), ...path, boxCell(end)];
  const stretches: Stretch[] = [];
  cells.slice(1).forEach((cell, i) => {
    const before = cells[i] ?? cell;
    const axis: Axis = before.x === cell.x ? 'y' : 'x';
    const last = stretches.at(-1);
    // Boxes don't count: two arrows at opposite sides of a box can share its middle line.
    const inside = [before, cell].filter((_, j) => i + j > 0 && i + j < cells.length - 1);
    const places = inside.map((one) => one[axis]);
    if (last?.axis === axis) {
      last.from = Math.min(last.from, ...places);
      last.to = Math.max(last.to, ...places);
    } else {
      const line = cell[across[axis]];
      stretches.push({ axis, line, from: Math.min(...places), to: Math.max(...places), track: 0 });
    }
  });
  return stretches;
}

/** Gives stretches that would lie on each other a track each, and counts the tracks of a line. */
function setTracks(ways: readonly Way[]): Grid['tracks'] {
  const all = ways.flatMap(({ route, stretches }) => stretches.map((one) => ({ route, one })));
  const count = { x: new Map<number, number>(), y: new Map<number, number>() };
  all.forEach(({ route, one }, i) => {
    const near = all
      .slice(0, i)
      .filter(
        (other) =>
          other.route !== route &&
          other.one.axis === one.axis &&
          other.one.line === one.line &&
          other.one.from <= one.to &&
          one.from <= other.one.to &&
          !related(other.route, route),
      )
      .map((other) => other.one.track);
    while (near.includes(one.track)) one.track += 1;
    const lines = count[across[one.axis]];
    lines.set(one.line, Math.max(lines.get(one.line) ?? 1, one.track + 1));
  });
  return count;
}

/** How far a stretch runs from the middle of its line of cells. */
export const shift = ({ tracks }: Grid, { axis, line, track }: Stretch) =>
  (track - ((tracks[across[axis]].get(line) ?? 1) - 1) / 2) * TRACK;

/** The stretches of an arrow through its spot, by the axis they run along. */
export function through({ route: { spot }, stretches }: Way) {
  const on = (axis: Axis) =>
    stretches.find(
      (one) =>
        one.axis === axis &&
        one.line === spot[across[axis]] &&
        one.from <= spot[axis] &&
        spot[axis] <= one.to,
    );
  return { x: on('x'), y: on('y') };
}

/** Each box's place, without the rows and columns that are empty. */
function cellsOf(boxes: readonly Box[], turned: boolean): Map<string, Cell> {
  const place = (box: Box): Cell =>
    turned ? { x: box.row, y: box.column } : { x: box.column, y: box.row };
  const used = (axis: Axis) =>
    [...new Set(boxes.map((box) => place(box)[axis]))].sort((a, b) => a - b);
  const [columns, rows] = [used('x'), used('y')];
  return new Map(
    boxes.map((box) => {
      const { x, y } = place(box);
      return [box.id, { x: columns.indexOf(x), y: rows.indexOf(y) }];
    }),
  );
}

function arrange(
  boxes: readonly Box[],
  arrows: readonly Arrow[],
  turned: boolean,
  overLabel: number,
): Grid {
  const cells = cellsOf(boxes, turned);
  const links = arrows.flatMap(({ id, start, end }) => {
    const [from, to] = [cells.get(start), cells.get(end)];
    return from && to ? [{ id, start: from, end: to }] : [];
  });
  const ways = routes(links, [...cells.values()], overLabel).map((route) => ({
    route,
    stretches: stretchesOf(route),
  }));
  const tracks = setTracks(ways);

  /** The least size of each line of cells: gaps are a finger wide where an arrow runs. */
  const sizesOf = (axis: Axis, need: (id: string) => number) => {
    const places = Math.max(0, ...[...cells.values()].map((cell) => cell[axis] + 1));
    return Array.from({ length: places === 0 ? 0 : 2 * places + 1 }, (_, i) => {
      const lanes = TOUCH + TRACK * ((tracks[axis].get(i) ?? 1) - 1);
      const here = [...cells].filter(([, cell]) => boxCell(cell)[axis] === i);
      if (here.length > 0) return Math.ceil(Math.max(lanes, ...here.map(([id]) => need(id))));
      if (ways.some(({ route }) => route.path.some((cell) => cell[axis] === i))) return lanes;
      return i === 0 || i === 2 * places ? 0 : EMPTY_GAP;
    });
  };
  const labels = new Map(boxes.map(({ id, label }) => [id, label]));
  const narrowest = (id: string) =>
    Math.max(BOX_MIN, longestWord(labels.get(id) ?? '', LABEL.size) + BOX_SIDES);
  return {
    turned,
    cells,
    ways,
    tracks,
    widths: sizesOf('x', narrowest),
    heightsFor: (box) => sizesOf('y', box),
  };
}

export const sum = (sizes: readonly number[]) => sizes.reduce((a, b) => a + b, 0);

/** The price of running behind another arrow's label: a long way round is better, if it fits. */
const OVER_LABEL = { roomy: 40, tight: 8 };

/** The grid as written if it fits, or else turned, so that columns become rows. */
export function gridFor(boxes: readonly Box[], arrows: readonly Arrow[], room: number): Grid {
  let narrowest: Grid | undefined;
  for (const turned of [false, true]) {
    for (const price of [OVER_LABEL.roomy, OVER_LABEL.tight]) {
      const grid = arrange(boxes, arrows, turned, price);
      if (sum(grid.widths) <= room) return grid;
      if (!narrowest || sum(grid.widths) < sum(narrowest.widths)) narrowest = grid;
    }
  }
  return narrowest ?? arrange(boxes, arrows, false, OVER_LABEL.tight);
}
