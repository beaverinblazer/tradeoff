// The rules a file must meet by itself, held by the schemas. Each test breaks one thing in the
// fixture and expects that problem and no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Diagram, SessionKind, partsAt, stepsOf } from '../../content/schema/index.ts';
import {
  type Changes,
  type FixturePath,
  filesWith,
  itemWith,
  placesOfObjects,
  problemsAfter,
  refused,
} from './fixture.ts';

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
const FLAW = 'episodes/fixture-flaw.json';
const STORY = 'episodes/fixture-story.json';
const LADDER = 'ladders/13-fixture.json';
const NOTE = 'notes/fixture-facts.json';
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
  ['title without a hyphen', { title: 'Designing Data Intensive Applications' }],
  [
    'shop page',
    { url: 'https://www.oreilly.com/library/view/designing-data-intensive-applications/1/' },
  ],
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
  { 'key.accepted[0].answer': 'A' },
  'key.accepted',
  '"A" is listed twice as an answer',
);
for (const [what, path, other] of [
  ['messy case', MESSY, 'B'],
  ['price card', PRICE, 'second'],
] as const) {
  refused(
    `a ${what} whose runs disagree is contested`,
    path,
    { 'key.runs[2]': other },
    'key.contested',
    'the three runs disagree, so the item must be contested',
  );
}
for (const [what, path, other] of [
  ['compare card', COMPARE, 'second'],
  ['note card', 'scenarios/fixture-note.json', 'first'],
] as const) {
  refused(
    `a ${what} whose runs disagree is contested`,
    path,
    { 'key.runs[2]': other, 'key.accepted[0]': { answer: other, why: 'Made up' } },
    'key.contested',
    'the three runs disagree, so the item must be contested',
  );
}
refused(
  'a flaw whose runs disagree is contested',
  FLAW,
  { 'exercise.key.runs[0]': 'app' },
  'exercise.key.contested',
  'the three runs disagree, so the item must be contested',
);
test('another answer is not listed twice for partial credit', () => {
  const other = { answer: 'second', why: 'Made up' };
  assert.deepEqual(problemsAfter(PRICE, { 'key.accepted': [other, other] }), [
    { file: PRICE, at: 'key.accepted', reason: '"second" is listed twice as an answer' },
  ]);
});
refused(
  'an exercise whose runs disagree is contested',
  'episodes/fixture-story.json',
  { 'exercise.key.runs[0]': 'add-queue' },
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
  'key.runs[0]',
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
  test(`every answer a ${what} card’s key names is one of its choices`, () => {
    const found = problemsAfter(path, {
      'key.answer': 'third',
      'key.accepted': [{ answer: 'fourth', why: 'Made up' }],
      'key.runs': ['third', 'third', 'fifth'],
    });
    assert.deepEqual(
      found.filter(({ reason }) => reason.endsWith('is not a choice')),
      [
        { file: path, at: 'key.answer', reason: '"third" is not a choice' },
        { file: path, at: 'key.accepted[0].answer', reason: '"fourth" is not a choice' },
        { file: path, at: 'key.runs[0]', reason: '"third" is not a choice' },
        { file: path, at: 'key.runs[1]', reason: '"third" is not a choice' },
        { file: path, at: 'key.runs[2]', reason: '"fifth" is not a choice' },
      ],
    );
  });
}
refused(
  'choices have different ids',
  PRICE,
  { 'choices[2]': { id: 'first', text: 'Again' } },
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
  { 'exercise.key.accepted[0].answer': 'pray' },
  'exercise.key.accepted[0].answer',
  '"pray" is not a choice',
);
refused(
  'a story fork’s choices have different ids',
  'episodes/fixture-story.json',
  { 'exercise.choices[2]': { id: 'drop-cache', text: 'Again' } },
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
  { checkpoint: undefined, after: 'fixture-outage' },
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
const PLACE = 'every session but the mock review of week 0 names the episode it follows';
refused('a session names the episode it follows', BOSS, { after: undefined }, 'after', PLACE);
refused('a mock review after week 0 names it too', MOCK, { checkpoint: 1 }, 'after', PLACE);
refused(
  'the mock review of week 0 follows no episode',
  MOCK,
  { after: 'fixture-story' },
  'after',
  PLACE,
);
test('every session has a scoring guide', () => {
  assert.deepEqual(
    problemsAfter(BOSS, { guide: undefined }).map(({ at }) => at),
    ['guide'],
  );
});
const dimension = { dimension: 'Fixture', scores: ['none', 'little', 'some', 'good', 'strong'] };
const three = ['One', 'Two', 'Three'];
const drill = {
  kind: 'challenge-drill',
  unit: undefined,
  case: undefined,
  pitches: three,
  hiddenFlaws: three,
};
accepted('a drill has three pitches, each with its flaw, and no case', BOSS, drill);
for (const pitches of [undefined, three.slice(1), [...three, 'Four']]) {
  const count = pitches?.length ?? 0;
  refused(
    `a drill does not have ${count} pitches`,
    BOSS,
    { ...drill, pitches },
    'pitches',
    `a challenge-drill has 3 pitches, not ${count}`,
  );
}
for (const kind of SessionKind.options.filter((one) => one !== 'challenge-drill')) {
  test(`a ${kind} has no pitches`, () => {
    const found = problemsAfter(BOSS, { kind, pitches: three });
    const reason = `a ${kind} has 0 pitches, not 3`;
    assert.ok(found.some((one) => one.at === 'pitches' && one.reason === reason));
  });
}
refused(
  'a drill has one flaw for each pitch',
  BOSS,
  { ...drill, hiddenFlaws: ['One'] },
  'hiddenFlaws',
  'a drill has one hidden flaw for each pitch',
);
const CASE = 'every session but a drill, which has pitches, has a case';
refused('a drill has no case', BOSS, { ...drill, case: 'Made up' }, 'case', CASE);
refused('every other session has a case', BOSS, { case: undefined }, 'case', CASE);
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

refused(
  'a test has a scenario once',
  'course.json',
  { 'tests.final[6]': 'fixture-test-13' },
  'tests.final',
  '"fixture-test-13" is listed twice',
);
for (const [what, changes] of [
  ['another', { 'tests.final[0]': 'fixture-fork' }],
  ['one more', { 'tests.final[6]': 'fixture-fork' }],
  ['one less', { 'tests.weekZero[6]': 'fixture-fork' }],
] as const) {
  refused(
    `the final test asks what the first asked, not ${what}`,
    'course.json',
    changes,
    'tests.final',
    'the final test must ask the scenarios of the week-0 test, or none yet',
  );
}

// Every accepted answer makes its own case

for (const [what, path, key, fields] of [
  ['fork', FORK, 'key', ['why', 'reason', 'decidedBy', 'cost', 'whatFlips']],
  ['messy case', MESSY, 'key', ['why', 'cost', 'whatFlips']],
  ['price card', PRICE, 'key', ['why']],
  ['story fork', STORY, 'exercise.key', ['why', 'reason']],
  ['flaw', FLAW, 'exercise.key', ['why']],
] as const) {
  for (const field of fields) {
    test(`another accepted answer of a ${what} has its own ${field}`, () => {
      const place = `${key}.accepted[0].${field}`;
      assert.deepEqual(
        problemsAfter(path, { [place]: undefined }).map(({ at }) => at),
        [place],
      );
    });
  }
}
refused(
  'an accepted answer’s reason is one of the reasons',
  FORK,
  { 'key.accepted[0].reason': 'third' },
  'key.accepted[0].reason',
  '"third" is not one of the reasons',
);
refused(
  'an accepted answer’s deciding words are quoted from the scenario',
  FORK,
  { 'key.accepted[0].decidedBy': ['three people'] },
  'key.accepted[0].decidedBy',
  '"three people" is not in the scenario\'s text',
);
refused(
  'a quote is letter for letter',
  FORK,
  { 'key.decidedBy': ['Ten orders a day'] },
  'key.decidedBy',
  '"Ten orders a day" is not in the scenario\'s text',
);
accepted('a contested ask card may have runs that pick lesser questions', ASK, {
  'key.runs[0]': ['worth-3', 'worth-1'],
  'key.contested': contested,
});

// Unknown fields, wherever they are

test('a field the schema does not know is refused in every object of every kind', () => {
  let tried = 0;
  for (const { path } of filesWith()) {
    const file = path as FixturePath;
    for (const place of placesOfObjects(itemWith(file))) {
      const field = place === '' ? 'contestd' : `${place}.contestd`;
      const found = problemsAfter(file, { [field]: 'a misspelling' });
      assert.ok(
        found.some((problem) => problem.reason.includes('contestd')),
        `${path} ${field}`,
      );
      tried += 1;
    }
  }
  assert.ok(tried > 100, `${tried} objects`);
});

// Limits: one more, or one less, than fits

const many = <T>(count: number, make: (i: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));
const choice = (i: number) => ({ id: `c-${i}`, text: 'Made up' });
const option = (i: number) => ({
  id: 'ABCDEF'[i],
  name: 'Made up',
  winsWhen: 'Made up',
  costs: 'Made up',
});
const question = (i: number) => ({ id: `q-${i}`, text: 'Made up?', worth: 2, why: 'Made up' });
const line = { dimension: 'Made up', scores: ['none', 'little', 'some', 'good', 'strong'] };

for (const [what, path, place, value, others] of [
  ['a decision has at least 2 options', DECISION, 'options', many(1, option)],
  ['a decision has at most 5 options', DECISION, 'options', many(6, option)],
  ['a decision has a dimension', DECISION, 'dimensions', []],
  ['a decision says what decides', DECISION, 'whatDecides', []],
  ['a decision says what flips it', DECISION, 'whatFlips', []],
  ['the lens has a question', DECISION, 'lens.questions', []],
  ['the lens has a warning sign', DECISION, 'lens.warningSigns', []],
  ['a unit number is at least 1', DECISION, 'unit', 0],
  ['a DDIA chapter is at least 1', DECISION, 'ddia[0]', 0],
  ['a DDIA chapter is at most 14', NOTE, 'ddia[0]', 15, { ddia: [1] }],
  ['a list of DDIA chapters is not empty', DECISION, 'ddia', []],
  [
    'a ladder has at least 2 steps',
    LADDER,
    'steps',
    [{ change: 'a', best: 'A', why: 'b', youPay: 'c' }],
  ],
  ['a card has at least 2 choices', PRICE, 'choices', many(1, choice)],
  ['a card has at most 6 choices', PRICE, 'choices', many(7, choice)],
  ['a fork’s key quotes something', FORK, 'key.decidedBy', []],
  ['an ask card has at least 4 questions', ASK, 'questions', many(3, question)],
  ['an ask card has at most 6 questions', ASK, 'questions', many(7, question)],
  ['a question’s worth is at least 0', ASK, 'questions[3].worth', -1],
  ['a question’s worth is at most 3', ASK, 'questions[0].worth', 4],
  ['a diagram has a box', DIAGRAM, 'boxes', []],
  ['a box’s column is at least 0', DIAGRAM, 'boxes[0].column', -1],
  ['a box’s row is at least 0', DIAGRAM, 'boxes[0].row', -1],
  ['a part’s first step is at least 1', DIAGRAM, 'boxes[0].from', 0],
  ['a part’s last step is at least 1', DIAGRAM, 'boxes[0].until', 0],
  ['an estimate is not below 0', 'episodes/fixture-closing.json', 'exercise.key.low', -1],
  ['an estimate’s end is not below 0', 'episodes/fixture-closing.json', 'exercise.key.high', -1],
  ['an episode’s place is at least 1', STORY, 'place', 0],
  ['an episode’s diagram step is at least 1', STORY, 'diagram.step', 0],
  ['an episode teaches a ladder step', STORY, 'ladder.steps', []],
  ['a ladder step is at least 1', STORY, 'ladder.steps[0]', 0],
  ['ladder steps go up', STORY, 'ladder.steps', [2, 1]],
  ['a ladder step is taught once in an episode', STORY, 'ladder.steps', [1, 1]],
  ['a prompt’s version is at least 1', BOSS, 'version', 0],
  ['a checkpoint is at least 0', MOCK, 'checkpoint', -1],
  ['a checkpoint is at most 3', MOCK, 'checkpoint', 4],
  ['a scoring guide is not empty', BOSS, 'guide', [], drill],
  ['a scoring guide has at most 5 dimensions', BOSS, 'guide', many(6, () => line), drill],
] as const) {
  test(what, () => {
    const found = problemsAfter(path, { ...others, [place]: value });
    assert.ok(
      found.some((problem) => problem.at === place),
      JSON.stringify(found),
    );
  });
}
accepted('a session other than a boss fight or mock review may have a shorter guide', BOSS, {
  ...drill,
  guide: [line],
});
test('a course has a unit', () => {
  const found = problemsAfter('course.json', { units: [] });
  assert.ok(
    found.some(({ reason }) => reason.startsWith('Too small')),
    JSON.stringify(found),
  );
});

// Decisions, by name

refused(
  'a decision is not confused with itself',
  DECISION,
  { 'confusedWith[0].decision': 13 },
  'confusedWith[0]',
  'a decision is not confused with itself',
);
refused(
  'a dimension is listed once',
  DECISION,
  { 'dimensions[1]': { name: 'latency', values: { A: 'a', B: 'b', C: 'c' } } },
  'dimensions',
  '"latency" is listed twice',
);

// Diagrams that change

refused(
  'two boxes are not drawn in one cell at the same step',
  DIAGRAM,
  { 'boxes[1].column': 0 },
  'boxes[1]',
  'is drawn in the same cell as "app"',
);
accepted('two boxes may share a column', DIAGRAM, { 'boxes[1].column': 0, 'boxes[1].row': 1 });
for (const [name, first, second] of [
  ['before', { until: 1 }, { from: 2 }],
  ['after', { from: 2 }, { until: 1 }],
] as const) {
  test(`a box may take the cell of one that is there only ${name}`, () => {
    const box = { label: 'Made up', kind: 'store', column: 5, row: 5, from: 1 };
    const boxes = [
      { ...box, id: 'one', ...first },
      { ...box, id: 'two', ...second },
    ];
    const diagram = { id: 'fixture-swap', title: 'FIXTURE: a swap', boxes };
    assert.equal(Diagram.safeParse(diagram).success, true);
  });
}
test('a part is drawn from its first step to its last', () => {
  const diagram = Diagram.parse(itemWith(DIAGRAM, { 'boxes[2].until': 3, 'arrows[1].until': 2 }));
  const drawn = [1, 2, 3, 4].map((step) => partsAt(diagram, step).join(' '));
  assert.deepEqual(drawn, [
    'app server order',
    'app server cache order read',
    'app server cache order',
    'app server order',
  ]);
});
test('a diagram’s last step is where a part last appears or goes', () => {
  const steps = (changes: Changes) => stepsOf(Diagram.parse(itemWith(DIAGRAM, changes)));
  assert.equal(steps({}), 2);
  assert.equal(steps({ 'boxes[2].until': 3, 'arrows[1].until': 3 }), 4);
});
