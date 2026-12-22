// The way of each arrow between the boxes. The grid has a cell for every box place and for every
// gap around them: boxes stand at odd places, gaps at even ones, so there is always a way round.

export interface Cell {
  x: number;
  y: number;
}

/** An arrow between two boxes, by their places on the content's grid. */
export interface Link {
  id: string;
  start: Cell;
  end: Cell;
}

export interface Route {
  id: string;
  start: Cell;
  end: Cell;
  /** The cells it runs through, without its boxes. */
  path: Cell[];
  /** The one cell of its path that is its own: its label and its touch target go there. */
  spot: Cell;
}

const BEND = 2;
/** Sharing a cell with another arrow. */
const CROWDED = 3;
/** The lanes outside the grid make the picture bigger, and width is scarcer than height. */
const OUTSIDE = { x: 3, y: 1 };
/** No cell of its own on the way: only when there is no other way. */
const NO_SPOT = 1000;

const DIRECTIONS: readonly Cell[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

export const boxCell = ({ x, y }: Cell): Cell => ({ x: 2 * x + 1, y: 2 * y + 1 });
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const keyOf = ({ x, y }: Cell) => `${x},${y}`;

/** Arrows that share one end may share a line, like branches of a tree. */
export const related = (a: Route | Link, b: Route | Link): boolean =>
  same(a.start, b.start) !== same(a.end, b.end);

interface Way {
  at: Cell;
  direction: Cell;
  cost: number;
  hasSpot: boolean;
  before: Way | undefined;
}

/** The way of every arrow; `overLabel` is the price of running through another one's spot. */
export function routes(links: readonly Link[], boxes: readonly Cell[], overLabel: number): Route[] {
  const width = 2 * Math.max(0, ...boxes.map((box) => box.x + 1));
  const height = 2 * Math.max(0, ...boxes.map((box) => box.y + 1));
  const walls = new Set(boxes.map((box) => keyOf(boxCell(box))));
  const taken = new Set<string>();
  const users = new Map<string, Link[]>();

  const crowd = (link: Link, cell: Cell) => {
    if (taken.has(keyOf(cell))) return overLabel;
    const others = users.get(keyOf(cell)) ?? [];
    return others.some((other) => !related(link, other)) ? CROWDED : 0;
  };
  const price = (link: Link, cell: Cell) =>
    1 +
    crowd(link, cell) +
    (cell.x === 0 || cell.x === width ? OUTSIDE.x : 0) +
    (cell.y === 0 || cell.y === height ? OUTSIDE.y : 0);

  /** The cheapest way (Dijkstra), over cell, direction and whether a spot was passed. */
  const cheapest = (link: Link): Cell[] => {
    const from = boxCell(link.start);
    const to = boxCell(link.end);
    const open: Way[] = DIRECTIONS.map((direction) => ({
      at: from,
      direction,
      cost: 0,
      hasSpot: false,
      before: undefined,
    }));
    const done = new Set<string>();
    for (;;) {
      const way = open.reduce((best, one) => (one.cost < best.cost ? one : best));
      open.splice(open.indexOf(way), 1);
      if (way.before && same(way.at, to)) {
        const path: Cell[] = [];
        for (let at = way.before; at.before; at = at.before) path.unshift(at.at);
        return path;
      }
      const state = `${keyOf(way.at)} ${keyOf(way.direction)} ${way.hasSpot}`;
      if (done.has(state)) continue;
      done.add(state);
      for (const direction of DIRECTIONS) {
        const at = { x: way.at.x + direction.x, y: way.at.y + direction.y };
        const turns = !same(direction, way.direction);
        const back = turns && direction.x * way.direction.x + direction.y * way.direction.y !== 0;
        if (back) continue;
        if (at.x < 0 || at.y < 0 || at.x > width || at.y > height) continue;
        const arrives = same(at, to);
        if (!arrives && walls.has(keyOf(at))) continue;
        open.push({
          at,
          direction,
          cost:
            way.cost +
            (turns ? BEND : 0) +
            (arrives ? (way.hasSpot ? 0 : NO_SPOT) : price(link, at)),
          hasSpot: way.hasSpot || !taken.has(keyOf(at)),
          before: way,
        });
      }
    }
  };

  /** Its own cell: one no other arrow runs through if it can, on a straight stretch, midway. */
  const spotOn = (path: readonly Cell[], link: Link): Cell => {
    const score = (cell: Cell, i: number) => {
      const before = path[i - 1];
      const after = path[i + 1];
      const bends = before && after && before.x !== after.x && before.y !== after.y;
      const shared = users.get(keyOf(cell))?.some((other) => other !== link);
      return (
        (taken.has(keyOf(cell)) ? NO_SPOT : 0) +
        (shared ? 2 * CROWDED : 0) +
        (bends ? BEND : 0) +
        Math.abs(i - (path.length - 1) / 2)
      );
    };
    const scores = path.map(score);
    return path[scores.indexOf(Math.min(...scores))] ?? { x: 0, y: 0 };
  };

  // Neighbours first: they get the straight lines. An arrow to its own box can go round any corner.
  const far = ({ start, end }: Link) =>
    same(start, end) ? Infinity : Math.abs(start.x - end.x) + Math.abs(start.y - end.y);
  const ways = [...links]
    .sort((a, b) => (far(a) === far(b) ? 0 : far(a) - far(b)))
    .map((link) => {
      const path = cheapest(link);
      const spot = spotOn(path, link);
      taken.add(keyOf(spot));
      for (const cell of path) users.set(keyOf(cell), [...(users.get(keyOf(cell)) ?? []), link]);
      return { link, path, spot };
    });
  // Now that every way is known, a spot that a later arrow crosses can move along its own.
  return ways.map(({ link, path, spot }) => {
    taken.delete(keyOf(spot));
    const better = spotOn(path, link);
    taken.add(keyOf(better));
    return { ...link, path, spot: better };
  });
}
