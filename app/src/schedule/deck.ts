// The course as the scheduler sees it: topics in course order, each with its practice.
import type {
  CardKind,
  Course,
  Decision,
  Episode,
  Note,
  Scenario,
  Session,
} from '@tradeoff/content/schema';
import type { TopicId } from './history.ts';
import { type AnswerKind, SESSION_SECONDS, TYPICAL } from './rules.ts';

/** The content the scheduler reads; the app's own content fits as it is. */
export interface Content {
  course: Pick<Course, 'units' | 'tests'>;
  decisions: readonly Pick<Decision, 'number' | 'unit' | 'confusedWith'>[];
  notes: readonly Pick<Note, 'id' | 'decisions'>[];
  scenarios: readonly CardOf<Scenario>[];
  episodes: readonly Pick<Episode, 'id' | 'unit' | 'place' | 'ladder' | 'notes'>[];
  sessions: readonly Pick<Session, 'number' | 'kind' | 'after' | 'decisions'>[];
}

/** A scenario without its text and key. */
type CardOf<S> = S extends { cases: unknown }
  ? Pick<S, Extract<keyof S, 'id' | 'card' | 'decision' | 'cases'>>
  : Pick<S, Extract<keyof S, 'id' | 'card' | 'decision' | 'note' | 'domain'>>;

export interface PracticeCard {
  id: string;
  kind: CardKind;
  domains: readonly string[];
}

export interface Topic {
  id: TopicId;
  /** The episodes that teach it, in course order: a decision needs all of them, a note any one. */
  taughtBy: readonly string[];
  /** Its practice, messy cases included. */
  cards: readonly PracticeCard[];
  confusedWith: ReadonlySet<TopicId>;
}

export interface PlannedSession {
  number: number;
  /** The episode it follows; none for the mock review of week 0. */
  after: string | undefined;
  /** That episode, and those that teach the decisions it can find weak. */
  needs: readonly string[];
  /** The decisions it is about. */
  decisions: readonly number[];
  /** A mock review: offered beside the day, and never in it. */
  isExtra: boolean;
  seconds: number;
}

/** About how long things take, in seconds. */
export interface Times {
  card: (card: { scenario: string; card: AnswerKind }) => number;
  episode: (id: string) => number;
}

/** For who needs no more than the course's order. */
const typical: Times = { card: ({ card }) => TYPICAL[card], episode: () => TYPICAL.episode };

export interface Deck {
  times: Times;
  /** In course order. */
  topics: readonly Topic[];
  /** In course order. */
  episodes: readonly { id: string; closing: boolean }[];
  /** AI sessions, in course order. */
  sessions: readonly PlannedSession[];
  /** The closing unit's decisions, untaught until the final test is done. */
  controls: ReadonlySet<TopicId>;
  finalTest: readonly string[];
  /** The scenarios of the first test, before the course, each with what it is about. */
  firstTest: readonly { scenario: string; topic: TopicId }[];
  /** The episodes that teach each decision and note, also of those without practice. */
  taughtBy: ReadonlyMap<TopicId, readonly string[]>;
}

/** What a scenario is about: a decision, or a note. */
export const topicOf = (scenario: Content['scenarios'][number]): TopicId =>
  scenario.card === 'note' ? scenario.note : scenario.decision;

export function deckOf(
  { course, decisions, notes, scenarios, episodes, sessions }: Content,
  times = typical,
): Deck {
  const closingUnit = course.units.find((unit) => unit.kind === 'closing')?.number;
  const controls = new Set<TopicId>(
    decisions.filter((decision) => decision.unit === closingUnit).map(({ number }) => number),
  );
  const ordered = [...episodes].sort((a, b) => a.unit - b.unit || a.place - b.place);

  // Kept for the tests, so never practice.
  const kept = new Set([...course.tests.weekZero, ...course.tests.final]);
  const practice = new Map<TopicId, PracticeCard[]>();
  for (const scenario of scenarios) {
    if (kept.has(scenario.id)) continue;
    const domains =
      scenario.card === 'compare' ? scenario.cases.map((one) => one.domain) : [scenario.domain];
    const topic = topicOf(scenario);
    const card = { id: scenario.id, kind: scenario.card, domains };
    practice.set(topic, [...(practice.get(topic) ?? []), card]);
  }

  // Confusion goes both ways, whichever of the two names the other.
  const confused = new Map<TopicId, Set<TopicId>>(decisions.map((d) => [d.number, new Set()]));
  for (const { number, confusedWith } of decisions) {
    for (const { decision } of confusedWith) {
      confused.get(number)?.add(decision);
      confused.get(decision)?.add(number);
    }
  }

  // Only the closing unit may open one of its own, whatever an earlier episode names.
  const mayTeach = (isControl: boolean) => (episode: { unit: number }) =>
    !isControl || episode.unit === closingUnit;
  const idsOf = (taught: typeof ordered) => taught.map(({ id }) => id);
  const taughtBy = new Map<TopicId, readonly string[]>([
    ...decisions.map(
      ({ number }) =>
        [
          number,
          idsOf(
            ordered
              .filter(mayTeach(controls.has(number)))
              .filter((episode) => episode.ladder?.decision === number),
          ),
        ] as const,
    ),
    ...notes.map(
      (note) =>
        [
          note.id,
          idsOf(
            ordered
              .filter(
                mayTeach(
                  note.decisions.length > 0 &&
                    note.decisions.every((number) => controls.has(number)),
                ),
              )
              .filter((episode) => episode.notes.includes(note.id)),
          ),
        ] as const,
    ),
  ]);
  const topics = [...taughtBy]
    .map(([id, episodesOf]): Topic => ({
      id,
      taughtBy: episodesOf,
      cards: practice.get(id) ?? [],
      confusedWith: confused.get(id) ?? new Set(),
    }))
    .filter((topic) => topic.cards.length > 0 && topic.taughtBy.length > 0);

  const place = new Map(ordered.map((episode, i) => [episode.id, i]));
  const opens = ({ id, taughtBy }: Topic) =>
    place.get(taughtBy.at(typeof id === 'string' ? 0 : -1) ?? '') ?? 0;
  const isMock = ({ kind }: Content['sessions'][number]) => kind === 'mock-review';
  const follows = ({ after }: Content['sessions'][number]) => place.get(after ?? '') ?? -1;
  return {
    times,
    topics: topics.sort((a, b) => opens(a) - opens(b)),
    episodes: ordered.map(({ id, unit }) => ({ id, closing: unit === closingUnit })),
    // A mock review comes after the session that closes the unit.
    sessions: [...sessions]
      .sort((a, b) => follows(a) - follows(b) || Number(isMock(a)) - Number(isMock(b)))
      .map((session) => ({
        number: session.number,
        after: session.after,
        needs: [
          ...(session.after === undefined ? [] : [session.after]),
          ...session.decisions.flatMap((number) => taughtBy.get(number) ?? []),
        ],
        decisions: session.decisions,
        isExtra: isMock(session),
        seconds: SESSION_SECONDS[session.kind],
      })),
    controls,
    finalTest: course.tests.final,
    firstTest: course.tests.weekZero.flatMap((id) => {
      const scenario = scenarios.find((one) => one.id === id);
      return scenario ? [{ scenario: id, topic: topicOf(scenario) }] : [];
    }),
    taughtBy,
  };
}
