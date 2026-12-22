// Which scenario a topic comes back with.
import type { LocalDay } from './days.ts';
import type { PracticeCard, Topic } from './deck.ts';
import type { Answer } from './history.ts';

/** A scenario the learner has met, or is about to. */
export type Use = Pick<Answer, 'scenario' | 'day'>;

/** Where in a topic's past a scenario was last met; -1 when it never was. */
export const lastMet = (card: PracticeCard, uses: readonly Use[]) =>
  uses.findLastIndex(({ scenario }) => scenario === card.id);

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
  const usedToday = new Set(uses.filter(({ day }) => day === today).map((use) => use.scenario));
  const met = uses.flatMap((use) => cards.filter(({ id }) => id === use.scenario));
  const lastDomains = met.at(-1)?.domains ?? [];
  const count = (test: (card: PracticeCard) => boolean) => met.filter(test).length;

  return cards
    .filter(({ id, kind }) => (kind === 'messy') === isMessy && !usedToday.has(id))
    .sort(
      byRules(
        (card) => lastMet(card, uses),
        ({ domains }) => domains.filter((domain) => lastDomains.includes(domain)).length,
        ({ kind }) => count((card) => card.kind === kind),
        ({ domains }) => count((card) => card.domains.some((domain) => domains.includes(domain))),
        ({ kind }) => KIND_ORDER.indexOf(kind),
      ),
    )[0];
}
