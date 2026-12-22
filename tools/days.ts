// Runs the whole course day by day, as the app plans it, for a made-up learner, and tells how long the
// days are, what waits and when the course is done.
//   ./tradeoff days [right] [missed] [seed]   right answers and missed days, as shares (0.8 0.17 7)
import { cardSeconds, episodeSeconds, timesOf } from '../app/src/cards/reading.ts';
import { questionOf } from '../app/src/cards/question.ts';
import { readContent } from '../app/src/content/content.ts';
import { dayOf, totals } from '../app/src/day/day.ts';
import { placesOf } from '../app/src/schedule/boxes.ts';
import { addDays } from '../app/src/schedule/days.ts';
import { deckOf, topicOf } from '../app/src/schedule/deck.ts';
import {
  emptyHistory,
  recordAnswer,
  recordEpisode,
  recordSession,
} from '../app/src/schedule/history.ts';
import type { Scenario } from '../content/schema/index.ts';
import { loadContent } from './content/load.ts';

const [right = 0.8, missed = 1 / 6, seed = 7] = process.argv.slice(2).map(Number);
const START = '2027-01-04';
/** How long the learner goes on after the last episode. */
const AFTER = 200;

const content = readContent(
  Object.fromEntries(loadContent('content').map(({ path, text }) => [path, JSON.parse(text)])),
);
if (!content) throw new Error('content/ is empty');
const library = content;
const deck = deckOf(library, timesOf(library));
const scenarios = new Map(content.scenarios.map((one) => [one.id, one]));

let state = seed;
/** The same numbers in every run with the same seed. */
function random(): number {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
}

/** What a wrong answer to a card takes: more is told after it. */
function secondsWhenWrong(scenario: Scenario): number {
  if (scenario.card === 'ask') {
    const byWorth = [...scenario.questions].sort((a, b) => a.worth - b.worth);
    return cardSeconds(scenario, library, { picks: byWorth.slice(0, 2).map(({ id }) => id) });
  }
  const { key } = scenario;
  const holds = new Set<string>([
    key.answer,
    ...('accepted' in key ? key.accepted.map(({ answer }) => answer) : []),
  ]);
  const pick = questionOf(scenario, library).items.find(({ id }) => !holds.has(id));
  return cardSeconds(scenario, library, { picks: [pick?.id ?? key.answer] });
}

interface DayDone {
  day: number;
  /** What Today says as the day begins, and what the reading then takes, in minutes. */
  said: number;
  took: number;
  what: 'episode' | 'session' | 'reviews only';
  cards: number;
  /** Reviews due that did not fit, and for how many days the oldest has waited. */
  waiting: number;
  late: number;
  isOver: boolean;
}

