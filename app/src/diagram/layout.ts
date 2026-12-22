// Where everything on a diagram goes: a pure function of the diagram, the step and the width.
import { type Diagram, partsAt } from '@tradeoff/content/schema';
import { type Cell, type Route, boxCell, related, routes } from './route.ts';
import { longestWord, widthOf, wrap } from './text.ts';

type Box = Diagram['boxes'][number];
type Arrow = Diagram['arrows'][number];

export interface Point {
  x: number;
  y: number;
}
/** A rectangle by its middle. */
export interface Area extends Point {
  width: number;
  height: number;
}

export interface PlacedBox extends Area {
  part: Box;
  isNew: boolean;
  lines: string[];
}
export interface PlacedArrow extends Area {
  part: Arrow;
  isNew: boolean;
  points: Point[];
  /** Its label, if it has room; otherwise its number in the list under the diagram. */
  lines: string[];
  number?: number;
}
export interface Layout {
  width: number;
  height: number;
  boxes: PlacedBox[];
  arrows: PlacedArrow[];
}

/** A finger's size: the --touch token. */
export const TOUCH = 44;
export const LABEL = { size: 13, line: 17 };
export const NOTE = { size: 13, line: 16 };
/** The top of a box, down to its label: the icon and the space around it. */
export const BOX_HEAD = 32;
const BOX_FOOT = 8;
const BOX_SIDES = 8;
const BOX_MIN = 60;
const BOX_MAX = 160;
const EMPTY_GAP = 24;
const WIDE_GAP = 96;
/** Between two arrows that run side by side. */
const TRACK = 10;
/** Room for the focus ring at the sides, and for the marks that stick out at the top. */
const MARGIN = { x: 4, y: 10 };
/** What of an arrow stays in sight, both sides of its label together: its head and some line. */
const VISIBLE_LINE = 32;
const BESIDE_LINE = 10;

type Axis = 'x' | 'y';
const across = { x: 'y', y: 'x' } as const;

