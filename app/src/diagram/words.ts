// A diagram in words: the names of its parts for screen readers, and the text version.
import type { Diagram } from '@tradeoff/content/schema';
import type { Layout, PlacedArrow, PlacedBox } from './layout.ts';

/** What a part shows after a choice. The caller decides which; the diagram never grades. */
export type Mark = 'selected' | 'right' | 'wrong';
export type Marks = Readonly<Record<string, Mark>>;

export type BoxKind = Diagram['boxes'][number]['kind'];
export type ArrowKind = Diagram['arrows'][number]['kind'];

export const BOX_WORDS: Readonly<Record<BoxKind, string>> = {
  client: 'client',
  service: 'service',
  store: 'data store',
  cache: 'cache',
  queue: 'queue',
  external: 'outside service',
  model: 'AI model',
};
export const ARROW_WORDS: Readonly<Record<ArrowKind, string>> = {
  waits: 'waits for an answer',
  'does-not-wait': 'does not wait',
};

const has = (text: string, words: string) => text.toLowerCase().includes(words.toLowerCase());

const boxWords = ({ part, isNew }: PlacedBox): string[] => [
  part.label,
  ...(has(part.label, BOX_WORDS[part.kind]) ? [] : [BOX_WORDS[part.kind]]),
  ...(isNew ? ['new'] : []),
];

const arrowWords = ({ part, isNew }: PlacedArrow, labels: ReadonlyMap<string, string>) => [
  `${labels.get(part.start) ?? ''} to ${labels.get(part.end) ?? ''}`,
  ...(part.label === undefined ? [] : [part.label]),
  ARROW_WORDS[part.kind],
  ...(isNew ? ['new'] : []),
];

/** What each part is, by its id: "Cache, new", "App to Server, orders, waits for an answer". */
export function wordsOf({ boxes, arrows }: Layout): Map<string, string> {
  const labels = new Map(boxes.map(({ part }) => [part.id, part.label]));
  return new Map([
    ...boxes.map((box) => [box.part.id, boxWords(box).join(', ')] as const),
    ...arrows.map((arrow) => [arrow.part.id, arrowWords(arrow, labels).join(', ')] as const),
  ]);
}

export const MARK_WORDS: Readonly<Record<Mark, string>> = {
  selected: 'your choice',
  right: 'right',
  wrong: 'wrong',
};
