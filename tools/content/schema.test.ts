// The rules a file must meet by itself, held by the schemas. Each test breaks one thing in the
// fixture and expects that problem and no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Changes, type FixturePath, problemsAfter, refused } from './fixture.ts';

function accepted(name: string, path: FixturePath, changes: Changes) {
  test(name, () => {
    assert.deepEqual(problemsAfter(path, changes), []);
  });
}

const DECISION = 'decisions/13-fixture.json';
const FORK = 'scenarios/fixture-fork.json';
const MESSY = 'scenarios/fixture-messy.json';
const SHIFT = 'scenarios/fixture-shift.json';
const ASK = 'scenarios/fixture-ask.json';
const PRICE = 'scenarios/fixture-price.json';
const COMPARE = 'scenarios/fixture-compare.json';
const DIAGRAM = 'diagrams/fixture-shop.json';
const BOSS = 'sessions/fixture-boss.json';
const MOCK = 'sessions/fixture-mock.json';
const SOURCE = 'sources/fixture-docs.json';
const contested = { why: 'Made-up experts split' };

// Fields

test('a field the schema does not know is refused', () => {
  const [found, ...rest] = problemsAfter(DECISION, { contestd: contested });
  assert.match(found?.reason ?? '', /contestd/);
  assert.deepEqual(rest, []);
});
refused('empty text is refused', DECISION, { question: '' }, 'question', 'is empty');
refused(
  'text with space around it is refused',
  DECISION,
  { question: 'Which? ' },
  'question',
  'starts or ends with a space',
);
refused(
  'an id is lower-case words joined by hyphens',
  FORK,
  { domain: 'Pay ments' },
  'domain',
  'must be lower-case words joined by hyphens',
);
refused(
  'a date is a real day',
  SOURCE,
  { opened: '2026-02-30' },
  'opened',
  'must be a real day, as 2026-12-22',
);
refused(
  'a link is a web address',
  SOURCE,
  { url: 'ftp://example.com/a' },
  'url',
  'must be a web address',
);

// Decisions

for (const number of [0, 100]) {
  test(`a decision number is 1 to 99: ${number} is refused`, () => {
    const reasons = problemsAfter(DECISION, { number }).map(({ at, reason }) => [at, reason]);
    assert.deepEqual(reasons, [['number', 'must be 1 to 99']]);
  });
}
refused(
  'options are lettered in order',
  DECISION,
  { 'options[1].id': 'C', 'options[2].id': 'B' },
  'options',
  'options must be lettered A, B, C… in order, not A, C, B',
);
refused(
  'a dimension says something for every option',
  DECISION,
  { 'dimensions[0].values.C': undefined },
  'dimensions[0]',
  '"latency" must say something for every option and no other',
);

// Sources and contested items

for (const [what, path, place] of [
  ['decision', DECISION, 'sources'],
  ['note', 'notes/fixture-facts.json', 'sources'],
  ['ladder', 'ladders/13-fixture.json', 'sources'],
  ['scenario', FORK, 'key.sources'],
] as const) {
  refused(
    `a ${what} without a source is refused`,
    path,
    { [place]: [] },
    place,
    'needs at least one source',
  );
}
for (const [name, changes] of [
  ['title', { title: 'Designing Data-Intensive Applications, chapter 5' }],
  ['short name', { title: 'DDIA, chapter 5' }],
  ['site', { url: 'https://dataintensive.net/' }],
] as const) {
  refused(
    `nothing rests on DDIA: the book is not a source, by its ${name}`,
    SOURCE,
    changes,
    '',
    'DDIA is a book to read, not a source: name its chapters in "ddia" instead',
  );
}
for (const [what, path] of [
  ['decision', DECISION],
  ['scenario', FORK],
  ['ladder step', 'ladders/13-fixture.json'],
  ['story fork', 'episodes/fixture-story.json'],
] as const) {
  const place = {
    decision: 'contested',
    scenario: 'key.contested',
    'ladder step': 'steps[0].contested',
    'story fork': 'exercise.key.contested',
  }[what];
  test(`a contested ${what} says why`, () => {
    const found = problemsAfter(path, { [place]: {} });
    assert.equal(found[0]?.at, `${place}.why`);
  });
}

// Answer keys

