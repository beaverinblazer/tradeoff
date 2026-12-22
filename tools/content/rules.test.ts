// The rules between files, and against today's date. Each test breaks one thing in the fixture and
// expects that problem and no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sessionPrompt } from '../../app/src/sessions/prompt.ts';
import { Session, SessionKind } from '../../content/schema/index.ts';
import { contentProblems } from './check.ts';
import {
  TODAY,
  filesWith,
  itemWith,
  problemsAfter,
  refused,
  refusedAmongOthers,
} from './fixture.ts';
import { audienceNamed } from './rules/audience.ts';
import { monthsLater } from './rules/freshness.ts';

// Unique

test('a decision number is used once', () => {
  const twin = itemWith('decisions/13-fixture.json');
  assert.deepEqual(contentProblems(filesWith({ 'decisions/13-twin.json': twin }), TODAY), [
    {
      file: 'decisions/13-twin.json',
      at: 'number',
      reason: 'decision 13 is already decisions/13-fixture.json',
    },
  ]);
});

test('a decision has one ladder', () => {
  const twin = itemWith('ladders/13-fixture.json');
  assert.deepEqual(contentProblems(filesWith({ 'ladders/13-twin.json': twin }), TODAY), [
    {
      file: 'ladders/13-twin.json',
      at: 'decision',
      reason: 'the ladder of decision 13 is already ladders/13-fixture.json',
    },
  ]);
});

test('a page is one source, also with a slash at the end of its address', () => {
  const { url } = itemWith('sources/fixture-docs.json') as { url: string };
  const twin = itemWith('sources/fixture-docs.json', { id: 'fixture-twin', url: `${url}/` });
  assert.deepEqual(contentProblems(filesWith({ 'sources/fixture-twin.json': twin }), TODAY), [
    {
      file: 'sources/fixture-twin.json',
      at: 'url',
      reason: `the page ${url} is already sources/fixture-docs.json`,
    },
  ]);
});

refused(
  'a session number is used once',
  'sessions/fixture-mock.json',
  { number: 1 },
  'number',
  'session 1 is already sessions/fixture-boss.json',
);

test('a checkpoint has one mock review', () => {
  const twin = itemWith('sessions/fixture-mock.json', { id: 'fixture-twin', number: 3 });
  assert.deepEqual(contentProblems(filesWith({ 'sessions/fixture-twin.json': twin }), TODAY), [
    {
      file: 'sessions/fixture-twin.json',
      at: 'checkpoint',
      reason: 'the mock review of checkpoint 0 is already sessions/fixture-mock.json',
    },
  ]);
});

refused(
  'an episode’s place in its unit is its own',
  'episodes/fixture-flaw.json',
  { place: 1 },
  'place',
  'episode 1 of unit 1 is already episodes/fixture-story.json',
);

// References

for (const [path, place, value, missing] of [
  ['decisions/13-fixture.json', 'unit', 9, 'unit "9"'],
  ['decisions/13-fixture.json', 'confusedWith[0].decision', 70, 'decision "70"'],
  ['decisions/13-fixture.json', 'sources[0].source', 'gone', 'source "gone"'],
  ['notes/fixture-facts.json', 'decisions[0]', 70, 'decision "70"'],
  ['notes/fixture-facts.json', 'sources[0].source', 'gone', 'source "gone"'],
  ['ladders/13-fixture.json', 'sources[0].source', 'gone', 'source "gone"'],
  ['scenarios/fixture-fork.json', 'decision', 70, 'decision "70"'],
  ['scenarios/fixture-fork.json', 'domain', 'gone', 'domain "gone"'],
  ['scenarios/fixture-fork.json', 'key.sources[0].source', 'gone', 'source "gone"'],
  ['scenarios/fixture-compare.json', 'cases[1].domain', 'gone', 'domain "gone"'],
  ['episodes/fixture-story.json', 'diagram.id', 'gone', 'diagram "gone"'],
  ['episodes/fixture-story.json', 'notes[0]', 'gone', 'note "gone"'],
  ['episodes/fixture-outage.json', 'exercise.postmortem', 'gone', 'source "gone"'],
  ['sessions/fixture-boss.json', 'decisions[0]', 70, 'decision "70"'],
  ['sessions/fixture-boss.json', 'after', 'gone', 'episode "gone"'],
] as const) {
  refused(
    `every reference resolves: ${path} ${place}`,
    path,
    { [place]: value },
    place,
    `there is no ${missing}`,
  );
}

