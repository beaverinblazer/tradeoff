// FIXTURE: a made-up course of the real one's size, and learners in the middle of it. Its first
// decision is as full as the fullest one planned. None of it is course content.
import { Course, Decision, Episode, Note, Scenario, Source } from '@tradeoff/content/schema';
import type { Content } from '../content/content.ts';
import { addDays } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { Learner } from '../schedule/fixture.ts';
import type { PlannedCard } from '../schedule/plan.ts';

const range = (count: number, from = 1) => Array.from({ length: count }, (_, i) => from + i);
const pick = <T>(list: readonly T[], i: number): T => {
  const item = list[i % list.length];
  if (item === undefined) throw new Error('an empty list');
  return item;
};

const UNITS = [
  'Scale and choosing',
  'APIs',
  'Traffic and caching',
  'Storing data',
  'Services and messages',
  'Who may do what',
  'When things are slow or full',
  'Running it and changing it',
  'Exactly right',
  'Apps and real time',
  'Search and places',
  'Copies',
  'Splitting',
  'Surviving, and what it costs',
  'Data that flows',
  'Personal data',
  'AI features',
  'AI agents',
  'The capstone',
  'What the test asked',
];
const CAPSTONE = 19;
export const CLOSING = 20;
/** The decision with everything in it. */
export const FULLEST = 1;
/** The smallest one the schema allows, but for its length. */
export const PLAIN = 2;
export const CONTROLS = [90, 91, 92, 93, 94];

const cite = (...ids: number[]) =>
  ids.map((id) => ({
    source: `fixture-source-${id}`,
    for: pick(
      [
        'lazy loading, write-through and expiry, with the cost of each',
        'indexes speed up reads but add work to every change',
        'when a precomputed view fits and when it does not (unofficial copy)',
      ],
      id,
    ),
  }));

const sources = range(7).map((id) =>
  Source.parse({
    id: `fixture-source-${id}`,
    title: pick(
      [
        'FIXTURE: caching strategies',
        'FIXTURE: automated decisions about individuals, guidelines of the working party (2018)',
        'FIXTURE: Maxjourney, a million users in one server (2023)',
      ],
      id,
    ),
    url: `https://example.com/${id}`,
    kind: 'docs',
    opened: '2026-12-01',
  }),
);

const OPTIONS = [
  {
    id: 'A',
    name: 'Cache-aside with expiry (such as Redis)',
    winsWhen: 'The same few items are read again and again, and slightly old is fine.',
    costs: 'A second store to run, and a slow first read after every expiry.',
  },
  {
    id: 'B',
    name: 'Write-through cache',
    winsWhen:
      'The same items are read again and again, a change must be there on the very next read, that read must be fast too, and all writes go through one place.',
    costs: 'Every write waits for two stores, and the cache fills with what nobody reads.',
  },
  {
    id: 'C',
    name: 'Read replicas',
    winsWhen: 'Reads vary too much to cache, and slightly old is fine.',
    costs: 'A whole copy of the database for each replica, and reads that are a little behind.',
  },
  {
    id: 'D',
    name: 'Precomputed (materialised) view',
    winsWhen: 'The query is slow because it combines a lot of data, and its shape is known.',
    costs: 'Storage, work on every refresh, and a new view for every new question.',
  },
  {
    id: 'E',
    name: 'No new part: index and tune the main database',
    winsWhen:
      'The pain comes from a few badly served queries, whatever the load, and the table can bear the extra work each index adds to every write.',
    costs: 'Slower writes, and a limit you will meet if the total load goes on growing.',
  },
];

const row = (name: string, ...values: string[]) => ({
  name,
  values: Object.fromEntries(OPTIONS.map(({ id }, i) => [id, values[i]])),
});

