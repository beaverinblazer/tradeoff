// What the ten rules for writing want counted, over any number of cards.
import type { CardKind, Scenario } from '../../content/schema/index.ts';
import type { BlindItem } from './items.ts';

type Card = BlindItem & { source: { card: Scenario } };
const isCard = (item: BlindItem): item is Card => 'card' in item.source;

/** The list a card's right choice is in, as the app orders it: a fork's reasons, the others' choices. */
function rightIn({ choices, reasons = [], source: { card } }: Card) {
  const list = (from: Card['choices'], right: string) => ({ from, right });
  switch (card.card) {
    case 'fork':
      return list(reasons, card.key.reason);
    case 'price':
    case 'compare':
    case 'note':
      return list(choices, card.key.answer);
    default:
      return undefined;
  }
}

/** Longer than every other choice. */
export function isLongest(item: Card): boolean | undefined {
  const found = rightIn(item);
  if (!found) return undefined;
  const length = (id: string) => found.from.find((one) => one.id === id)?.text.length ?? 0;
  return found.from.every(({ id }) => id === found.right || length(id) < length(found.right));
}

const percent = (part: number, whole: number) =>
  `${part} of ${whole}${whole === 0 ? '' : ` (${Math.round((part / whole) * 100)}%)`}`;

/** How often each value comes, the most frequent first. */
const tally = (values: readonly string[]) =>
  [...Map.groupBy(values, (value) => value)]
    .map(([value, same]) => ({ value, count: same.length }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
const tallied = (values: readonly string[]) =>
  tally(values)
    .map(({ value, count }) => `${value} ${count}`)
    .join(', ') || 'none';

const domainsOf = (card: Scenario) =>
  card.card === 'compare' ? card.cases.map(({ domain }) => domain) : [card.domain];

export function countsText(items: readonly BlindItem[]): string {
  const cards = items.filter(isCard);
  const ofKind = (kind: CardKind) => cards.filter(({ source }) => source.card.card === kind);

  const longest = (list: readonly Card[]) => {
    const known = list.map(isLongest).filter((one) => one !== undefined);
    return percent(known.filter(Boolean).length, known.length);
  };
  const listed = cards.flatMap((item) => {
    const found = rightIn(item);
    return found ? [found.from.findIndex(({ id }) => id === found.right) + 1] : [];
  });
  const letters = cards.flatMap(({ source: { card } }) =>
    card.card === 'fork' || card.card === 'messy' ? [card.key.answer] : [],
  );
  const shifts = ofKind('shift').flatMap(({ source: { card } }) =>
    card.card === 'shift' ? [card.key.answer] : [],
  );
  const muchLess = shifts.filter((direction) => direction === 'much-less').length;
  const subjects = Map.groupBy(cards, ({ subject }) => subject);

  return [
    `${cards.length} cards: ${tallied(cards.map(({ source }) => source.card.card))}`,
    '',
    `The right choice is the longest in ${longest(cards)}; a third is chance, two in five the most:`,
    `  reasons of forks ${longest(ofKind('fork'))}`,
    `  prices ${longest(ofKind('price'))}`,
    `  compare cards ${longest(ofKind('compare'))}`,
    `  notes ${longest(ofKind('note'))}`,
    `Where it stands in the app's order: ${tallied(listed.map((place) => `place ${place}`))}`,
    `The right option of forks and messy cases: ${tallied(letters)}`,
    '',
    `Shifts: ${tallied(shifts)}; much-less is ${percent(muchLess, shifts.length)}, a third at most`,
    '',
    'Each decision and note, with its cards and their domains:',
    ...[...subjects]
      .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
      .flatMap(([subject, list]) => {
        const domains = tally(list.flatMap(({ source }) => domainsOf(source.card)));
        const same = tallied(list.map(({ source }) => source.card.card));
        return [
          `  ${subject}: ${same}; longest in ${longest(list)}`,
          `    ${domains.length} domains: ${domains.map(({ value, count }) => (count > 1 ? `${value} ${count}` : value)).join(', ')}`,
        ];
      }),
  ].join('\n');
}