// These also take a session out of its place.
for (const [path, place, value, missing] of [
  ['episodes/fixture-story.json', 'unit', 9, 'unit "9"'],
  ['episodes/fixture-story.json', 'ladder.decision', 14, 'ladder of decision 14'],
  ['sessions/fixture-boss.json', 'unit', 9, 'unit "9"'],
] as const) {
  refusedAmongOthers(
    `every reference resolves: ${path} ${place}`,
    path,
    { [place]: value },
    place,
    `there is no ${missing}`,
  );
}

test('every reference resolves: both tests', () => {
  const changes = { 'tests.weekZero[6]': 'gone', 'tests.final[6]': 'gone' };
  assert.deepEqual(
    problemsAfter('course.json', changes),
    ['tests.weekZero[6]', 'tests.final[6]'].map((at) => ({
      file: 'course.json',
      at,
      reason: 'there is no scenario "gone"',
    })),
  );
});

test('every reference resolves: a ladder’s decision', () => {
  const lost = itemWith('ladders/13-fixture.json', { decision: 70 });
  assert.deepEqual(contentProblems(filesWith({ 'ladders/70-lost.json': lost }), TODAY), [
    { file: 'ladders/70-lost.json', at: 'decision', reason: 'there is no decision "70"' },
  ]);
});

test('every reference resolves: a card’s note', () => {
  const lost = itemWith('scenarios/fixture-note.json', { id: 'fixture-lost', note: 'gone' });
  assert.deepEqual(contentProblems(filesWith({ 'scenarios/fixture-lost.json': lost }), TODAY), [
    { file: 'scenarios/fixture-lost.json', at: 'note', reason: 'there is no note "gone"' },
  ]);
});

for (const [path, changes, at] of [
  ['ladders/13-fixture.json', { 'steps[2].best': 'E' }, 'steps[2].best'],
  ['scenarios/fixture-fork.json', { 'key.accepted[0].answer': 'E' }, 'key.accepted[0].answer'],
  ['scenarios/fixture-messy.json', { 'key.accepted[0].answer': 'E' }, 'key.accepted[0].answer'],
  ['scenarios/fixture-shift.json', { option: 'E' }, 'option'],
  ['scenarios/fixture-price.json', { option: 'E' }, 'option'],
] as const) {
  refused(
    `an option is one the decision has: ${path}`,
    path,
    changes,
    at,
    'decision 13 has no option E',
  );
}

test('every option a key names is one the decision has', () => {
  const found = problemsAfter('scenarios/fixture-messy.json', {
    'key.answer': 'E',
    'key.runs': ['E', 'E', 'D'],
    'key.accepted[0].answer': 'D',
    'key.contested': { why: 'Made-up experts split' },
  });
  assert.deepEqual(
    found.map(({ at }) => at),
    ['key.answer', 'key.accepted[0].answer', 'key.runs[0]', 'key.runs[1]', 'key.runs[2]'],
  );
});

