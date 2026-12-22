// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { type Cell, type Link, routes } from './route.ts';

/** Nine boxes, three by three, and the first arrows of every pair of them, in a mixed order. */
const boxes = Array.from({ length: 9 }, (_, i) => ({ x: i % 3, y: Math.floor(i / 3) }));
const pairs: Link[] = boxes.flatMap((start, i) =>
  boxes.flatMap((end, j) => (i === j ? [] : [{ id: `${i}-${j}`, start, end }])),
);
const mixed = (count: number, from: number) =>
  Array.from(
    { length: count },
    (_, i) => pairs[(from + i * 31) % pairs.length] ?? pairs[0],
  ).flatMap((link) => link ?? []);
const sets = Array.from({ length: 60 }, (_, i) => mixed(4 + (i % 9), i));
const keyOf = ({ x, y }: Cell) => `${x},${y}`;

describe('the ways of arrows', () => {
  it('every arrow has a spot of its own on its way', () => {
    for (const links of sets) {
      const ways = routes(links, boxes);
      expect(ways).toHaveLength(links.length);
      expect(new Set(ways.map(({ spot }) => keyOf(spot))).size).toBe(links.length);
      for (const { path, spot } of ways) expect(path.map(keyOf)).toContain(keyOf(spot));
    }
  });

  it('a spot that another arrow crosses had no free cell to move to', () => {
    for (const links of sets) {
      const ways = routes(links, boxes);
      const taken = new Set(ways.map(({ spot }) => keyOf(spot)));
      const crossed = (cell: Cell, id: string) =>
        ways.some((way) => way.id !== id && way.path.some((one) => keyOf(one) === keyOf(cell)));
      for (const { id, path, spot } of ways.filter((way) => crossed(way.spot, way.id))) {
        const free = path.filter((cell) => !taken.has(keyOf(cell)) && !crossed(cell, id));
        expect(free, `${id} at ${keyOf(spot)}`).toEqual([]);
      }
    }
  });
});
