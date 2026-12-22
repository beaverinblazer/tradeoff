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
import { MOCK_REVIEW_SECONDS, SESSION_SECONDS } from './rules.ts';

/** The content the scheduler reads; the app's own content fits as it is. */
export interface Content {
  course: Pick<Course, 'units' | 'tests'>;
  decisions: readonly Pick<Decision, 'number' | 'unit' | 'confusedWith'>[];
  notes: readonly Pick<Note, 'id' | 'decisions'>[];
  scenarios: readonly CardOf<Scenario>[];
  episodes: readonly Pick<Episode, 'id' | 'unit' | 'place' | 'ladder' | 'notes'>[];
  sessions: readonly Pick<Session, 'number' | 'kind' | 'after'>[];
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
  /** The episodes that must be done before it is practised. */
  taughtBy: readonly string[];
  /** Its practice, messy cases included. */
  cards: readonly PracticeCard[];
  confusedWith: ReadonlySet<TopicId>;
}

export interface PlannedSession {
  number: number;
  /** The episode it follows; none for the mock review before the course. */
  after: string | undefined;
  /** A mock review: its day has an episode too. */
  isExtra: boolean;
  seconds: number;
}

export interface Deck {
  /** In course order. */
  topics: readonly Topic[];
  /** In course order. */
  episodes: readonly { id: string; closing: boolean }[];
  /** AI sessions, in course order. */
  sessions: readonly PlannedSession[];
  /** The closing unit's decisions, untaught until the final test is done. */
  controls: ReadonlySet<TopicId>;
  finalTest: readonly string[];
}

const topicOf = (scenario: Content['scenarios'][number]): TopicId =>
  scenario.card === 'note' ? scenario.note : scenario.decision;

export function deckOf({ course, decisions, notes, scenarios, episodes, sessions }: Content): Deck {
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

  const topic = (id: TopicId, taughtBy: typeof ordered): Topic => ({
    id,
    taughtBy: taughtBy.map((episode) => episode.id),
    cards: practice.get(id) ?? [],
    confusedWith: confused.get(id) ?? new Set(),
  });
  // Only the closing unit may open one of its own, whatever an earlier episode names.
  const mayTeach = (isControl: boolean) => (episode: { unit: number }) =>
    !isControl || episode.unit === closingUnit;
  const topics = [
    ...decisions.map(({ number }) =>
      topic(
        number,
        ordered
          .filter(mayTeach(controls.has(number)))
          .filter((episode) => episode.ladder?.decision === number),
      ),
    ),
    ...notes.map((note) =>
      topic(
        note.id,
        ordered
          .filter(
            mayTeach(
              note.decisions.length > 0 && note.decisions.every((number) => controls.has(number)),
            ),
          )
          .filter((episode) => episode.notes.includes(note.id))
          // The first episode that shows a note teaches all of it.
          .slice(0, 1),
      ),
    ),
  ].filter(({ cards, taughtBy }) => cards.length > 0 && taughtBy.length > 0);

  const place = new Map(ordered.map((episode, i) => [episode.id, i]));
  const opens = ({ taughtBy }: Topic) => place.get(taughtBy.at(-1) ?? '') ?? 0;
  const isMock = ({ kind }: Content['sessions'][number]) => kind === 'mock-review';
  const follows = ({ after }: Content['sessions'][number]) => place.get(after ?? '') ?? -1;
  return {
    topics: topics.sort((a, b) => opens(a) - opens(b)),
    episodes: ordered.map(({ id, unit }) => ({ id, closing: unit === closingUnit })),
    // A mock review comes after the session that closes the unit.
    sessions: [...sessions]
      .sort((a, b) => follows(a) - follows(b) || Number(isMock(a)) - Number(isMock(b)))
      .map((session) => ({
        number: session.number,
        after: session.after,
        isExtra: isMock(session),
        seconds: isMock(session) ? MOCK_REVIEW_SECONDS : SESSION_SECONDS,
      })),
    controls,
    finalTest: course.tests.final,
  };
}