function run() {
  let history = emptyHistory();
  let end = Infinity;
  const days: DayDone[] = [];
  for (let n = 1; n <= Math.min(end + AFTER, 1500); n++) {
    if (n > 1 && random() < missed) continue;
    const date = addDays(START, n - 1);
    let clock = new Date(`${date}T09:00`).getTime();
    const now = () => new Date((clock += 60_000));
    let day = dayOf(library, deck, history, now());
    const done: DayDone = {
      day: n,
      said: totals(day).secondsLeft / 60,
      took: 0,
      what: 'reviews only',
      cards: 0,
      waiting: 0,
      late: 0,
      isOver: n > end,
    };
    for (let { next } = day; next; { next } = day) {
      if (next.part === 'session') {
        const { number, decisions } = next.session;
        const places = placesOf(deck, history);
        // The chat finds one of its decisions weak.
        const weak = decisions.filter((one) => places.has(one)).slice(0, 1);
        done.what = 'session';
        done.took += (deck.sessions.find((one) => one.number === number)?.seconds ?? 0) / 60;
        history = recordSession(history, number, weak, now());
      } else if (next.part === 'episode') {
        done.what = 'episode';
        done.took += episodeSeconds(next.episode, library) / 60;
        history = recordEpisode(history, next.episode.id, now());
      } else {
        const scenario = scenarios.get(next.card.scenario);
        if (!scenario) throw new Error(`no card ${next.card.scenario}`);
        const isRight = random() < right;
        done.cards += 1;
        done.took += (isRight ? cardSeconds(scenario, library) : secondsWhenWrong(scenario)) / 60;
        const result = isRight ? 'right' : 'wrong';
        history = recordAnswer(history, { ...next.card, result, confidence: 'medium' }, now());
      }
      day = dayOf(library, deck, history, now());
    }
    // The final test, beside the day's time: the closing unit waits for it.
    if (day.waitsForTest) {
      for (const id of deck.finalTest) {
        const scenario = scenarios.get(id);
        if (!scenario) throw new Error(`no card ${id}`);
        const topic = topicOf(scenario);
        const card = { topic, scenario: id, card: scenario.card, part: 'final-test' } as const;
        history = recordAnswer(history, { ...card, result: 'right', confidence: 'medium' }, now());
      }
      day = dayOf(library, deck, history, now());
    }
    for (const { due, answers } of placesOf(deck, history).values()) {
      if (answers.length === 0 || due > date) continue;
      done.waiting += 1;
      done.late = Math.max(done.late, (Date.parse(date) - Date.parse(due)) / 86_400_000);
    }
    days.push(done);
    if (day.isCourseDone) end = Math.min(end, n);
  }
  const lastDay = addDays(START, end - 1);
  const reviews = history.answers.filter(({ part, day }) => part === 'review' && day <= lastDay);
  /** Reviews of a decision, or of a note, in the course: the mean of all there are. */
  const each = (kind: 'number' | 'string') =>
    reviews.filter(({ topic }) => typeof topic === kind).length /
    deck.topics.filter(({ id }) => typeof id === kind).length;
  return { days, end, eachDecision: each('number'), eachNote: each('string') };
}

const at = (values: readonly number[], share: number) =>
  Math.round([...values].sort((a, b) => a - b)[Math.floor(share * (values.length - 1))] ?? 0);

const { days, end, eachDecision, eachNote } = run();
const course = days.filter(({ isOver }) => !isOver);
const row = (name: string, some: readonly DayDone[]) => {
  const said = some.map((one) => one.said);
  const took = some.map((one) => one.took);
  return {
    days: name,
    count: some.length,
    'said: middle, longest': `${at(said, 0.5)}, ${at(said, 1)}`,
    'took: 1 in 10 under, middle, 1 in 10 over, longest': [0.1, 0.5, 0.9, 1]
      .map((share) => at(took, share))
      .join(', '),
    'over 21 min': took.filter((one) => one > 21).length,
    cards: at(
      some.map((one) => one.cards),
      0.5,
    ),
    'left waiting: middle, most': [0.5, 1]
      .map((s) =>
        at(
          some.map((o) => o.waiting),
          s,
        ),
      )
      .join(', '),
    'latest, days': at(
      some.map((one) => one.late),
      1,
    ),
  };
};
const forReviews = course.filter(({ what }) => what === 'reviews only').length;
console.log(
  `${Math.round(right * 100)}% right, ${Math.round(missed * 100)}% of days missed: ` +
    `the ${content.episodes.length} episodes take ${end} days, ${course.length} of them learned, ` +
    `${forReviews} (${Math.round((100 * forReviews) / course.length)}%) for reviews only; ` +
    `${eachDecision.toFixed(1)} reviews of each decision, ${eachNote.toFixed(1)} of each note`,
);
console.table([
  row('all of the course', course),
  row(
    'with an episode',
    course.filter(({ what }) => what === 'episode'),
  ),
  row(
    'with an AI session',
    course.filter(({ what }) => what === 'session'),
  ),
  row(
    'reviews only',
    course.filter(({ what }) => what === 'reviews only'),
  ),
  ...[0, 1, 2, 3].map((quarter) =>
    row(
      `quarter ${quarter + 1}`,
      course.slice((quarter * course.length) / 4, ((quarter + 1) * course.length) / 4),
    ),
  ),
  row(
    '60 days after it',
    days.filter(({ isOver, day }) => isOver && day <= end + 60),
  ),
  row(
    'and then',
    days.filter(({ day }) => day > end + 60),
  ),
]);
console.log(
  `the first days took: ${days
    .slice(0, 10)
    .map(({ took }) => Math.round(took))
    .join(', ')}`,
);
