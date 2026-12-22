// @vitest-environment node
import { partsAt, stepsOf } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import {
  arrow,
  box,
  company,
  diagram,
  event,
  line,
  longWords,
  outbox,
  replicas,
  shop,
} from './fixture.ts';
import {
  type Area,
  LABEL,
  type Layout,
  NOTE,
  PHONE,
  type PlacedArrow,
  type Point,
  TOUCH,
  layout,
} from './layout.ts';
import { widthOf } from './text.ts';

const DESK = 608;

const ids = ({ boxes, arrows }: Layout) => [...boxes, ...arrows].map(({ part }) => part.id);
const news = ({ boxes, arrows }: Layout) =>
  [...boxes, ...arrows].filter(({ isNew }) => isNew).map(({ part }) => part.id);
const find = <T extends { part: { id: string } }>(list: readonly T[], id: string): T => {
  const found = list.find(({ part }) => part.id === id);
  if (!found) throw new Error(`no "${id}"`);
  return found;
};

/** Made-up diagrams of every shape: boxes on a small grid, arrows between any two of them. */
function* generated() {
  let seed = 7;
  const random = (below: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  for (let n = 0; n < 150; n += 1) {
    const columns = 1 + random(4);
    const rows = 1 + random(columns > 3 ? 3 : 4);
    const names = Array.from({ length: columns * rows }, (_, i) => i).filter(() => random(3) > 0);
    if (names.length === 0) continue;
    const boxes = names.map((i) =>
      box(`box ${i}`, 'service', [i % columns, Math.floor(i / columns)], 1),
    );
    const any = () => `box-${names[random(names.length)] ?? 0}`;
    const arrows = Array.from({ length: random(names.length + 3) }, (_, i) => ({
      ...arrow(any(), any(), ['', 'reads', 'a longer label'][random(3)]),
      id: `arrow-${i}`,
    }));
    yield diagram(`generated-${n}`, boxes, arrows);
  }
}

const drawn = [shop, company, line, longWords, replicas, outbox, ...generated()].flatMap((item) =>
  Array.from({ length: stepsOf(item) }, (_, i) => i + 1).flatMap((step) =>
    [PHONE, DESK].map((room) => ({
      name: `${item.id}, step ${step}, ${room} wide`,
      drawing: layout(item, step, room),
    })),
  ),
);

const edges = ({ x, y, width, height }: Area) => ({
  left: x - width / 2,
  right: x + width / 2,
  top: y - height / 2,
  bottom: y + height / 2,
});
/** Whether two areas share more than an edge. */
const overlap = (one: Area, other: Area) => {
  const [a, b] = [edges(one), edges(other)];
  const by = 0.01;
  return (
    a.left < b.right - by && b.left < a.right - by && a.top < b.bottom - by && b.top < a.bottom - by
  );
};
/** The straight pieces of an arrow, as areas; `thick` gives them some body. */
const pieces = ({ points }: PlacedArrow, thick = 0): Area[] =>
  points.slice(1).map((to, i) => {
    const from = points[i] ?? to;
    return {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      width: Math.abs(from.x - to.x) || thick,
      height: Math.abs(from.y - to.y) || thick,
    };
  });
const onEdge = ({ x, y }: Point, area: Area) => {
  const { left, right, top, bottom } = edges(area);
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const beside = near(x, left) || near(x, right);
  const above = near(y, top) || near(y, bottom);
  return (beside && y > top && y < bottom) || (above && x > left && x < right);
};

describe('what is on a diagram', () => {
  it('only the parts of its step are drawn', () => {
    for (let step = 1; step <= stepsOf(company); step += 1) {
      expect(ids(layout(company, step, DESK))).toEqual(partsAt(company, step));
    }
    const swap = diagram('a-swap', [
      box('Old', 'store', [0, 0], 1, 1),
      box('New', 'store', [0, 0], 2),
    ]);
    expect(ids(layout(swap, 1, DESK))).toEqual(['old']);
    expect(ids(layout(swap, 2, DESK))).toEqual(['new']);
    const [one, two] = [box('one', 'service', [0, 0], 1), box('two', 'service', [1, 0], 1)];
    const joined = diagram('joined-later', [one, two], [arrow('one', 'two', '', 2)]);
    expect(ids(layout(joined, 1, DESK))).toEqual(['one', 'two']);
  });

  it('what appears at the step is new, and only that', () => {
    expect(news(layout(company, 5, DESK))).toEqual([
      'notifications',
      'order-events-notifications',
      'notifications-app',
    ]);
  });

  it('nothing is marked as new when everything is', () => {
    expect(news(layout(company, 1, DESK))).toEqual([]);
    const late = diagram('starts-later', [box('App', 'client', [0, 0], 2)]);
    expect(news(layout(late, 2, DESK))).toEqual([]);
  });

  it('a step with nothing on it yet is empty, not an error', () => {
    const late = diagram('starts-later', [box('App', 'client', [0, 0], 2)]);
    expect(ids(layout(late, 1, DESK))).toEqual([]);
  });
});

describe('where things go', () => {
  it('boxes keep the order of the content’s grid', () => {
    const { boxes } = layout(company, 6, DESK);
    const [app, server, cache] = ['app', 'server', 'menu-cache'].map((id) => find(boxes, id));
    expect(app?.x).toBeLessThan(server?.x ?? 0);
    expect(app?.y).toBe(server?.y);
    expect(cache?.y).toBeLessThan(server?.y ?? 0);
  });

  it('rows and columns that are empty at the step take no room', () => {
    const spread = (column: number, row: number) =>
      layout(
        diagram('two', [box('one', 'service', [0, 0], 1), box('two', 'service', [column, row], 1)]),
        1,
        DESK,
      );
    expect({ ...spread(4, 0), boxes: [] }).toEqual({ ...spread(1, 0), boxes: [] });
    expect({ ...spread(0, 4), boxes: [] }).toEqual({ ...spread(0, 1), boxes: [] });
  });

  it('a box has room around it for its ring, its sign and its badge', () => {
    for (const { name, drawing } of drawn) {
      drawing.boxes.forEach((one, i) => {
        const { left, right, top, bottom } = edges(one);
        expect(Math.min(left, drawing.width - right), name).toBeGreaterThanOrEqual(4);
        expect(Math.min(top, drawing.height - bottom), name).toBeGreaterThanOrEqual(10);
        const around = { ...one, width: one.width + 40, height: one.height + 40 };
        expect(
          drawing.boxes.slice(0, i).some((other) => overlap(around, other)),
          name,
        ).toBe(false);
      });
    }
  });

  it('nothing sticks out of the picture', () => {
    for (const { name, drawing } of drawn) {
      const { width, height, boxes, arrows } = drawing;
      for (const area of [...boxes, ...arrows, ...arrows.flatMap((one) => pieces(one))]) {
        const { left, right, top, bottom } = edges(area);
        expect(Math.min(left, top), name).toBeGreaterThanOrEqual(0);
        expect(right, name).toBeLessThanOrEqual(width);
        expect(bottom, name).toBeLessThanOrEqual(height);
      }
    }
  });
});

describe('arrows', () => {
  it('an arrow runs from the edge of its first box to the edge of its last one', () => {
    for (const { name, drawing } of drawn) {
      for (const { part, points } of drawing.arrows) {
        const [first, last] = [points[0], points.at(-1)];
        expect(first && onEdge(first, find(drawing.boxes, part.start)), name).toBe(true);
        expect(last && onEdge(last, find(drawing.boxes, part.end)), name).toBe(true);
      }
    }
  });

  it('an arrow never runs across a box', () => {
    for (const { name, drawing } of drawn) {
      for (const piece of drawing.arrows.flatMap((one) => pieces(one, 1))) {
        expect(
          drawing.boxes.some((one) =>
            overlap(piece, { ...one, width: one.width - 1, height: one.height - 1 }),
          ),
          name,
        ).toBe(false);
      }
    }
  });

  it('two arrows lie on each other only where they leave, or reach, the same box', () => {
    for (const { name, drawing } of drawn) {
      drawing.arrows.forEach((one, i) => {
        for (const other of drawing.arrows.slice(0, i)) {
          const branches =
            (one.part.start === other.part.start) !== (one.part.end === other.part.end);
          if (branches) continue;
          const along = pieces(one, 1).some((a) =>
            pieces(other, 1).some((b) => a.width > 1 === b.width > 1 && overlap(a, b)),
          );
          expect(along, `${name}: ${one.part.id} on ${other.part.id}`).toBe(false);
        }
      });
    }
  });

  it('arrows from one box, or to one, share a line like branches', () => {
    const tree = (link: (branch: string) => object) =>
      layout(
        diagram(
          'a-tree',
          [
            box('root', 'service', [0, 0], 1),
            ...['b', 'c', 'd'].map((name, i) => box(name, 'service', [2, i], 1)),
            box('wall', 'service', [1, 0], 1),
          ],
          ['b', 'c', 'd'].map(link),
        ),
        1,
        DESK,
      ).arrows.map(({ points }) => points);
    const out = tree((branch) => arrow('root', branch)).map(([first]) => first?.x);
    expect(new Set(out).size).toBeLessThan(3);
    const into = tree((branch) => arrow(branch, 'root')).map((points) => points.at(-1)?.x);
    expect(new Set(into).size).toBeLessThan(3);
  });

  it('an arrow from a box to itself goes round its corner', () => {
    const [retry] = layout(
      diagram('retries', [box('one', 'service', [0, 0], 1)], [arrow('one', 'one', 'retries')]),
      1,
      DESK,
    ).arrows;
    expect(retry?.points).toHaveLength(5);
  });

  it('an arrow takes the long way round another one’s label, where there is room', () => {
    for (const item of [replicas, outbox]) {
      for (let step = 1; step <= stepsOf(item); step += 1) {
        const { arrows } = layout(item, step, DESK);
        for (const label of arrows) {
          const others = arrows.filter((one) => one !== label);
          const over = others.find((one) => pieces(one, 1).some((piece) => overlap(piece, label)));
          expect(over?.part.id, `${label.part.id} at step ${step}`).toBeUndefined();
        }
      }
    }
  });

  it('arrows side by side have daylight between them', () => {
    /** How far apart two upright, or two level, pieces are where they pass each other. */
    const between = (a: Area, b: Area) => {
      if (a.width === 0 && b.width === 0) {
        return Math.abs(a.y - b.y) < (a.height + b.height) / 2 ? Math.abs(a.x - b.x) : 0;
      }
      const level = a.height === 0 && b.height === 0;
      return level && Math.abs(a.x - b.x) < (a.width + b.width) / 2 ? Math.abs(a.y - b.y) : 0;
    };
    const gaps = drawn.flatMap(({ drawing: { arrows } }) =>
      arrows.flatMap((one, i) =>
        arrows
          .slice(0, i)
          .flatMap((other) => pieces(one).flatMap((a) => pieces(other).map((b) => between(a, b)))),
      ),
    );
    const beside = gaps.filter((gap) => gap > 0.01);
    expect(Math.min(...beside)).toBeLessThan(TOUCH);
    expect(Math.min(...beside)).toBeGreaterThanOrEqual(8);
  });
});

describe('touch targets', () => {
  it('every part is at least a finger wide and high', () => {
    for (const { name, drawing } of drawn) {
      for (const { width, height } of [...drawing.boxes, ...drawing.arrows]) {
        expect(Math.min(width, height), name).toBeGreaterThanOrEqual(TOUCH);
      }
    }
  });

  it('no two parts share a place to tap', () => {
    for (const { name, drawing } of drawn) {
      const parts = [...drawing.boxes, ...drawing.arrows];
      parts.forEach((one, i) => {
        const under = parts.slice(0, i).find((other) => overlap(one, other));
        expect(under?.part.id, `${name}: ${one.part.id}`).toBeUndefined();
      });
    }
  });

  it('arrows both ways between two boxes each have their own', () => {
    const { arrows } = layout(
      diagram(
        'there-and-back',
        [box('one', 'service', [0, 0], 1), box('two', 'service', [1, 0], 1)],
        [arrow('one', 'two'), event('two', 'one')],
      ),
      1,
      PHONE,
    );
    const [there, back] = arrows;
    expect(there && back && overlap(there, back)).toBe(false);
  });
});

describe('width', () => {
  it('three columns with long words fit a phone, at every step', () => {
    for (let step = 1; step <= stepsOf(company); step += 1) {
      expect(layout(company, step, PHONE).width).toBeLessThanOrEqual(PHONE);
    }
  });

  it('a grid too wide for the room is turned: its columns become rows', () => {
    const spots = (room: number) => {
      const { boxes, width } = layout(line, 1, room);
      expect(width).toBeLessThanOrEqual(room);
      return {
        columns: new Set(boxes.map(({ x }) => x)).size,
        rows: new Set(boxes.map(({ y }) => y)).size,
      };
    };
    expect(spots(DESK)).toEqual({ columns: 6, rows: 1 });
    expect(spots(PHONE)).toEqual({ columns: 1, rows: 6 });
  });

  it('a turned grid is not mirrored: its first row is the first column', () => {
    const { boxes } = layout(
      diagram(
        'two-rows',
        Array.from({ length: 10 }, (_, i) =>
          box(`b${i}`, 'service', [i % 5, Math.floor(i / 5)], 1),
        ),
      ),
      1,
      PHONE,
    );
    const at = (id: string) => find(boxes, id);
    expect(at('b0').x).toBeLessThan(at('b5').x);
    expect(at('b0').y).toBe(at('b5').y);
    expect(at('b0').y).toBeLessThan(at('b1').y);
  });

  it('it says when the grid is drawn on its side', () => {
    expect(layout(line, 1, PHONE).turned).toBe(true);
    expect(layout(line, 1, DESK).turned).toBe(false);
  });

  it('a grid too wide both ways keeps its size, to be scrolled the shorter way', () => {
    expect(layout(longWords, 1, PHONE).width).toBeGreaterThan(PHONE);
    const grid = (columns: number, rows: number) =>
      diagram(
        'a-grid',
        Array.from({ length: columns * rows }, (_, i) =>
          box(`Recommendations ${i}`, 'service', [i % columns, Math.floor(i / columns)], 1),
        ),
      );
    expect(layout(grid(4, 3), 1, PHONE).width).toBe(layout(grid(3, 4), 1, PHONE).width);
  });

  it('a box is as wide as its label’s longest word, and no line is wider than its box', () => {
    for (const { name, drawing } of drawn) {
      for (const { lines, width } of drawing.boxes) {
        for (const text of lines) expect(widthOf(text, LABEL.size), name).toBeLessThan(width);
      }
    }
  });
});

describe('labels of arrows', () => {
  it('a label has a place on its arrow or a number, never both and never neither', () => {
    for (const { name, drawing } of drawn) {
      for (const { part, lines, number } of drawing.arrows) {
        expect(lines.length > 0, name).toBe(part.label !== undefined && number === undefined);
        if (part.label !== undefined && lines.length > 0) expect(lines.join(' ')).toBe(part.label);
      }
    }
  });

  it('numbers count from 1, without a gap', () => {
    const { arrows } = layout(company, 6, PHONE);
    const numbers = arrows.flatMap(({ number }) => number ?? []);
    expect(numbers.length).toBeGreaterThan(1);
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
  });

  it('room to spare goes to labels before it goes to boxes', () => {
    const { arrows } = layout(shop, 2, 370);
    expect(arrows.map(({ lines }) => lines)).toEqual([['orders'], ['reads']]);
  });

  it('a label with room on the desk is on its arrow there', () => {
    expect(find(layout(shop, 2, DESK).arrows, 'app-server').lines).toEqual(['orders']);
  });

  it('a label leaves some of its arrow in sight, on both sides', () => {
    for (const { name, drawing } of drawn) {
      for (const one of drawing.arrows.filter(({ lines }) => lines.length > 0)) {
        const label = {
          x: one.x,
          y: one.y,
          width: Math.max(...one.lines.map((text) => widthOf(text, NOTE.size))) + 8,
          height: one.lines.length * NOTE.line + 6,
        };
        const { left, right, top, bottom } = edges(label);
        const seen = ({ x, y }: Point | undefined = one) =>
          Math.max(left - x, x - right, top - y, y - bottom);
        expect(seen(one.points[0]), name).toBeGreaterThanOrEqual(10);
        expect(seen(one.points.at(-1)), name).toBeGreaterThanOrEqual(10);
      }
    }
  });
});