refused(
  'a key has the answers of three runs',
  FORK,
  { 'key.runs': ['A', 'A'] },
  'key.runs',
  'needs the answers of exactly three independent runs',
);
refused(
  'an item whose runs disagree is contested',
  FORK,
  { 'key.runs[2]': 'B' },
  'key.contested',
  'the three runs disagree, so the item must be contested',
);
accepted('a contested item with credit for the other answer passes', FORK, {
  'key.runs[2]': 'B',
  'key.contested': contested,
});
refused(
  'an answer a run gave earns partial credit',
  FORK,
  { 'key.runs[2]': 'C', 'key.contested': contested },
  'key.accepted',
  'a run answered "C", so it must earn partial credit',
);
refused(
  'a contested item gives credit to another answer',
  FORK,
  { 'key.accepted': [], 'key.contested': contested },
  'key.accepted',
  'a contested item must give credit to another answer too',
);
refused(
  'the answer is not listed again for partial credit',
  FORK,
  { 'key.accepted': ['A'] },
  'key.accepted',
  '"A" is already the answer',
);
for (const [what, path, other] of [
  ['messy case', MESSY, 'B'],
  ['price card', PRICE, 'second'],
  ['compare card', COMPARE, 'second'],
  ['note card', 'scenarios/fixture-note.json', 'first'],
] as const) {
  refused(
    `a ${what} whose runs disagree is contested`,
    path,
    { 'key.runs[2]': other, 'key.accepted': [other] },
    'key.contested',
    'the three runs disagree, so the item must be contested',
  );
}
refused(
  'an exercise whose runs disagree is contested',
  'episodes/fixture-story.json',
  { 'exercise.key.runs[0]': 'add-queue', 'exercise.key.accepted': ['add-queue'] },
  'exercise.key.contested',
  'the three runs disagree, so the item must be contested',
);

// Cards

refused(
  'the deciding words are quoted from the scenario',
  FORK,
  { 'key.decidedBy': ['eleven orders a day'] },
  'key.decidedBy',
  '"eleven orders a day" is not in the scenario\'s text',
);
refused(
  'a fork’s reason is one of its reasons',
  FORK,
  { 'key.reason': 'third' },
  'key.reason',
  '"third" is not one of the reasons',
);
refused(
  'a messy case has at least 3 constraints',
  MESSY,
  { constraints: ['ten orders a day', 'two people'] },
  'constraints',
  'a messy case has at least 3 constraints',
);
refused(
  'a messy case’s constraints are quoted from it',
  MESSY,
  { 'constraints[0]': 'no money' },
  'constraints',
  '"no money" is not in the scenario\'s text',
);
refused(
  'a messy case’s constraints are different ones',
  MESSY,
  { 'constraints[0]': 'one server' },
  'constraints',
  '"one server" is listed twice',
);
refused(
  'a shift whose runs disagree on the direction is contested',
  SHIFT,
  { 'key.runs[0]': 'same' },
  'key.contested',
  'the three runs disagree on the direction, so the item must be contested',
);
accepted('a contested shift may have runs in other directions', SHIFT, {
  'key.runs[0]': 'less',
  'key.contested': contested,
});
refused(
  'an ask card whose runs pick lesser questions is contested',
  ASK,
  { 'key.runs[0]': ['worth-3', 'worth-1'] },
  'key.contested',
  'a run picked "worth-3" and "worth-1", so the item must be contested',
);
refused(
  'an ask card’s runs pick two of its questions',
  ASK,
  { 'key.runs[0]': ['worth-3', 'worth-3'] },
  'key.runs',
  '"worth-3" and "worth-3" are not two of the questions',
);
refused(
  'an ask card has 2 questions worth asking',
  ASK,
  {
    'questions[1].worth': 0,
    'questions[2].worth': 0,
  },
  'questions',
  'at least 2 questions must be worth asking',
);
test('an ask card’s questions have different ids', () => {
  const found = problemsAfter(ASK, { 'questions[3].id': 'worth-1' });
  assert.deepEqual(found, [
    { file: ASK, at: 'questions', reason: 'two questions have the id "worth-1"' },
  ]);
});
for (const [what, path] of [
  ['price', PRICE],
  ['compare', COMPARE],
  ['note', 'scenarios/fixture-note.json'],
] as const) {
  refused(
    `a ${what} card’s partial credit goes to one of its choices`,
    path,
    { 'key.accepted': ['third'] },
    'key.accepted',
    '"third" is not a choice',
  );
}
refused(
  'choices have different ids',
  PRICE,
  { 'choices[1].id': 'first' },
  'choices',
  'two choices have the id "first"',
);
refused(
  'a comparison’s two cases come from different domains',
  COMPARE,
  { 'cases[1].domain': 'payments' },
  'cases',
  'the two cases must come from different domains',
);

// Exercises

