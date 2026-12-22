// FIXTURE: a small made-up course, as its files, for the tests and the dev server. It has every kind
// of exercise and enough practice for some days, and passes the content check. No course content.
import type { Decision, Scenario } from '@tradeoff/content/schema';
import { cards, library } from '../cards/fixture.ts';
import { company } from '../diagram/fixture.ts';
import type { Content, Files } from './content.ts';
import { readContent } from './content.ts';

/** The day it passes the content check on: some of it has dates. */
export const FIXTURE_DAY = '2026-12-22';

const cite = [{ source: 'fixture-docs', for: 'FIXTURE: what the claim rests on' }];
const agreed = (answer: string) => ({ answer, runs: [answer, answer, answer] });

const DOMAINS = ['payments', 'logistics', 'clinics', 'energy', 'games', 'travel'];
const [base, fast] = library.decisions;
const CONTROLS = [90, 91, 92, 93, 94];

const control = (number: number): Decision | undefined =>
  base && {
    ...base,
    number,
    unit: 3,
    question: `FIXTURE: which way for the closing unit's decision ${number}?`,
  };

const step = (change: string, best: string, why: string, youPay: string) => ({
  change: `FIXTURE: ${change}`,
  best,
  why,
  youPay,
});
const STEPS = [
  step(
    'the customer waits on the screen for the kitchen’s yes or no.',
    'A',
    'Somebody waits, so the answer has to come at once.',
    'If the kitchen is down, the order fails.',
  ),
  step(
    'nobody waits any more: three other services only need to know.',
    'B',
    'Each service takes the news when it can.',
    'A broker to run, and the news is a little late.',
  ),
  {
    ...step(
      'analysts want to read last month’s orders again.',
      'C',
      'Only a log still has what was read before.',
      'Partitions and storage to look after.',
    ),
    contested: { why: 'Some would copy the orders to a warehouse and keep the queue.' },
  },
  step(
    'an order may never be saved without being announced.',
    'D',
    'The order and its news are saved in one step.',
    'A table to empty, and receivers that see repeats.',
  ),
];
const ladder = (decision: number, setting: string) => ({
  decision,
  setting: `FIXTURE: ${setting}`,
  steps: STEPS,
  sources: cite,
});

const reasons = [
  { id: 'crowd', text: 'Everybody comes in the same minute' },
  { id: 'cheap', text: 'It costs the least' },
  { id: 'known', text: 'The team knows it well' },
];

const episodes = [
  {
    id: 'fixture-lunch',
    unit: 1,
    place: 1,
    title: 'FIXTURE: twelve o’clock',
    story:
      'FIXTURE: at noon the menus stop opening. The company has 300 restaurants, and all of them serve lunch. Nobody has released anything today, and by one o’clock everything works again.',
    diagram: { id: company.id, step: 2 },
    exercise: {
      kind: 'fork',
      question: 'FIXTURE: what would you change first?',
      choices: [
        { id: 'keep-longer', text: 'Keep menus in the cache for longer', part: 'menu-cache' },
        { id: 'no-cache', text: 'Take the menu cache away', part: 'menu-cache' },
        { id: 'more-servers', text: 'Run a second server', part: 'server' },
        { id: 'add-queue', text: 'Put the orders in a queue' },
      ],
      reasons,
      key: {
        ...agreed('keep-longer'),
        reason: 'crowd',
        why: 'The menus run out of the cache at the moment when everybody asks for them.',
        accepted: [
          {
            answer: 'more-servers',
            reason: 'crowd',
            why: 'It helps as well, as long as the database can take what a second server asks.',
          },
        ],
      },
    },
    ladder: { decision: 13, steps: [1, 2] },
    notes: ['fixture-log', 'fixture-peak'],
  },
  {
    id: 'fixture-weak-point',
    unit: 1,
    place: 2,
    title: 'FIXTURE: the weak point',
    story: 'FIXTURE: payments now go through a partner, and the new plan promises 99.99%.',
    diagram: { id: company.id, step: 3 },
    exercise: {
      kind: 'flaw',
      question: 'FIXTURE: which part makes the promise impossible?',
      key: {
        ...agreed('payment-provider'),
        why: 'It works 99.9% of the time, and every order needs it.',
        accepted: [
          {
            answer: 'server-payment-provider',
            why: 'The order waits for the partner on this one.',
          },
        ],
      },
    },
    ladder: { decision: 13, steps: [3, 4] },
  },
  {
    id: 'fixture-busy-second',
    unit: 1,
    place: 3,
    title: 'FIXTURE: the busiest second',
    story: 'FIXTURE: a chain offers us 1,600,000 orders a day, and somebody asks what that means.',
    exercise: {
      kind: 'estimate',
      question: 'FIXTURE: how many requests a second come at the peak?',
      unit: 'requests a second',
      key: { low: 60_000, high: 100_000, why: 'An order comes with 400 requests, so 80,000.' },
    },
    ladder: { decision: 14, steps: [1, 2] },
  },
  {
    id: 'fixture-outage',
    unit: 1,
    place: 4,
    title: 'FIXTURE: a bad morning',
    story: 'FIXTURE: another company had a bad morning, and we read about it.',
    exercise: {
      kind: 'outage',
      symptoms:
        'FIXTURE: nobody can find the company’s addresses, though its machines are running.',
      choices: [
        { id: 'links', text: 'A command cut the links between its data centres' },
        { id: 'disk', text: 'A disk was full' },
        { id: 'attack', text: 'Somebody attacked it' },
      ],
      key: { answer: 'links', why: 'The name servers lost the links and took themselves away.' },
      postmortem: 'fixture-postmortem',
    },
    notes: ['fixture-peak'],
  },
  {
    id: 'fixture-short',
    unit: 1,
    place: 5,
    title: 'FIXTURE: one question',
    story: 'FIXTURE: an episode with an exercise and nothing after it.',
    exercise: {
      kind: 'estimate',
      question: 'FIXTURE: how long does the customer wait?',
      unit: 'seconds',
      key: { low: 1.6, high: 2, why: 'Eighteen trips of 100 ms.' },
    },
  },
  {
    id: 'fixture-capstone',
    unit: 2,
    place: 1,
    title: 'FIXTURE: the last review',
    story: 'FIXTURE: a new feature is on the table.',
    exercise: {
      kind: 'estimate',
      question: 'FIXTURE: how many photos a day?',
      unit: 'photos',
      key: { low: 1_000_000, high: 3_000_000, why: 'Half of the orders have one.' },
    },
    ladder: { decision: 14, steps: [3, 4] },
  },
  {
    id: 'fixture-closing',
    unit: 3,
    place: 1,
    title: 'FIXTURE: taught at last',
    story: 'FIXTURE: a decision that only the tests have asked about.',
    exercise: {
      kind: 'estimate',
      question: 'FIXTURE: how many a day?',
      unit: 'orders',
      key: { low: 1, high: 10, why: 'A made-up sum.' },
    },
    ladder: { decision: 90, steps: [1, 2] },
  },
];