refused(
  'an episode teaches steps its ladder has',
  'episodes/fixture-story.json',
  { 'ladder.steps': [1, 2, 3, 4] },
  'ladder.steps',
  'the ladder has 3 steps, so no step 4',
);
refused(
  'an episode shows a step its diagram has',
  'episodes/fixture-story.json',
  { 'diagram.step': 3 },
  'diagram.step',
  '"fixture-shop" has 2 steps, so no step 3',
);
refused(
  'a part to tap is on the diagram at the episode’s step',
  'episodes/fixture-story.json',
  { 'diagram.step': 1 },
  'exercise.choices[0].part',
  '"cache" is not on the episode\'s diagram at its step',
);
for (const [what, changes, parts] of [
  ['needs a diagram', { diagram: undefined }, ['server', 'app', 'server', 'server', 'server']],
  [
    'is on the diagram, as is every answer to it',
    {
      'exercise.key.answer': 'x',
      'exercise.key.accepted[0].answer': 'y',
      'exercise.key.runs': ['x', 'x', 'y'],
      'exercise.key.contested': { why: 'Made-up experts split' },
    },
    ['x', 'y', 'x', 'x', 'y'],
  ],
] as const) {
  test(`a flaw to tap ${what}`, () => {
    const places = ['answer', 'accepted[0].answer', 'runs[0]', 'runs[1]', 'runs[2]'];
    assert.deepEqual(
      problemsAfter('episodes/fixture-flaw.json', changes),
      places.map((place, i) => ({
        file: 'episodes/fixture-flaw.json',
        at: `exercise.key.${place}`,
        reason: `"${parts[i] ?? ''}" is not on the episode's diagram at its step`,
      })),
    );
  });
}

// The two tests

for (const [what, path, reason] of [
  ['every control', 'scenarios/fixture-test-94.json', 'asks nothing about control decision 94'],
  [
    'a taught decision too',
    'scenarios/fixture-test-13.json',
    'asks nothing about a taught decision',
  ],
] as const) {
  test(`the tests ask about ${what}`, () => {
    assert.deepEqual(problemsAfter(path, { decision: 90 }), [
      { file: 'course.json', at: 'tests.weekZero', reason },
    ]);
  });
}
refused(
  'there is a final test before a closing unit that has an episode',
  'course.json',
  { 'tests.final': [] },
  'tests.final',
  'is empty, and the closing unit teaches the controls after it',
);

test('while the closing unit is not written, the final test may wait, and both tests too', () => {
  const unwritten = {
    'episodes/fixture-closing.json': undefined,
    'scenarios/fixture-control.json': undefined,
  };
  for (const tests of [{ 'tests.final': [] }, { 'tests.weekZero': [], 'tests.final': [] }]) {
    const files = filesWith({ ...unwritten, 'course.json': itemWith('course.json', tests) });
    assert.deepEqual(contentProblems(files, TODAY), []);
  }
});

// Controls

test('the closing unit holds exactly five decisions', () => {
  const sixth = itemWith('decisions/94-fixture.json', { number: 95 });
  for (const [files, count] of [
    [
      filesWith({
        'decisions/94-fixture.json': itemWith('decisions/94-fixture.json', { unit: 1 }),
      }),
      4,
    ],
    [filesWith({ 'decisions/95-fixture.json': sixth }), 6],
  ] as const) {
    // A sixth control has no question in the tests either.
    const found = contentProblems(files, TODAY).filter(({ at }) => at === 'units');
    assert.deepEqual(found, [
      {
        file: 'course.json',
        at: 'units',
        reason: `the closing unit must hold exactly 5 decisions, the controls; it has ${count}`,
      },
    ]);
  }
});

const only =
  'belongs to the control decisions: only the tests and the closing unit may refer to it';
for (const [what, path, place, value, named] of [
  ['taught decision', 'decisions/13-fixture.json', 'confusedWith[0].decision', 90, 'decision 90'],
  ['taught note', 'notes/fixture-facts.json', 'decisions[1]', 90, 'decision 90'],
  [
    'taught episode, by a ladder',
    'episodes/fixture-story.json',
    'ladder.decision',
    90,
    'ladder 90',
  ],
  [
    'taught episode, by a note',
    'episodes/fixture-story.json',
    'notes[0]',
    'fixture-control',
    'note fixture-control',
  ],
  ['boss fight', 'sessions/fixture-boss.json', 'decisions[0]', 90, 'decision 90'],
  ['mock review', 'sessions/fixture-mock.json', 'decisions', [90], 'decision 90'],
] as const) {
  // Such a session is also about a decision not taught by then.
  refusedAmongOthers(
    `a control is untaught: a ${what} may not refer to one`,
    path,
    { [place]: value },
    place === 'decisions' ? 'decisions[0]' : place,
    `${named} ${only}`,
  );
}