const DIMENSIONS = [
  row(
    'latency of a read',
    'About 1 ms on a hit; a miss is slower than before',
    'About 1 ms, also right after a change',
    'As fast as the database itself',
    'One simple read, however heavy the query was',
    'From seconds to milliseconds for the queries it serves',
  ),
  row(
    'freshness',
    'Up to the expiry behind',
    'Current',
    'Usually under a second behind',
    'As old as the last refresh',
    'Current',
  ),
  row(
    'throughput',
    'About 100,000 reads a second on one node (2026)',
    'The same for reads; writes are slower',
    'Grows with each replica, for reads only',
    'High for the one question it answers',
    'What one machine can do',
  ),
  row(
    'consistency',
    'Can show an old value',
    'Holds if every write goes through it',
    'You may not see your own write',
    'All of it from one moment',
    'As the database promises',
  ),
  row(
    'replay',
    'None',
    'None',
    'None: it is a copy, not a history',
    'Can be built again from the tables',
    'None',
  ),
  row(
    'fan-out',
    'Any number of readers',
    'Any number of readers',
    'A handful of replicas before copying slows down',
    'Any number of readers',
    'Limited by connections',
  ),
  row(
    'cost',
    'Memory for the hot items',
    'Memory for every item written',
    'A full machine and disk for each',
    'Storage and refresh time',
    'Nearly nothing',
  ),
  row(
    'operating effort',
    'One more system, and a plan for when it is empty',
    'One more system on the path of every write',
    'Failover and lag to watch',
    'A refresh that can fail quietly',
    'A look at the query plans now and then',
  ),
  row(
    'team skill',
    'Common',
    'Less common: easy to get wrong',
    'Common where the database is managed',
    'Good SQL',
    'Good SQL',
  ),
];

const QUESTIONS = [
  'FIXTURE: which index does this query need?',
  'FIXTURE: we want to use data for something it was not collected for. May we?',
  'FIXTURE: one application or several services?',
  'FIXTURE: the agent reads text from strangers. How do we keep that text from steering it?',
  'FIXTURE: how does an outside system or a screen learn that something changed?',
];

const small = (number: number, unit: number) => ({
  number,
  unit,
  area: 'storing-data',
  question: pick(QUESTIONS, number),
  options: OPTIONS.slice(0, 3).map((option) => ({ ...option, givenAwayBy: [] })),
  dimensions: DIMENSIONS.slice(0, 4).map(({ name, values: { A, B, C } }) => ({
    name,
    values: { A, B, C },
  })),
  whatDecides: ['how often the same thing is read'],
  whatFlips: ['varied filters move A to C'],
  lens: {
    questions: ['How old may an answer be?'],
    warningSigns: ['Nobody has measured anything'],
    strongAnswer: 'Names the read that hurts and how old its answer may be.',
  },
  sources: cite(1),
});

const fullest = {
  ...small(FULLEST, 1),
  question: 'FIXTURE: how do we make reads fast for hot data?',
  options: OPTIONS.map((option) => ({ ...option, givenAwayBy: [] })),
  dimensions: DIMENSIONS,
  whatDecides: [
    'how often the same thing is read',
    'how old an answer may be',
    'whether a few queries are slow or the total load is high',
    'who writes, and through how many places',
    'whether its results become the next input',
  ],
  whatFlips: [
    'a query plan that reads the whole table moves anything to E',
    '“it must be there, and fast, on the very next read” moves A to B',
    'varied filters move A to C',
  ],
  confusedWith: [2, 3, 4, 5, 20, 21, 40, 41].map((decision, i) => ({
    decision,
    why: pick(
      [
        'That one asks where the copy lives, not whether to have one.',
        'A slow read is not yet a reason to change databases.',
        'Copies help reads; splitting helps writes.',
      ],
      i,
    ),
  })),
  keepInMind: [
    'Write-through and deleting on write both answer “a change must show soon”. Write-through wins when the first read after a change must be fast, deleting when one slow read is fine.',
    'A cache that is empty after a restart sends the whole load to the database.',
  ],
  lens: {
    questions: [
      'Which read is slow, and how often is the same thing asked?',
      'How old may the answer be before somebody is harmed or annoyed?',
      'What happens to the database when the cache is empty at noon?',
      'Who else writes to this table, and do they know about the cache?',
      'What did the query plan say before we added anything?',
    ],
    warningSigns: [
      'A cache is proposed before anyone has read a query plan',
      'Nobody can say how old an answer may be',
      'The hit rate is a hope, not a number',
      'Two services write, and only one of them clears the cache',
    ],
    strongAnswer:
      '“Nine of ten reads ask for the same 200 menus, and a menu may be a minute old. So we keep them for a minute, one request at a time fills a gap, and if the hit rate falls under 80% we look again. If menus had to be right on the next read, I would write through instead.”',
  },
  contested: {
    why: 'Some hold that a replica is the safer first step, because there is nothing to correct by hand. Others say that most teams first need an index, and that both copies only hide the slow query. They split on what to try first, not on what each one does.',
  },
  checked: '2026-12-01',
  sources: cite(1, 2, 3, 4, 5, 6, 7, 1),
  ddia: [2, 3, 4, 13],
};

