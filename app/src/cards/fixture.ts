// FIXTURE: made-up cards of every kind, as long as real ones. None of it is course content.
import { Decision, Note, Scenario, Source } from '@tradeoff/content/schema';
import type { Library } from './library.ts';

const cite = [{ source: 'fixture-docs', for: 'FIXTURE: what the claim rests on' }];

const option = (id: string, name: string, winsWhen: string, costs: string) => ({
  id,
  name,
  winsWhen,
  costs,
  givenAwayBy: [],
});

const decision = (number: number, more: object = {}) =>
  Decision.parse({
    number,
    unit: 1,
    area: 'services-and-messages',
    question: 'FIXTURE: how does the shop tell the other services about an order?',
    options: [
      option('A', 'Direct call', 'The caller needs the answer now', 'If one is down, both are'),
      option('B', 'Queue', 'Nobody waits for the answer', 'A broker to run'),
      option('C', 'Event log', 'Old events are read again', 'Partitions and storage to look after'),
      option('D', 'Outbox table', 'Nothing saved may go unannounced', 'A table to empty'),
    ],
    dimensions: [{ name: 'waiting', values: { A: 'yes', B: 'no', C: 'no', D: 'no' } }],
    whatDecides: ['who waits'],
    whatFlips: ['somebody waits'],
    lens: { questions: ['Who waits?'], warningSigns: ['Nobody asked'], strongAnswer: 'Says who' },
    sources: cite,
    ...more,
  });

export const library: Library = {
  domains: [
    { id: 'payments', name: 'Payments' },
    { id: 'logistics', name: 'Logistics' },
  ],
  decisions: [decision(13), decision(14, { area: 'ai-agents', checked: '2026-12-01' })],
  notes: [
    Note.parse({
      id: 'fixture-log',
      area: 'services-and-messages',
      title: 'FIXTURE: what a log is',
      text: 'Two made-up lines.',
      decisions: [13],
      checked: '2026-11-30',
      sources: cite,
    }),
  ],
  sources: [
    Source.parse({
      id: 'fixture-docs',
      title: 'FIXTURE: a page about queues and logs',
      url: 'https://example.com/docs',
      kind: 'docs',
      opened: '2026-12-01',
    }),
    Source.parse({
      id: 'fixture-paper',
      title: 'FIXTURE: a paper about waiting',
      url: 'https://example.com/paper',
      kind: 'paper',
      opened: '2026-12-01',
    }),
  ],
};

type Kind = Scenario['card'];
type CardOf<K extends Kind> = Extract<Scenario, { card: K }>;

/** A card that passes the content's own schema. */
function made<K extends Kind>(card: K, id: string, fields: object): CardOf<K> {
  const scenario = Scenario.parse({ id, card, ...fields });
  if (scenario.card !== card) throw new Error('not the card that was made');
  return scenario as CardOf<K>;
}

const parcels = `FIXTURE: a parcel company changes the status of about 300 parcels a second. Four services want each change: e-mail, the warehouse screen, invoices and a large shop's own system. The shop's system is sometimes down for hours, and then e-mails must keep going out. Nobody has asked to see old changes. The team of five already runs a message broker.`;
const place = { decision: 13, domain: 'logistics', text: parcels };

const forQueue = {
  answer: 'B',
  why: 'Each service reads at its own speed, so one that is down holds nobody else up.',
  cost: 'A broker to run, and the news is a little late.',
  whatFlips: 'If somebody wants to read last month’s changes again, a log fits better.',
};
const forLog = {
  answer: 'C',
  why: 'Each service keeps its own place in the log, so one that is down catches up later.',
  cost: 'Partitions and storage to look after, for a history nobody has asked for.',
  whatFlips: 'If the team can’t look after a log, a queue does the same here with less.',
};
const reasons = [
  { id: 'apart', text: 'One slow reader must not hold up the others' },
  { id: 'again', text: 'The changes can be read again later' },
  { id: 'waits', text: 'The sender needs the answer before it goes on' },
  { id: 'cheap', text: 'It is the cheapest to run' },
];

export const fork = made('fork', 'fixture-fork', {
  ...place,
  reasons,
  key: {
    ...forQueue,
    reason: 'apart',
    decidedBy: ['down for hours, and then e-mails must keep going out', 'Four services'],
    accepted: [{ ...forLog, reason: 'again', decidedBy: ['300 parcels a second'] }],
    runs: ['B', 'B', 'B'],
    sources: cite,
  },
});

export const contestedFork = made('fork', 'fixture-fork-contested', {
  ...place,
  decision: 14,
  reasons,
  key: {
    ...fork.key,
    runs: ['B', 'C', 'B'],
    contested: { why: 'Some count the cost of a log now, others the cost of moving to one later.' },
    sources: [...cite, { source: 'fixture-paper', for: 'FIXTURE: more' }, ...cite],
  },
});