test('the closing unit and a control’s own content may refer to controls', () => {
  const files = filesWith({
    'decisions/90-fixture.json': itemWith('decisions/90-fixture.json', {
      confusedWith: [{ decision: 91, why: 'Both are made up' }],
    }),
    'sessions/fixture-boss.json': itemWith('sessions/fixture-boss.json', {
      unit: 3,
      after: 'fixture-closing',
      decisions: [90],
    }),
  });
  assert.deepEqual(contentProblems(files, TODAY), []);
});

test('the practice of a control’s note is the closing unit’s own', () => {
  const practice = itemWith('scenarios/fixture-note.json', {
    id: 'fixture-control-practice',
    note: 'fixture-control',
  });
  const files = filesWith({ 'scenarios/fixture-control-practice.json': practice });
  assert.deepEqual(contentProblems(files, TODAY), []);
});

test('a note that serves no decision is not a control’s: taught episodes may use it', () => {
  const changes = { 'notes[0]': 'fixture-topic' };
  assert.deepEqual(problemsAfter('episodes/fixture-story.json', changes), []);
});

// Sources

for (const [what, path, place] of [
  ['decision', 'decisions/13-fixture.json', 'sources'],
  ['note', 'notes/fixture-facts.json', 'sources'],
  ['ladder', 'ladders/13-fixture.json', 'sources'],
  ['scenario', 'scenarios/fixture-fork.json', 'key.sources'],
] as const) {
  refused(
    `a ${what} does not rest on essays alone`,
    path,
    { [`${place}[0].source`]: 'fixture-essay' },
    place,
    'rests on essays alone: it needs a paper, documentation, a postmortem or a law',
  );
}

test('an essay beside a stronger source is fine', () => {
  const second = { source: 'fixture-essay', for: 'FIXTURE: the other side' };
  assert.deepEqual(problemsAfter('decisions/13-fixture.json', { 'sources[1]': second }), []);
});

refused(
  'an outage’s source is a postmortem',
  'episodes/fixture-outage.json',
  { 'exercise.postmortem': 'fixture-docs' },
  'exercise.postmortem',
  'must be a postmortem, not of the kind "docs"',
);

// Freshness

const AGENTS = 'decisions/14-fixture.json';
for (const [path, area] of [
  [AGENTS, 'ai-agents'],
  ['notes/fixture-topic.json', 'ai-features'],
] as const) {
  refused(
    `content in the area ${area} says when it was last checked`,
    path,
    { area, checked: undefined },
    'checked',
    `is missing: the area "${area}" moves fast`,
  );
}
refused(
  'fast-moving content is checked again after six months',
  AGENTS,
  { checked: '2026-06-21' },
  'checked',
  '2026-06-21 is more than 6 months ago: check it again',
);
refused(
  'fast-moving content outside AI is checked again after six months too',
  'notes/fixture-facts.json',
  { checked: '2026-06-21' },
  'checked',
  '2026-06-21 is more than 6 months ago: check it again',
);
test('content checked exactly six months ago, or today, is still fresh', () => {
  for (const checked of ['2026-06-22', TODAY]) {
    assert.deepEqual(problemsAfter(AGENTS, { checked }), []);
  }
});
refused(
  'content was not last checked in the future',
  AGENTS,
  { checked: '2026-12-23' },
  'checked',
  '2026-12-23 is in the future',
);
refused(
  'a source was not opened in the future',
  'sources/fixture-docs.json',
  { opened: '2026-12-23' },
  'opened',
  '2026-12-23 is in the future',
);
test('six months after a month’s last day is a real day', () => {
  assert.equal(monthsLater('2026-08-31', 6), '2027-02-28');
  assert.equal(monthsLater('2027-08-31', 6), '2028-02-29');
  assert.equal(monthsLater('2026-07-15', 6), '2027-01-15');
});

// Practice

