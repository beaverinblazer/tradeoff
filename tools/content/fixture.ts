// FIXTURE: a tiny made-up course for the tests of the content check. None of it is course content.
// It has one item of every kind and every card, and passes the check as it stands.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentProblems } from './check.ts';
import { type ContentFile, type Problem, problem } from './content.ts';

/** The day the tests run the check on. */
export const TODAY = '2026-12-22';

const cite = [{ source: 'fixture-docs', for: 'FIXTURE: what the claim rests on' }];

const decision = (number: number, unit: number, area = 'apis') => ({
  number,
  unit,
  area,
  question: `FIXTURE: which way for ${number}?`,
  options: ['A', 'B', 'C'].map((id) => ({
    id,
    name: `Way ${id}`,
    winsWhen: 'A made-up condition holds',
    costs: 'Something made up',
    givenAwayBy: [`Madeup${id}`],
  })),
  dimensions: [{ name: 'latency', values: { A: 'low', B: 'middling', C: 'high' } }],
  whatDecides: ['a made-up number'],
  whatFlips: ['the number doubles'],
  lens: { questions: ['How many?'], warningSigns: ['No number'], strongAnswer: 'Names a number' },
  sources: cite,
});

const why = 'A made-up reason';

/** A key whose three runs agree, with other cases that earn partial credit. */
const pick = (answer: string, accepted: object[] = []) => ({
  answer,
  why,
  accepted,
  runs: [answer, answer, answer],
  sources: cite,
});

const optionCase = { why, cost: 'Something made up', whatFlips: 'A thousand orders' };

const choices = [
  { id: 'first', text: 'The first' },
  { id: 'second', text: 'The second' },
];

const card = (id: string, kind: string) => ({
  id,
  card: kind,
  decision: 13,
  domain: 'payments',
  text: 'FIXTURE: a shop has ten orders a day, two people and one server.',
});

const guide = ['Questions', 'Trade-offs', 'Failure', 'Role'].map((dimension) => ({
  dimension,
  scores: ['none', 'little', 'some', 'good', 'strong'],
}));

/** A card kept for the tests: one on each control, and one on a taught decision. */
const testCard = (number: number) => ({
  ...card(`fixture-test-${number}`, 'price'),
  decision: number,
  option: 'A',
  choices,
  key: pick('first'),
});
const TESTED = [13, 90, 91, 92, 93, 94].map((number) => `fixture-test-${number}`);

