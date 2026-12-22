import { z } from 'zod';
import { Slug, Text, repeated } from './common.ts';

/** The steps a part is drawn in: from `from` on, up to and including `until` if it has one. */
const shown = { from: z.int().min(1), until: z.int().optional() };

const Box = z.strictObject({
  id: Slug,
  label: Text,
  kind: z.enum(['client', 'service', 'store', 'cache', 'queue', 'external', 'model']),
  /** Its place on a grid, in whole cells from the top left. */
  column: z.int().min(0),
  row: z.int().min(0),
  ...shown,
});

const Arrow = z.strictObject({
  id: Slug,
  start: Slug,
  end: Slug,
  label: Text.optional(),
  /** Whether the sender waits for an answer. */
  kind: z.enum(['waits', 'does-not-wait']),
  ...shown,
});

type Shown = Pick<z.output<typeof Box>, 'from' | 'until'>;
const lastStep = (part: Shown) => part.until ?? Infinity;

/** The parts a learner sees, and can tap, at a step. */
export const partsAt = (diagram: Diagram, step: number): string[] =>
  [...diagram.boxes, ...diagram.arrows]
    .filter((part) => part.from <= step && step <= lastStep(part))
    .map((part) => part.id);

/** How many steps it has: the last one is where a part last appears or goes. */
export const stepsOf = (diagram: Diagram): number =>
  Math.max(
    ...[...diagram.boxes, ...diagram.arrows].map((part) =>
      part.until === undefined ? part.from : part.until + 1,
    ),
  );

/** One picture that grows: each part says at which step it appears. */
export const Diagram = z
  .strictObject({
    id: Slug,
    title: Text,
    boxes: z.array(Box).min(1),
    arrows: z.array(Arrow).default([]),
  })
  .superRefine(({ boxes, arrows }, ctx) => {
    const problem = (path: (string | number)[], message: string) => {
      ctx.addIssue({ code: 'custom', path, message });
    };
    for (const id of repeated([...boxes, ...arrows].map((part) => part.id))) {
      problem([], `two parts have the id "${id}"`);
    }
    const check = (list: 'boxes' | 'arrows', parts: readonly Shown[]) => {
      parts.forEach((part, i) => {
        if (lastStep(part) < part.from) problem([list, i, 'until'], 'ends before it starts');
      });
    };
    check('boxes', boxes);
    boxes.forEach((box, i) => {
      const under = boxes
        .slice(0, i)
        .find(
          (other) =>
            other.column === box.column &&
            other.row === box.row &&
            other.from <= lastStep(box) &&
            box.from <= lastStep(other),
        );
      if (under) problem(['boxes', i], `is drawn in the same cell as "${under.id}"`);
    });
    check('arrows', arrows);
    arrows.forEach((arrow, i) => {
      for (const place of ['start', 'end'] as const) {
        const box = boxes.find((b) => b.id === arrow[place]);
        if (!box) {
          problem(['arrows', i, place], `there is no box "${arrow[place]}"`);
        } else if (arrow.from < box.from || lastStep(arrow) > lastStep(box)) {
          problem(['arrows', i, place], `is drawn at a step where the box "${box.id}" is not`);
        }
      }
    });
  });
export type Diagram = z.output<typeof Diagram>;