/** A straight stretch of an arrow: it runs along an axis, on a line of cells, from one to another. */
interface Stretch {
  axis: Axis;
  line: number;
  from: number;
  to: number;
  track: number;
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
function setTracks(ways: readonly { route: Route; stretches: Stretch[] }[]) {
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

const most = <T>(list: readonly T[], value: (one: T) => number, least = 0) =>
  Math.max(least, ...list.map(value));

/** The places in use, so that empty rows and columns take no room. */
const placesOf = (values: readonly number[]) => [...new Set(values)].sort((a, b) => a - b);

function arrange(boxes: readonly Box[], arrows: readonly Arrow[], turned: boolean) {
  const place = (box: Box): Cell =>
    turned ? { x: box.row, y: box.column } : { x: box.column, y: box.row };
  const columns = placesOf(boxes.map((box) => place(box).x));
  const rows = placesOf(boxes.map((box) => place(box).y));
  const cells = new Map(
    boxes.map((box) => {
      const { x, y } = place(box);
      return [box.id, { x: columns.indexOf(x), y: rows.indexOf(y) }];
    }),
  );
  const links = arrows.flatMap(({ id, start, end }) => {
    const [from, to] = [cells.get(start), cells.get(end)];
    return from && to ? [{ id, start: from, end: to }] : [];
  });
  const ways = routes(links, [...cells.values()]).map((route) => ({
    route,
    stretches: stretchesOf(route),
  }));
  const tracks = setTracks(ways);

  /** The least size of each line of cells: gaps are a finger wide where an arrow runs. */
  const sizesOf = (axis: Axis, places: number, box: (i: number) => number) =>
    Array.from({ length: places === 0 ? 0 : 2 * places + 1 }, (_, i) => {
      const used = ways.some(({ route }) => route.path.some((cell) => cell[axis] === i));
      const lanes = TOUCH + TRACK * ((tracks[axis].get(i) ?? 1) - 1);
      if (i % 2 === 1) return Math.ceil(Math.max(box((i - 1) / 2), lanes));
      if (used) return lanes;
      return i === 0 || i === 2 * places ? 0 : EMPTY_GAP;
    });
  const inLine = (axis: Axis, i: number) => boxes.filter((box) => cells.get(box.id)?.[axis] === i);
  const widths = sizesOf('x', columns.length, (i) =>
    most(inLine('x', i), ({ label }) => longestWord(label, LABEL.size) + BOX_SIDES, BOX_MIN),
  );
  return { cells, ways, tracks, widths, rows, inLine, sizesOf };
}

const sum = (sizes: readonly number[]) => sizes.reduce((a, b) => a + b, 0);

export function layout(diagram: Diagram, step: number, room: number): Layout {
  const shown = new Set(partsAt(diagram, step));
  const boxes = diagram.boxes.filter((box) => shown.has(box.id));
  const arrows = diagram.arrows.filter((arrow) => shown.has(arrow.id));
  // When everything is new, saying so says nothing.
  const grew = [...boxes, ...arrows].some((part) => part.from < step);
  const isNew = (part: Box | Arrow) => grew && part.from === step;

  const free = room - 2 * MARGIN.x;
  const [upright, turned] = [false, true].map((turn) => arrange(boxes, arrows, turn)) as [
    ReturnType<typeof arrange>,
    ReturnType<typeof arrange>,
  ];
  const fits = sum(upright.widths) <= free || sum(upright.widths) <= sum(turned.widths);
  const { cells, ways, tracks, widths, rows, inLine, sizesOf } = fits ? upright : turned;

  const labelOf = new Map(arrows.map((arrow) => [arrow.id, arrow.label]));
  /** How far an arrow runs from the middle of a line of cells. */
  const shift = ({ axis, line, track }: Stretch) =>
    (track - ((tracks[across[axis]].get(line) ?? 1) - 1) / 2) * TRACK;
  /** The stretches of an arrow through its spot, by the axis they run along. */
  const through = ({ route, stretches }: (typeof ways)[number]) => {
    const on = (axis: Axis) =>
      stretches.find(
        (one) =>
          one.axis === axis &&
          one.line === route.spot[across[axis]] &&
          one.from <= route.spot[axis] &&
          route.spot[axis] <= one.to,
      );
    return { x: on('x'), y: on('y') };
  };
  /** What a label can't use of its spot, along an axis. */
  const kept = (way: (typeof ways)[number], axis: Axis) => {
    const run = through(way);
    const off = run[across[axis]];
    return (run[axis] ? VISIBLE_LINE : BESIDE_LINE) + (off ? 2 * Math.abs(shift(off)) : 0);
  };

  // Room left over goes to arrows' labels, then to boxes, then to the gaps.
  let left = Math.max(0, Math.floor(free) - sum(widths));
  const wants = new Map<number, number>();
  for (const way of ways) {
    const label = labelOf.get(way.route.id);
    if (label === undefined) continue;
    const { x } = way.route.spot;
    const want = Math.ceil(longestWord(label, NOTE.size) + kept(way, 'x'));
    wants.set(x, Math.max(wants.get(x) ?? 0, want));
  }
  left = grow(widths, wants, left);
  const oneLine = most(boxes, ({ label }) => widthOf(label, LABEL.size) + 2 * BOX_SIDES, TOUCH * 2);
  const odd = widths.map((_, i) => i).filter((i) => i % 2 === 1);
  left = grow(widths, new Map(odd.map((i) => [i, Math.min(Math.ceil(oneLine), BOX_MAX)])), left);
  const gaps = widths.map((_, i) => i).filter((i) => i % 2 === 0 && (widths[i] ?? 0) >= TOUCH);
  grow(widths, new Map(gaps.map((i) => [i, WIDE_GAP])), left);

  const boxLines = new Map(
    boxes.map(({ id, label }) => {
      const width = widths[boxCell(cells.get(id) ?? { x: 0, y: 0 }).x] ?? 0;
      return [id, wrap(label, LABEL.size, width - BOX_SIDES)];
    }),
  );
  const heights = sizesOf('y', rows.length, (i) =>
    most(
      inLine('y', i),
      ({ id }) => BOX_HEAD + BOX_FOOT + LABEL.line * (boxLines.get(id)?.length ?? 1),
    ),
  );
  const notes = new Map<string, string[]>();
  for (const way of ways) {
    const label = labelOf.get(way.route.id);
    const { id, spot } = way.route;
    const width = (widths[spot.x] ?? 0) - kept(way, 'x');
    if (label === undefined || longestWord(label, NOTE.size) > width) continue;
    const lines = wrap(label, NOTE.size, width);
    notes.set(id, lines);
    const height = lines.length * NOTE.line + kept(way, 'y');
    heights[spot.y] = Math.max(heights[spot.y] ?? 0, height);
  }

  const starts = (sizes: readonly number[], margin: number) =>
    sizes.map((_, i) => margin + sum(sizes.slice(0, i)));
  const size = { x: widths, y: heights };
  const begin = { x: starts(widths, MARGIN.x), y: starts(heights, MARGIN.y) };
  const middle = (axis: Axis, i: number) => (begin[axis][i] ?? 0) + (size[axis][i] ?? 0) / 2;
  /** Where a stretch lies, on the axis it does not run along. */
  const lies = (one: Stretch) => middle(across[one.axis], one.line) + shift(one);
  const point = (axis: Axis, along: number, beside: number): Point =>
    axis === 'x' ? { x: along, y: beside } : { x: beside, y: along };

  /** Its corners: the edge of its first box, each bend, the edge of its last box. */
  const pointsOf = ({ route, stretches }: (typeof ways)[number]): Point[] => {
    const edge = (one: Stretch, box: Cell, next: Cell) => {
      const at = boxCell(box)[one.axis];
      const side = Math.sign(next[one.axis] - at);
      const along = middle(one.axis, at) + (side * (size[one.axis][at] ?? 0)) / 2;
      return point(one.axis, along, lies(one));
    };
    const [first, last] = [stretches[0], stretches.at(-1)];
    const [enter, leave] = [route.path[0], route.path.at(-1)];
    if (!first || !last || !enter || !leave) return [];
    const bends = stretches.slice(1).map((one, i) => {
      const before = stretches[i] ?? one;
      return point(one.axis, lies(before), lies(one));
    });
    return [edge(first, route.start, enter), ...bends, edge(last, route.end, leave)];
  };

  let numbers = 0;
  const wayOf = new Map(ways.map((way) => [way.route.id, way]));
  return {
    width: sum(widths) + 2 * MARGIN.x,
    height: sum(heights) + 2 * MARGIN.y,
    boxes: boxes.map((part) => {
      const { x, y } = boxCell(cells.get(part.id) ?? { x: 0, y: 0 });
      return {
        part,
        isNew: isNew(part),
        lines: boxLines.get(part.id) ?? [],
        x: middle('x', x),
        y: middle('y', y),
        width: widths[x] ?? 0,
        height: heights[y] ?? 0,
      };
    }),
    arrows: arrows.flatMap((part) => {
      const way = wayOf.get(part.id);
      if (!way) return [];
      const run = through(way);
      const { spot } = way.route;
      const lines = notes.get(part.id) ?? [];
      const wide = most(lines, (line) => widthOf(line, NOTE.size)) + 8;
      const numbered = part.label !== undefined && lines.length === 0;
      return [
        {
          part,
          isNew: isNew(part),
          points: pointsOf(way),
          lines,
          ...(numbered ? { number: (numbers += 1) } : {}),
          x: run.y ? lies(run.y) : middle('x', spot.x),
          y: run.x ? lies(run.x) : middle('y', spot.y),
          width: Math.max(TOUCH, wide),
          height: Math.max(TOUCH, lines.length * NOTE.line + 8),
        },
      ];
    }),
  };
}
