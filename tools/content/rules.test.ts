// The rules between files, and against today's date. Each test breaks one thing in the fixture and
// expects that problem and no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentProblems } from './check.ts';
import { TODAY, filesWith, itemWith, problemsAfter, refused } from './fixture.ts';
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
  ['course.json', 'tests.weekZero[0]', 'gone', 'scenario "gone"'],
  ['course.json', 'tests.final[0]', 'gone', 'scenario "gone"'],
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
  ['episodes/fixture-story.json', 'unit', 9, 'unit "9"'],
  ['episodes/fixture-story.json', 'diagram.id', 'gone', 'diagram "gone"'],
  ['episodes/fixture-story.json', 'ladder.decision', 14, 'ladder of decision 14'],
  ['episodes/fixture-story.json', 'notes[0]', 'gone', 'note "gone"'],
  ['episodes/fixture-outage.json', 'exercise.postmortem', 'gone', 'source "gone"'],
  ['sessions/fixture-boss.json', 'unit', 9, 'unit "9"'],
  ['sessions/fixture-boss.json', 'decisions[0]', 70, 'decision "70"'],
] as const) {
  refused(
    `every reference resolves: ${path} ${place}`,
    path,
    { [place]: value },
    place,
    `there is no ${missing}`,
  );
}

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
  ['scenarios/fixture-fork.json', { 'key.accepted': ['E'] }, 'key'],
  ['scenarios/fixture-messy.json', { 'key.accepted': ['E'] }, 'key'],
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

refused(
  'an episode teaches steps its ladder has',
  'episodes/fixture-story.json',
  { 'ladder.steps': [3, 4] },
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
  'exercise',
  '"cache" is not on the episode\'s diagram at its step',
);
refused(
  'a flaw to tap needs a diagram',
  'episodes/fixture-flaw.json',
  { diagram: undefined },
  'exercise',
  '"server" is not on the episode\'s diagram at its step',
);

// Controls

test('the closing unit holds exactly five decisions', () => {
  const sixth = itemWith('decisions/94-fixture.json', { number: 95 });
  for (const [files, count] of [
    [filesWith({ 'decisions/94-fixture.json': undefined }), 4],
    [filesWith({ 'decisions/95-fixture.json': sixth }), 6],
  ] as const) {
    assert.deepEqual(contentProblems(files, TODAY), [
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
  refused(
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
      decisions: [90],
    }),
  });
  assert.deepEqual(contentProblems(files, TODAY), []);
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
  [
    'decisions/13-fixture.json',
    'lens.strongAnswer',
    'As a manager, you ask first.',
    'As a manager, you',
  ],
  ['notes/fixture-facts.json', 'text', 'What an EM needs from a log.', 'EM'],
  [
    'scenarios/fixture-shift.json',
    'newFact',
    'You are the tech lead now.',
    'You are the tech lead',
  ],
  ['ladders/13-fixture.json', 'steps[0].why', 'Managers should know this.', 'Managers should know'],
  ['episodes/fixture-story.json', 'story', 'You’re a new CTO.', 'You’re a new CTO'],
  ['diagrams/fixture-shop.json', 'title', 'A lesson for architects', 'lesson for architects'],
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
] as const) {
  refused(
    `no text names a job title as its audience: ${path} ${place}`,
    path,
    { [place]: text },
    place,
    `names a job title as its audience: "${named}"`,
  );
}

test('text that names a job title as its audience is found in each of its forms', () => {
  for (const text of [
    'What would you, as a manager, ask first?',
    'What do you ask as a staff engineer?',
    'For tech leads: start here.',
    'Useful for senior engineers.',
    'This course is meant for hands-on leads.',
    'You work as a platform engineer at a bank.',
    'Developers need to understand this.',
  ]) {
    assert.notEqual(audienceNamed(text), undefined, text);
  }
});

test('people inside a scenario may have a job title', () => {
  for (const text of [
    'An internal HR tool lets managers approve time-off requests.',
    'As a manager approves a request, the payroll system registers it.',
    'You join as the person who leads its design reviews.',
    'You are asked by the platform team’s lead engineer to review it.',
    'The dashboard is for warehouse managers, who open it twice a day.',
    'The team has six backend engineers and the CTO is wary of new parts.',
    'You are leading the review: an engineer presents the design.',
    'You sketch it on paper; the AI reviews it as a principal engineer would.',
  ]) {
    assert.equal(audienceNamed(text), undefined, text);
  }
});