test('a concept note that serves no decision has practice', () => {
  const files = filesWith({ 'scenarios/fixture-note.json': undefined });
  assert.deepEqual(contentProblems(files, TODAY), [
    {
      file: 'notes/fixture-topic.json',
      at: 'decisions',
      reason: 'serves no decision, so it needs a note card',
    },
  ]);
});

// Audience

for (const [path, place, text, named] of [
  ['course.json', 'units[0].title', 'Caching for engineering managers', 'engineering managers'],
  ['decisions/13-fixture.json', 'lens.strongAnswer', 'As a manager, ask first.', 'As a manager,'],
  ['notes/fixture-facts.json', 'text', 'What an EM needs from a log.', 'EM'],
  ['scenarios/fixture-shift.json', 'newFact', 'You are the tech lead.', 'You are the tech lead'],
  ['scenarios/fixture-shift.json', 'key.why', 'As a manager, wait.', 'As a manager,'],
  ['ladders/13-fixture.json', 'steps[0].why', 'You are the CTO.', 'You are the CTO'],
  ['episodes/fixture-story.json', 'story', 'You’re a new CTO.', 'You’re a new CTO'],
  ['diagrams/fixture-shop.json', 'title', 'A lesson for architects', 'lesson for architects'],
  ['sessions/fixture-boss.json', 'title', 'Managers: read this', 'Managers:'],
  [
    'sessions/fixture-boss.json',
    'case',
    'Your job as an architect is to ask.',
    'Your job as an architect',
  ],
  [
    'sessions/fixture-boss.json',
    'persona',
    'The learner is a senior engineer.',
    'learner is a senior engineer',
  ],
  [
    'sessions/fixture-boss.json',
    'persona',
    'This lesson is for engineering managers.',
    'engineering managers',
  ],
] as const) {
  refused(
    `no text names a job title as its audience: ${path} ${place}: ${text}`,
    path,
    { [place]: text },
    place,
    `names a job title as its audience: "${named}"`,
  );
}

test('no text speaks to the learner by a job title, in a scene either', () => {
  for (const text of [
    'As a tech lead, ask who pays for it.',
    'As a manager, start with the numbers.',
    'The queue is full. As a manager, what do you ask?',
    'What would you, as a manager, ask first?',
    'What, as a manager, would you ask first?',
    'What do you ask as a staff engineer?',
    'You work as a platform engineer at a bank.',
    'You are an EM at a bank.',
  ]) {
    assert.notEqual(audienceNamed(text, 'scene'), undefined, text);
    assert.notEqual(audienceNamed(text, 'teaches'), undefined, text);
  }
});

test('text that teaches does not say which job title it is for', () => {
  for (const text of [
    'For tech leads: start here.',
    'A guide for managers.',
    'Managers: read this first.',
    'Useful for senior engineers.',
    'This course is meant for hands-on leads.',
    'Developers need to understand this.',
  ]) {
    assert.notEqual(audienceNamed(text, 'teaches'), undefined, text);
  }
});

// Sentences about a scene's own people, each of them close to a form that is refused elsewhere.
const PEOPLE = [
  'An internal HR tool lets managers approve time-off requests.',
  'As a manager approves a request, the payroll system registers it.',
  'You join as the person who leads its design reviews.',
  'You are asked by the platform team’s lead engineer to review it.',
  'The team has six backend engineers and the CTO is wary of new parts.',
  'You are leading the review: an engineer presents the design.',
  'You sketch it on paper; the AI reviews it as a principal engineer would.',
  'Developers must ask the platform team before adding a table.',
  'Engineers must know within a minute that the queue is full.',
  'The report is meant for managers at each warehouse.',
  'The API is written for developers outside the company.',
  'Drivers see one order. For managers: a list of all of them.',
  'The engineering manager signs off each release.',
  'The manager must know whether payroll took it before leaving the page.',
  'Developers must learn a second tool.',
];
for (const [path, places] of [
  ['scenarios/fixture-ask.json', ['text', 'questions[0].text', 'questions[0].why', 'key.why']],
  ['scenarios/fixture-shift.json', ['newFact']],
  ['scenarios/fixture-fork.json', ['key.cost', 'key.whatFlips', 'key.accepted[0].cost']],
  ['diagrams/fixture-shop.json', ['boxes[0].label']],
  ['scenarios/fixture-price.json', ['choices[0].text']],
  ['scenarios/fixture-compare.json', ['cases[0].text']],
  ['ladders/13-fixture.json', ['setting', 'steps[0].change', 'steps[0].why', 'steps[0].youPay']],
  ['episodes/fixture-story.json', ['story', 'exercise.choices[0].text', 'exercise.key.why']],
  ['episodes/fixture-outage.json', ['exercise.symptoms']],
  ['sessions/fixture-boss.json', ['case', 'hiddenFlaws[0]']],
  ['sessions/fixture-drill.json', ['pitches[0]', 'hiddenFlaws[0]']],
] as const) {
  test(`people in a scene may have a job title: ${path}`, () => {
    for (const place of places) {
      for (const text of PEOPLE) {
        assert.deepEqual(problemsAfter(path, { [place]: text }), [], `${place}: ${text}`);
      }
    }
  });
}