const decisions = [
  fullest,
  ...range(81, 2).map((number) => small(number, 1 + Math.floor(((number - 1) * 18) / 82))),
  ...CONTROLS.map((number) => ({
    ...small(number, CLOSING),
    question: `FIXTURE: control ${number}?`,
  })),
].map((one) => Decision.parse(one));

/** Notes 1 to 6 belong to the fullest decision, and the rest to the others in turn. */
const NOTES = 240;
const noteId = (n: number) => `fixture-note-${n}`;
const servedBy = (n: number) => (n <= 6 ? FULLEST : 2 + (n % 81));
const notes = range(NOTES).map((n) =>
  Note.parse({
    id: noteId(n),
    area: 'storing-data',
    title: pick(['FIXTURE: what an average hides', 'FIXTURE: how a cache forgets'], n) + ` (${n})`,
    text: 'A made-up fact in its first line, as long as most facts are when they are written down.\nA second line with what follows from it for a system under load, and a number: about 10 ms (2026).',
    decisions: [servedBy(n)],
    ...(n === 1 && { checked: '2026-11-30', ddia: [6] }),
    sources: cite(1 + (n % 7), 1 + ((n + 1) % 7)),
  }),
);

/** The last note of the fullest decision comes later than the decision itself. */
export const LATE_NOTE = notes[5]?.title ?? '';
const LATE_EPISODE = 'teach-30';

const exercise = {
  kind: 'estimate',
  question: 'FIXTURE',
  unit: 'a second',
  key: { low: 1, high: 2, why: 'FIXTURE' },
};
const episode = (id: string, unit: number, place: number, more: object = {}) =>
  Episode.parse({ id, unit, place, title: 'FIXTURE', story: 'FIXTURE', exercise, ...more });

const episodes = [
  ...decisions
    .filter(({ unit }) => unit !== CLOSING)
    .map(({ number, unit }) =>
      episode(`teach-${number}`, unit, number, {
        ladder: { decision: number, steps: [1, 2] },
        notes: notes
          .filter((note) => note.decisions.includes(number) && note.title !== LATE_NOTE)
          .map(({ id }) => id)
          .concat(`teach-${number}` === LATE_EPISODE ? [noteId(6)] : []),
      }),
    ),
  ...range(41).map((n) => episode(`story-${n}`, 1 + (n % 18), 100 + n)),
  ...range(7).map((n) => episode(`capstone-${n}`, CAPSTONE, n)),
  ...CONTROLS.map((number, i) =>
    episode(`teach-${number}`, CLOSING, i + 1, { ladder: { decision: number, steps: [1] } }),
  ),
  ...range(3).map((n) => episode(`closing-${n}`, CLOSING, 10 + n)),
];

