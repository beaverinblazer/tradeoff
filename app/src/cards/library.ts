// The content a card points at, and how to find it.
import type { Citation, Course, Decision, Note, Scenario, Source } from '@tradeoff/content/schema';

export interface Library {
  domains: Course['domains'];
  decisions: readonly Decision[];
  notes: readonly Note[];
  sources: readonly Source[];
}

/** Anything named in the content exists: the content check refuses the rest. */
export function found<T>(item: T | undefined, what: string): T {
  if (item === undefined) throw new Error(`the content has no ${what}`);
  return item;
}

export const decisionOf = (number: number, { decisions }: Library): Decision =>
  found(
    decisions.find((decision) => decision.number === number),
    `decision ${number}`,
  );

export const domainName = (id: string, { domains }: Library): string =>
  found(
    domains.find((domain) => domain.id === id),
    `domain "${id}"`,
  ).name;

/** Each source once, however many things it is cited for. */
export const sourcesOf = (citations: readonly Citation[], { sources }: Library): Source[] =>
  [...new Set(citations.map(({ source }) => source))].map((id) =>
    found(
      sources.find((source) => source.id === id),
      `source "${id}"`,
    ),
  );

export const optionOf = (decision: Decision, id: string) =>
  found(
    decision.options.find((option) => option.id === id),
    `option ${id} in decision ${decision.number}`,
  );

/** An option as the learner sees it, by its letter: "B. Queue". */
export const optionNames = (decision: Decision) => (id: string) =>
  `${id}. ${optionOf(decision, id).name}`;

/** The day a card's fast-moving content was last checked. */
export const checkedOn = (scenario: Scenario, library: Library): string | undefined =>
  scenario.card === 'note'
    ? found(
        library.notes.find((note) => note.id === scenario.note),
        `note "${scenario.note}"`,
      ).checked
    : decisionOf(scenario.decision, library).checked;