const course = () => ({
  'scenarios/fixture-test-13.json': testCard(13),
  'scenarios/fixture-test-90.json': testCard(90),
  'scenarios/fixture-test-91.json': testCard(91),
  'scenarios/fixture-test-92.json': testCard(92),
  'scenarios/fixture-test-93.json': testCard(93),
  'scenarios/fixture-test-94.json': testCard(94),
  'course.json': {
    units: [
      { number: 1, title: 'FIXTURE: first', kind: 'normal' },
      { number: 2, title: 'FIXTURE: capstone', kind: 'capstone' },
      { number: 3, title: 'FIXTURE: closing', kind: 'closing' },
    ],
    domains: [
      { id: 'payments', name: 'Payments' },
      { id: 'logistics', name: 'Logistics' },
    ],
    tests: { weekZero: [...TESTED], final: [...TESTED] },
  },
  'sources/fixture-docs.json': {
    id: 'fixture-docs',
    title: 'FIXTURE: a page',
    url: 'https://example.com/docs',
    kind: 'docs',
    opened: '2026-12-01',
  },
  'sources/fixture-essay.json': {
    id: 'fixture-essay',
    title: 'FIXTURE: an opinion',
    url: 'https://example.com/essay',
    kind: 'essay',
    opened: '2026-12-01',
  },
  'sources/fixture-postmortem.json': {
    id: 'fixture-postmortem',
    title: 'FIXTURE: an outage',
    url: 'https://example.com/outage',
    kind: 'postmortem',
    opened: '2026-12-01',
  },
  'decisions/13-fixture.json': {
    ...decision(13, 1),
    confusedWith: [{ decision: 14, why: 'Both are made up' }],
    keepInMind: ['Made-up advice'],
    ddia: [5],
  },
  'decisions/14-fixture.json': {
    ...decision(14, 1, 'ai-agents'),
    contested: { why: 'Made-up experts split' },
    checked: '2026-12-01',
  },
  'decisions/90-fixture.json': decision(90, 3),
  'decisions/91-fixture.json': decision(91, 3),
  'decisions/92-fixture.json': decision(92, 3),
  'decisions/93-fixture.json': decision(93, 3),
  'decisions/94-fixture.json': decision(94, 3),
  'notes/fixture-facts.json': {
    id: 'fixture-facts',
    area: 'apis',
    title: 'FIXTURE: facts for a decision',
    text: 'Two made-up lines.',
    decisions: [13],
    sources: cite,
  },
  'notes/fixture-topic.json': {
    id: 'fixture-topic',
    area: 'apis',
    title: 'FIXTURE: a topic with no choice in it',
    text: 'Two made-up lines.',
    decisions: [],
    sources: cite,
  },
  'notes/fixture-control.json': {
    id: 'fixture-control',
    area: 'apis',
    title: 'FIXTURE: facts for a control',
    text: 'Two made-up lines.',
    decisions: [90],
    sources: cite,
  },
  'ladders/13-fixture.json': {
    decision: 13,
    setting: 'FIXTURE: a shop',
    steps: ['A', 'B', 'A'].map((best) => ({
      contested: { why },
      change: 'One more made-up thing',
      best,
      why,
      youPay: 'Something made up',
    })),
    sources: cite,
  },
  'ladders/90-fixture.json': {
    decision: 90,
    setting: 'FIXTURE: a shop',
    steps: ['A', 'B'].map((best) => ({
      change: 'One more made-up thing',
      best,
      why,
      youPay: 'Something made up',
    })),
    sources: cite,
  },
  'scenarios/fixture-fork.json': {
    ...card('fixture-fork', 'fork'),
    reasons: choices,
    key: {
      ...pick('A', [{ answer: 'B', ...optionCase, reason: 'second', decidedBy: ['two people'] }]),
      ...optionCase,
      reason: 'first',
      decidedBy: ['ten orders a day'],
    },
  },
  'scenarios/fixture-messy.json': {
    ...card('fixture-messy', 'messy'),
    constraints: ['ten orders a day', 'two people', 'one server'],
    key: { ...pick('A', [{ answer: 'B', ...optionCase }]), ...optionCase },
  },
  'scenarios/fixture-shift.json': {
    ...card('fixture-shift', 'shift'),
    option: 'B',
    newFact: 'FIXTURE: orders grow tenfold',
    key: {
      answer: 'more',
      runs: ['more', 'much-more', 'more'],
      why,
      sources: cite,
    },
  },
  'scenarios/fixture-ask.json': {
    ...card('fixture-ask', 'ask'),
    questions: [3, 2, 1, 0].map((worth) => ({
      id: `worth-${worth}`,
      text: 'A made-up question?',
      worth,
      why,
    })),
    key: {
      runs: [
        ['worth-3', 'worth-2'],
        ['worth-2', 'worth-3'],
        ['worth-3', 'worth-2'],
      ],
      why,
      sources: cite,
    },
  },
  'scenarios/fixture-price.json': {
    ...card('fixture-price', 'price'),
    option: 'A',
    choices,
    key: pick('first', [{ answer: 'second', why }]),
  },
  'scenarios/fixture-compare.json': {
    id: 'fixture-compare',
    card: 'compare',
    decision: 13,
    cases: [
      { domain: 'payments', text: 'FIXTURE: one case' },
      { domain: 'logistics', text: 'FIXTURE: another case' },
    ],
    choices,
    key: pick('first'),
  },
  'scenarios/fixture-note.json': {
    id: 'fixture-note',
    card: 'note',
    note: 'fixture-topic',
    domain: 'logistics',
    text: 'FIXTURE: a made-up system.',
    choices,
    key: pick('second'),
  },
  'scenarios/fixture-control.json': {
    ...card('fixture-control', 'price'),
    decision: 90,
    option: 'A',
    choices,
    key: pick('first'),
  },
  'diagrams/fixture-shop.json': {
    id: 'fixture-shop',
    title: 'FIXTURE: a shop',
    boxes: [
      { id: 'app', label: 'App', kind: 'client', column: 0, row: 0, from: 1 },
      { id: 'server', label: 'Server', kind: 'service', column: 1, row: 0, from: 1 },
      { id: 'cache', label: 'Cache', kind: 'cache', column: 2, row: 0, from: 2 },
    ],
    arrows: [
      { id: 'order', start: 'app', end: 'server', kind: 'waits', from: 1 },
      { id: 'read', start: 'server', end: 'cache', kind: 'waits', from: 2 },
    ],
  },
  'episodes/fixture-story.json': {
    id: 'fixture-story',
    unit: 1,
    place: 1,
    title: 'FIXTURE: the first day',
    story: 'You join a made-up shop as the person who leads its design reviews.',
    diagram: { id: 'fixture-shop', step: 2 },
    exercise: {
      kind: 'fork',
      question: 'What would you change?',
      choices: [
        { id: 'drop-cache', text: 'Drop the cache', part: 'cache' },
        { id: 'add-queue', text: 'Add a queue' },
      ],
      reasons: choices,
      key: {
        ...judged('drop-cache', [{ answer: 'add-queue', why, reason: 'second' }]),
        reason: 'first',
      },
    },
    ladder: { decision: 13, steps: [1, 2, 3] },
    notes: ['fixture-facts'],
  },
  'episodes/fixture-flaw.json': {
    id: 'fixture-flaw',
    unit: 1,
    place: 2,
    title: 'FIXTURE: the weak point',
    story: 'A made-up paragraph.',
    diagram: { id: 'fixture-shop', step: 1 },
    exercise: {
      kind: 'flaw',
      question: 'What fails first?',
      key: judged('server', [{ answer: 'app', why }]),
    },
  },
  'episodes/fixture-outage.json': {
    id: 'fixture-outage',
    unit: 2,
    place: 1,
    title: 'FIXTURE: the outage',
    story: 'A made-up paragraph.',
    exercise: {
      kind: 'outage',
      symptoms: 'Made-up symptoms',
      choices,
      key: { answer: 'first', why },
      postmortem: 'fixture-postmortem',
    },
  },
  'episodes/fixture-closing.json': {
    id: 'fixture-closing',
    unit: 3,
    place: 1,
    title: 'FIXTURE: a control, taught at last',
    story: 'A made-up paragraph.',
    exercise: {
      kind: 'estimate',
      question: 'How many a second?',
      unit: 'requests per second',
      key: { low: 1, high: 10, why: 'A made-up sum' },
    },
    ladder: { decision: 90, steps: [1, 2] },
    notes: ['fixture-control'],
  },
  'sessions/fixture-boss.json': {
    id: 'fixture-boss',
    number: 1,
    kind: 'boss-fight',
    title: 'FIXTURE: a boss fight',
    version: 1,
    unit: 1,
    after: 'fixture-flaw',
    decisions: [13],
    persona: 'You are a senior engineer. Hold your ground.',
    case: 'FIXTURE: a made-up pitch.',
    hiddenFlaws: ['A made-up flaw'],
    guide,
  },
  'sessions/fixture-mock.json': {
    id: 'fixture-mock',
    number: 2,
    kind: 'mock-review',
    title: 'FIXTURE: a mock review',
    version: 1,
    checkpoint: 0,
    persona: 'You are a principal engineer.',
    case: 'FIXTURE: a made-up problem.',
    guide: [...guide, { ...guide[0], dimension: 'Scope' }],
  },
  'sessions/fixture-drill.json': {
    id: 'fixture-drill',
    number: 4,
    kind: 'challenge-drill',
    title: 'FIXTURE: a challenge drill',
    version: 1,
    after: 'fixture-outage',
    persona: 'You are three people, one after the other.',
    pitches: ['FIXTURE: a pitch.', 'FIXTURE: another.', 'FIXTURE: a third.'],
    hiddenFlaws: ['One made-up flaw', 'Another', 'A third'],
    guide,
  },
});