test('a messy case may quote its own people in its constraints', () => {
  const people = 'Engineers must know within a minute that the queue is full.';
  const changes = {
    text: `${people} One server. No money.`,
    constraints: [people, 'One server', 'No money'],
  };
  assert.deepEqual(problemsAfter('scenarios/fixture-messy.json', changes), []);
});

test('a scenario may quote its own people in its key', () => {
  const text = 'Engineers must know within a minute that the queue is full.';
  const changes = { text, 'key.decidedBy': [text], 'key.accepted[0].decidedBy': [text] };
  assert.deepEqual(problemsAfter('scenarios/fixture-fork.json', changes), []);
});

// Sessions in their place

const BOSS = 'sessions/fixture-boss.json';
const MOCK = 'sessions/fixture-mock.json';

test('two sessions do not follow the same episode', () => {
  const twin = itemWith(BOSS, { id: 'fixture-twin', number: 3 });
  assert.deepEqual(contentProblems(filesWith({ 'sessions/fixture-twin.json': twin }), TODAY), [
    {
      file: 'sessions/fixture-twin.json',
      at: 'after',
      reason: `the session after "fixture-flaw" is already ${BOSS}`,
    },
  ]);
});

test('a mock review may follow the episode that a boss fight follows', () => {
  assert.deepEqual(problemsAfter(MOCK, { checkpoint: 1, after: 'fixture-flaw' }), []);
});

const NOT_YET = "the ladder of decision 13 isn't done by then";
refused(
  'the mock review of week 0 is about no decision: nothing is taught yet',
  MOCK,
  { decisions: [13] },
  'decisions[0]',
  NOT_YET,
);
test('a session is not about a decision whose ladder has a step that no episode has taught', () => {
  assert.deepEqual(problemsAfter('episodes/fixture-story.json', { 'ladder.steps': [1, 2] }), [
    { file: BOSS, at: 'decisions[0]', reason: NOT_YET },
  ]);
});
test('a session may be about a decision whose last ladder step its own episode teaches', () => {
  const files = filesWith({
    'episodes/fixture-story.json': itemWith('episodes/fixture-story.json', {
      'ladder.steps': [1, 2],
    }),
    'episodes/fixture-flaw.json': itemWith('episodes/fixture-flaw.json', {
      ladder: { decision: 13, steps: [3] },
    }),
  });
  assert.deepEqual(contentProblems(files, TODAY), []);
});
test('a session is not about a decision whose ladder a later episode goes on with', () => {
  const files = filesWith({
    'episodes/fixture-outage.json': itemWith('episodes/fixture-outage.json', {
      ladder: { decision: 13, steps: [3] },
    }),
  });
  assert.deepEqual(contentProblems(files, TODAY), [
    { file: BOSS, at: 'decisions[0]', reason: NOT_YET },
  ]);
});
refused(
  'a session is not about a decision that has no ladder',
  BOSS,
  { decisions: [14] },
  'decisions[0]',
  'decision 14 has no ladder yet',
);
refused(
  'a session is in the unit of the episode it follows',
  BOSS,
  { unit: 2 },
  'unit',
  'the episode it follows is in unit 1, not 2',
);