export const messy = made('messy', 'fixture-messy', {
  ...place,
  constraints: ['300 parcels a second', 'sometimes down for hours', 'team of five'],
  key: { ...forQueue, accepted: [forLog], runs: ['B', 'B', 'B'], sources: cite },
});

const shiftFields = {
  ...place,
  option: 'B',
  newFact: 'the finance team wants to work out last year’s invoices again under new rules.',
};
const whyShift =
  'A queue forgets a message once it is read, so there is nothing to work out again.';

export const shift = made('shift', 'fixture-shift', {
  ...shiftFields,
  key: {
    answer: 'much-less',
    runs: ['much-less', 'less', 'much-less'],
    why: whyShift,
    sources: cite,
  },
});

export const contestedShift = made('shift', 'fixture-shift-contested', {
  ...shiftFields,
  key: {
    answer: 'less',
    runs: ['less', 'more', 'less'],
    why: whyShift,
    contested: { why: 'Some would keep the queue and store the changes apart from it.' },
    sources: cite,
  },
});

const question = (id: string, worth: number, text: string, why: string) => ({
  id,
  worth,
  text,
  why,
});
const questions = [
  question('many', 1, 'How many changes are there a second?', 'All four can take this many.'),
  question('waits', 3, 'Does anybody wait for the answer?', 'If so, only a direct call will do.'),
  question('language', 0, 'Which language are the services in?', 'All four work with any.'),
  question('again', 2, 'Will anybody read old changes again?', 'If so, a log beats a queue.'),
];
const askKey = {
  why: 'Who waits and who reads again decide between the four. The rest is detail.',
  runs: [
    ['waits', 'again'],
    ['again', 'waits'],
    ['waits', 'again'],
  ],
  sources: cite,
};
const vague = {
  decision: 13,
  domain: 'payments',
  text: 'FIXTURE: a bank wants four of its services to hear about each payment. It has not said more.',
  questions,
};

export const ask = made('ask', 'fixture-ask', { ...vague, key: askKey });

export const contestedAsk = made('ask', 'fixture-ask-contested', {
  ...vague,
  key: {
    ...askKey,
    runs: [
      ['waits', 'again'],
      ['many', 'language'],
      ['waits', 'again'],
    ],
    contested: { why: 'Some would first find out how large it is, whatever comes after.' },
  },
});

export const price = made('price', 'fixture-price', {
  ...place,
  option: 'B',
  choices: [
    { id: 'again', text: 'Reading old changes again' },
    { id: 'now', text: 'Knowing at once that the others have it' },
    { id: 'order', text: 'Adding a fifth service later' },
  ],
  key: {
    answer: 'again',
    why: 'A queue forgets a message once it is read.',
    accepted: [{ answer: 'now', why: 'The sender goes on without an answer.' }],
    runs: ['again', 'again', 'again'],
    sources: cite,
  },
});

export const compare = made('compare', 'fixture-compare', {
  decision: 13,
  cases: [
    {
      domain: 'payments',
      text: 'FIXTURE: a shop takes the order and sends the receipt later, when the mail server is back.',
    },
    {
      domain: 'logistics',
      text: 'FIXTURE: a van driver scans parcels in a tunnel, and the office hears of them at its end.',
    },
  ],
  choices: [
    { id: 'later', text: 'The work goes on while the other side is away' },
    { id: 'fast', text: 'The other side answers faster' },
    { id: 'once', text: 'Nothing is ever sent twice' },
  ],
  key: {
    answer: 'later',
    why: 'In both, something keeps the message until the other side can take it.',
    runs: ['later', 'later', 'later'],
    sources: cite,
  },
});

export const note = made('note', 'fixture-note', {
  note: 'fixture-log',
  domain: 'payments',
  text: 'FIXTURE: a log keeps its messages for 7 days. A service that reads it was down for 9 days.',
  choices: [
    { id: 'lost', text: 'It has missed the first 2 days' },
    { id: 'all', text: 'It reads all 9 days when it is back' },
    { id: 'none', text: 'It has to start with today’s messages' },
  ],
  key: {
    answer: 'lost',
    why: 'What is older than 7 days is gone, whether it was read or not.',
    runs: ['lost', 'lost', 'lost'],
    sources: cite,
  },
});

/** One of every kind, and the ones on which experts split. */
export const cards: readonly Scenario[] = [
  fork,
  shift,
  ask,
  price,
  compare,
  note,
  messy,
  contestedFork,
  contestedShift,
  contestedAsk,
];
