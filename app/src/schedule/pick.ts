// Which scenario a topic comes back with.
import type { LocalDay } from './days.ts';
import type { PracticeCard, Topic } from './deck.ts';
import type { Answer } from './history.ts';

/** A scenario the learner has met, or is about to. */
export type Use = Pick<Answer, 'scenario' | 'day'>;

/** The order kinds are met in, when nothing else decides. */
const KIND_ORDER: readonly string[] = ['fork', 'price', 'shift', 'ask', 'compare', 'note', 'messy'];

/** The better of two by the first rule that tells them apart; each rule prefers the lower. */
const byRules =
  <T>(...rules: ((one: T) => number)[]) =>
  (a: T, b: T): number => {
    for (const rule of rules) {
      const difference = rule(a) - rule(b);
      if (difference !== 0) return difference;
    }
    return 0;
  };

/**
 * A topic's next scenario, a messy case or any other: one never seen, from another domain than the last one, of the
 * kind met least; or, when all have been seen, the one seen longest ago. Never one already seen
 * today. `uses` is the topic's past, in order.
 */
export function pickCard(
  { cards }: Pick<Topic, 'cards'>,
  isMessy: boolean,
  uses: readonly Use[],
  today: LocalDay,
): PracticeCard | undefined {
  const lastUse = new Map(uses.map(({ scenario }, i) => [scenario, i]));
  const usedToday = new Set(uses.filter(({ day }) => day === today).map((use) => use.scenario));
  const met = uses.flatMap((use) => cards.filter(({ id }) => id === use.scenario));
  const lastDomains = met.at(-1)?.domains ?? [];
  const count = (test: (card: PracticeCard) => boolean) => met.filter(test).length;

  return cards
    .filter(({ id, kind }) => (kind === 'messy') === isMessy && !usedToday.has(id))
    .sort(
      byRules(
        ({ id }) => lastUse.get(id) ?? -1,
        ({ domains }) => domains.filter((domain) => lastDomains.includes(domain)).length,
        ({ kind }) => count((card) => card.kind === kind),
        ({ domains }) => count((card) => card.domains.some((domain) => domains.includes(domain))),
        ({ kind }) => KIND_ORDER.indexOf(kind),
      ),
    )[0];
}

export const isSeen = (card: PracticeCard, uses: readonly Use[]) =>
  uses.some(({ scenario }) => scenario === card.id);