const made = {
  id: 'fixture',
  decision: FULLEST,
  domain: 'domain-1',
  text: 'FIXTURE: a shop has ten menus, two people and one server.',
};
const answer = { answer: 'A', why: 'FIXTURE', cost: 'FIXTURE', whatFlips: 'FIXTURE' };
const key = { ...answer, runs: ['A', 'A', 'A'], sources: cite(1) };
const fork = {
  ...made,
  card: 'fork',
  reasons: [
    { id: 'first', text: 'FIXTURE: the menus are read again and again' },
    { id: 'second', text: 'FIXTURE: nobody has measured anything' },
  ],
  key: { ...key, reason: 'first', decidedBy: ['ten menus'] },
};
const messy = {
  ...made,
  card: 'messy',
  constraints: ['ten menus', 'two people', 'one server'],
  key,
};

/** Six forks and a messy case for each decision. */
const card = (decision: number, n: number) =>
  Scenario.parse({
    ...(n === 7 ? messy : fork),
    id: `d-${decision}-${n}`,
    decision,
    domain: `domain-${n}`,
  });

export const course: Content = {
  course: Course.parse({
    units: UNITS.map((title, i) => ({
      number: i + 1,
      title,
      kind: i + 1 === CLOSING ? 'closing' : i + 1 === CAPSTONE ? 'capstone' : 'normal',
    })),
    domains: range(12).map((n) => ({ id: `domain-${n}`, name: `FIXTURE ${n}` })),
    tests: { weekZero: ['test-90', 'test-1'], final: ['test-90', 'test-1'] },
  }),
  domains: range(12).map((n) => ({ id: `domain-${n}`, name: `FIXTURE ${n}` })),
  ladders: [],
  diagrams: [],
  sessions: [],
  decisions,
  notes,
  sources,
  episodes,
  scenarios: [
    ...decisions.flatMap(({ number }) => range(7).map((n) => card(number, n))),
    { ...card(90, 1), id: 'test-90' },
    { ...card(1, 1), id: 'test-1' },
  ],
};

const deck = deckOf(course);
export const FIRST_DAY = '2026-12-22';

/** A number from 0 to 1 that looks random and is the same every time. */
function dice() {
  let seed = 7;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

/** Someone who learns on five days a week for some weeks, does all of each day, and knows when they are sure. */
export function learnerAfter(weeks: number): Learner {
  const roll = dice();
  const one = new Learner(deck, FIRST_DAY);
  const answers = (card: PlannedCard) => {
    const sure = roll();
    const confidence = sure < 0.25 ? 'low' : sure < 0.6 ? 'medium' : 'high';
    const chance = { low: 0.65, medium: 0.85, high: 0.95 }[confidence];
    one.answers(card, roll() < chance ? 'right' : roll() < 0.4 ? 'partial' : 'wrong', confidence);
  };
  for (let day = 0; day < weeks * 7; day++) {
    if (day % 7 > 4) continue;
    one.on(addDays(FIRST_DAY, day));
    const { reviews, messy, fresh, episode: next } = one.plan;
    for (const planned of [...reviews, ...(messy ? [messy] : []), ...fresh]) answers(planned);
    if (next !== undefined) one.does(next);
  }
  return one;
}

/** Someone who has done these episodes, a day after the last. */
export const after = (...ids: string[]) =>
  new Learner(deck, FIRST_DAY).does(...ids).on('2026-12-23');

/** Every episode before the final test. */
export const upToFinalTest = () =>
  after(...deck.episodes.filter(({ closing }) => !closing).map(({ id }) => id));

/** Everything done: in the final test the control was right, and the taught decision was not. */
export const afterTheCourse = () => {
  const right = { ...testCard('test-90', 90), picks: ['A'], reason: 'first' };
  const wrong = { ...testCard('test-1', 1), picks: ['B'], reason: 'second' };
  const last = deck.episodes.filter(({ closing }) => closing).map(({ id }) => id);
  return upToFinalTest()
    .answers(right)
    .answers(wrong, 'wrong')
    .does(...last);
};

/** Answers a scenario of the final test. */
export const testCard = (scenario: string, topic: number): PlannedCard => ({
  topic,
  scenario,
  card: 'fork',
  part: 'final-test',
});