test('the checkpoints come in their order', () => {
  const review = (checkpoint: number, after: string) =>
    itemWith(MOCK, {
      id: `fixture-mock-${checkpoint}`,
      number: 10 + checkpoint,
      checkpoint,
      after,
    });
  const check = (first: string, second: string) =>
    contentProblems(
      filesWith({
        'sessions/fixture-mock-1.json': review(1, first),
        'sessions/fixture-mock-2.json': review(2, second),
      }),
      TODAY,
    );
  assert.deepEqual(check('fixture-flaw', 'fixture-outage'), []);
  assert.deepEqual(check('fixture-outage', 'fixture-flaw'), [
    {
      file: 'sessions/fixture-mock-2.json',
      at: 'after',
      reason: 'checkpoint 1 is not before it: sessions/fixture-mock-1.json',
    },
  ]);
  assert.equal(check('fixture-flaw', 'fixture-flaw').length, 1);
});

// Prompts

const readFixture = (item: unknown) => ({ value: Session.parse(item) });

/** The boss fight's prompt, made exactly so long by its case. */
const promptOf = (length: number) => {
  const { value } = readFixture(itemWith(BOSS, { case: 'x' }));
  const asked = [{ number: 13, question: 'FIXTURE: which way for 13?' }];
  return { case: 'x'.repeat(length - sessionPrompt(value, asked).length + 1) };
};

test('a session’s whole prompt of exactly 6,000 characters passes', () => {
  assert.deepEqual(problemsAfter(BOSS, promptOf(6000)), []);
});
refused(
  'a session’s whole prompt, the app’s part included, holds at most 6,000 characters',
  BOSS,
  promptOf(6001),
  'case',
  'the whole prompt has 6001 characters; at most 6000 fit',
);
test('a drill’s prompt that is too long says so at its pitches', () => {
  const drill = {
    kind: 'challenge-drill',
    unit: undefined,
    case: undefined,
    pitches: ['x'.repeat(6000), 'Two', 'Three'],
    hiddenFlaws: ['One', 'Two', 'Three'],
  };
  assert.deepEqual(
    problemsAfter(BOSS, drill).map(({ at }) => at),
    ['pitches'],
  );
});
test('the questions of the decisions count as part of the prompt', () => {
  const long = itemWith('decisions/13-fixture.json', { question: 'x'.repeat(6000) });
  const found = contentProblems(filesWith({ 'decisions/13-fixture.json': long }), TODAY);
  assert.deepEqual(
    found.flatMap(({ file, at }) => (file.startsWith('sessions/') ? [[file, at]] : [])),
    [[BOSS, 'case']],
  );
});
for (const [name, path] of [
  ['a fork’s', 'scenarios/fixture-fork.json'],
  ['a messy case’s', 'scenarios/fixture-messy.json'],
  ['a note card’s', 'scenarios/fixture-note.json'],
] as const) {
  test(`${name} prompts for Defend and Ask why hold at most 6,000 characters`, () => {
    const [found, ...others] = problemsAfter(path, { 'key.why': 'x'.repeat(6000) });
    assert.deepEqual(others, []);
    assert.equal(found?.file, path);
    assert.match(found.reason, /^its longest prompt for the chat has \d+ characters; at most 6000/);
  });
}
test('a Defend’s prompt is measured by itself: it repeats the words that decide', () => {
  const text = 'x'.repeat(3000);
  const path = 'scenarios/fixture-fork.json';
  const found = problemsAfter(path, { text, 'key.decidedBy': [text], 'key.accepted': [] });
  assert.deepEqual(
    found.map(({ file, at }) => [file, at]),
    [[path, undefined]],
  );
});
test('no prompt names a job title as the learner’s', () => {
  for (const kind of SessionKind.options) {
    const { value } = readFixture(itemWith(BOSS));
    assert.equal(audienceNamed(sessionPrompt({ ...value, kind }, []), 'persona'), undefined);
  }
});