/** The made-up cards once more in other domains, so that a decision has some days of practice. */
const practice = cards.flatMap((card): Scenario[] =>
  DOMAINS.slice(0, 3).map((domain, i) => {
    const id = i === 0 ? card.id : `${card.id}-${i + 1}`;
    if (card.card === 'compare') return { ...card, id };
    if (card.card === 'note') return { ...card, id, domain };
    // Decision 14 has only the contested ones; these give it more.
    return { ...card, id, domain, ...(i === 2 ? { decision: 14 } : {}) };
  }),
);
const PRICE = cards.find((card) => card.card === 'price');
const NOTE_CARD = cards.find((card) => card.card === 'note');
const FORK = cards.find((card) => card.card === 'fork');
const SHIFT = cards.find((card) => card.card === 'shift');

/** What both tests ask: a question on each control, and some on the decisions the course teaches. */
const tested = [
  ...CONTROLS.map((decision) => ({ ...PRICE, id: `fixture-test-${decision}`, decision })),
  { ...FORK, id: 'fixture-test-fork', decision: 13 },
  { ...SHIFT, id: 'fixture-test-shift', decision: 14 },
];
const TESTED = tested.map(({ id }) => id);

const guide = ['Questions', 'Trade-offs', 'Failure', 'Role'].map((dimension) => ({
  dimension,
  scores: ['none', 'little', 'some', 'good', 'strong'],
}));

const items = {
  sources: [
    ...library.sources,
    {
      id: 'fixture-postmortem',
      title: 'FIXTURE: a report of an outage',
      url: 'https://example.com/outage',
      kind: 'postmortem',
      opened: '2026-12-01',
    },
  ],
  notes: [
    ...library.notes,
    {
      id: 'fixture-peak',
      area: 'apis',
      title: 'FIXTURE: what a peak is',
      text: 'FIXTURE: the busiest minute of a day has more than its share.\nHere it has three times as much.',
      decisions: [],
      sources: cite,
    },
  ],
  scenarios: [
    ...practice,
    { ...NOTE_CARD, id: 'fixture-note-peak', note: 'fixture-peak' },
    ...tested,
    { ...PRICE, id: 'fixture-control', decision: 90 },
  ],
  episodes,
  diagrams: [company],
  sessions: [
    {
      id: 'fixture-boss',
      number: 1,
      kind: 'boss-fight',
      title: 'FIXTURE: a boss fight',
      version: 1,
      unit: 1,
      after: 'fixture-short',
      decisions: [13],
      persona: 'You are a senior engineer. Hold your ground.',
      case: 'FIXTURE: a made-up pitch.',
      hiddenFlaws: ['A made-up flaw'],
      guide,
    },
  ],
};

/** As JSON has it: what is undefined is left out. */
const asJson = (item: unknown): unknown => JSON.parse(JSON.stringify(item));

/** The made-up course as content files, by their paths under content/. */
export const fixtureFiles: Files = Object.fromEntries(
  [
    [
      'course.json',
      {
        units: [
          { number: 1, title: 'FIXTURE: first', kind: 'normal' },
          { number: 2, title: 'FIXTURE: capstone', kind: 'capstone' },
          { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
        ],
        domains: DOMAINS.map((id) => ({
          id,
          name: `${id.charAt(0).toUpperCase()}${id.slice(1)}`,
        })),
        tests: { weekZero: TESTED, final: TESTED },
      },
    ] as const,
    ...[base, fast, ...CONTROLS.map(control)].map(
      (decision) => [`decisions/${decision?.number ?? 0}-fixture.json`, decision] as const,
    ),
    ...[
      ladder(13, 'the order service tells the rest of the system about a new order.'),
      ladder(14, 'the same shop, some years later.'),
      ladder(90, 'the same shop once more.'),
    ].map((one) => [`ladders/${one.decision}-fixture.json`, one] as const),
    ...Object.entries(items).flatMap(([folder, list]) =>
      list.map((item) => [`${folder}/${item.id}.json`, item] as const),
    ),
  ].map(([path, item]) => [path, asJson(item)]),
);

/** The made-up course, read as the app reads the real one. */
export function fixtureContent(): Content {
  const content = readContent(fixtureFiles);
  if (!content) throw new Error('the made-up course is empty');
  return content;
}