refused(
  'a story fork’s answer is one of its choices',
  'episodes/fixture-story.json',
  { 'exercise.key.accepted': ['pray'] },
  'exercise.key.answer',
  '"pray" is not a choice',
);
refused(
  'a story fork’s choices have different ids',
  'episodes/fixture-story.json',
  { 'exercise.choices[1].id': 'drop-cache' },
  'exercise.choices',
  'two choices have the id "drop-cache"',
);
refused(
  'a story fork’s reason is one of its reasons',
  'episodes/fixture-story.json',
  { 'exercise.key.reason': 'third' },
  'exercise.key.reason',
  '"third" is not one of the reasons',
);
refused(
  'an outage’s cause is one of its choices',
  'episodes/fixture-outage.json',
  { 'exercise.key.answer': 'third' },
  'exercise.key.answer',
  '"third" is not a choice',
);
refused(
  'an estimate’s range ends after its start',
  'episodes/fixture-closing.json',
  { 'exercise.key.low': 11 },
  'exercise.key',
  'the range ends below its start',
);

// Diagrams

refused(
  'a diagram’s parts have different ids',
  DIAGRAM,
  { 'arrows[1].id': 'app' },
  '',
  'two parts have the id "app"',
);
refused(
  'an arrow joins boxes that exist',
  DIAGRAM,
  { 'arrows[0].end': 'nowhere' },
  'arrows[0].end',
  'there is no box "nowhere"',
);
refused(
  'an arrow is drawn only while its boxes are',
  DIAGRAM,
  { 'arrows[1].from': 1 },
  'arrows[1].end',
  'is drawn at a step where the box "cache" is not',
);
refused(
  'an arrow goes when its box goes',
  DIAGRAM,
  { 'boxes[2].until': 3 },
  'arrows[1].end',
  'is drawn at a step where the box "cache" is not',
);
refused(
  'a diagram’s part does not end before it starts',
  DIAGRAM,
  { 'arrows[1].until': 1 },
  'arrows[1].until',
  'ends before it starts',
);

// Sessions

refused('a session number is 1 to 99', BOSS, { number: 100 }, 'number', 'must be 1 to 99');
refused(
  'a session prompt’s parts hold at most 6,000 characters together',
  BOSS,
  { case: 'x'.repeat(5791) },
  'case',
  "the prompt's parts hold 6001 characters; at most 6000 fit",
);
accepted('a session prompt of exactly 6,000 characters passes', BOSS, { case: 'x'.repeat(5790) });
refused('a boss fight has a unit', BOSS, { unit: undefined }, 'unit', 'a boss fight closes a unit');
refused(
  'a boss fight has a hidden flaw',
  BOSS,
  { hiddenFlaws: [] },
  'hiddenFlaws',
  'a boss fight needs a flaw to find',
);
refused(
  'a mock review has a checkpoint',
  MOCK,
  { checkpoint: undefined },
  'checkpoint',
  'a mock review, and nothing else, has a checkpoint',
);
refused(
  'only a mock review has a checkpoint',
  BOSS,
  { checkpoint: 1 },
  'checkpoint',
  'a mock review, and nothing else, has a checkpoint',
);
refused(
  'a scored session has a scoring guide',
  BOSS,
  { guide: undefined },
  'guide',
  'a scored session needs a guide',
);
const dimension = { dimension: 'Fixture', scores: ['none', 'little', 'some', 'good', 'strong'] };
refused(
  'a boss fight is scored on four dimensions',
  BOSS,
  { 'guide[4]': dimension },
  'guide',
  'must have 4 dimensions, not 5',
);
refused(
  'a mock review is scored on five dimensions',
  MOCK,
  { guide: [dimension, dimension, dimension, dimension] },
  'guide',
  'must have 5 dimensions, not 4',
);
test('a scoring guide has a text for every score from 0 to 4', () => {
  const found = problemsAfter(BOSS, { 'guide[0].scores': ['none', 'little', 'some', 'good'] });
  assert.equal(found[0]?.at?.startsWith('guide[0].scores'), true);
});

// The course

refused(
  'units are numbered in order',
  'course.json',
  { 'units[0].number': 2 },
  'units',
  'units must be numbered 1, 2, 3… in order',
);
refused(
  'the closing unit is the last, and the only one',
  'course.json',
  { 'units[0].kind': 'closing' },
  'units',
  'the last unit, and only the last, must be the closing unit',
);
refused(
  'a domain is listed once',
  'course.json',
  { 'domains[1].id': 'payments' },
  'domains',
  '"payments" is listed twice',
);