/** An episode's key: a scenario's without the sources. */
function judged(answer: string, accepted: object[] = []) {
  return { answer, why, accepted, runs: [answer, answer, answer] };
}

export type FixturePath = keyof ReturnType<typeof course>;

/** New values by place, as `key.runs[1]`; undefined takes the field out. */
export type Changes = Record<string, unknown>;

function set(item: unknown, place: string, value: unknown) {
  const keys = place.split(/[.[\]]+/).filter((key) => key !== '');
  const last = keys.pop() ?? '';
  let at = item as Record<string, unknown>;
  for (const key of keys) at = at[key] as Record<string, unknown>;
  if (value === undefined) Reflect.deleteProperty(at, last);
  else at[last] = value;
}

/** The place of every object in an item, the item itself ('') included. */
export function placesOfObjects(value: unknown, place = ''): string[] {
  if (typeof value !== 'object' || value === null) return [];
  const inside = Object.entries(value).flatMap(([key, one]) =>
    placesOfObjects(one, place === '' ? key : `${place}.${key}`),
  );
  return Array.isArray(value) ? inside : [place, ...inside];
}

/** An item of the fixture, with changes. */
export function itemWith(path: FixturePath, changes: Changes = {}): unknown {
  const item: unknown = structuredClone(course()[path]);
  for (const [place, value] of Object.entries(changes)) set(item, place, value);
  return item;
}

/** The fixture as files, with other files added or put in place of its own; undefined removes. */
export const filesWith = (
  others: Partial<Record<FixturePath, unknown>> & Record<string, unknown> = {},
): ContentFile[] =>
  Object.entries({ ...course(), ...others })
    .filter(([, item]) => item !== undefined)
    .map(([path, item]) => ({ path, text: JSON.stringify(item) }));

/** What the check says once one item of the fixture has changed. */
export const problemsAfter = (path: FixturePath, changes: Changes, today = TODAY): Problem[] =>
  contentProblems(filesWith({ [path]: itemWith(path, changes) }), today);

/** A test that the changes to one item are refused at one place, and may break other rules as well. */
export function refusedAmongOthers(
  name: string,
  path: FixturePath,
  changes: Changes,
  at: string,
  reason: string,
) {
  test(name, () => {
    const found = problemsAfter(path, changes);
    assert.ok(
      found.some((one) => one.file === path && one.at === at && one.reason === reason),
      JSON.stringify(found),
    );
  });
}

/** A test that the changes to one item are refused: at one place, for one reason. */
export function refused(
  name: string,
  path: FixturePath,
  changes: Changes,
  at: string,
  reason: string,
) {
  test(name, () => {
    assert.deepEqual(problemsAfter(path, changes), [problem(path, at, reason)]);
  });
}
