// How the runs' answers are read, and what the writer is told about them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAnswers } from './batch.ts';
import { allSaid, batchOf, itemAt, oneItem, said } from './fixture.ts';
import { quotedByAll } from './phrases.ts';
import { judge, judgeBatch, reportText, verdictOf } from './report.ts';
import { fingerprint } from './sheets.ts';

const answer = (changes: object = {}) =>
  JSON.stringify([{ item: 1, answer: 1, reason: 2, second: 3, weighing: 2, ...changes }]);
const problemsOf = (changes: object, sheet = oneItem()) =>
  readAnswers(sheet, answer(changes)).problems.join('\n');

test('the numbers on a sheet are read back as the choices they stood for', () => {
  const { said: read, problems } = readAnswers(oneItem(), answer({ between: [1, 2] }));
  assert.deepEqual(problems, []);
  assert.deepEqual(read, [said(2, { id: 'shop', picks: ['C'], weighing: 2, between: ['C', 'A'] })]);
});

test('an answer that can’t be read is named, and never counted', () => {
  assert.match(problemsOf({ answer: 4 }), /item 1: there is no choice 4/);
  assert.match(problemsOf({ reason: 3 }), /item 1: there is no reason 3/);
  assert.match(problemsOf({ reason: null }), /item 1: the reason is missing/);
  assert.match(problemsOf({ answer: [1, 2] }), /item 1: one answer is asked for/);
  assert.match(problemsOf({ answer: 1 }, oneItem({ picks: 2 })), /two choices are asked for/);
  assert.match(problemsOf({ answer: [1, 1] }, oneItem({ picks: 2 })), /two choices are asked for/);
  assert.match(problemsOf({ weighing: 7 }), /answer 1: weighing/);
  assert.match(problemsOf({ item: 2 }), /item 2 is not on the sheet/);
  for (const text of ['not JSON', '{}', '[]', answer({ answer: 4 })]) {
    assert.deepEqual(readAnswers(oneItem(), text).said, []);
    assert.notDeepEqual(readAnswers(oneItem(), text).problems, []);
  }
});

test('an estimate is read as the number itself', () => {
  const sheet = oneItem({ choices: [], reasons: [], picks: 0 });
  const [one] = readAnswers(sheet, answer({ answer: 1200, second: null })).said;
  assert.equal(one?.number, 1200);
  assert.deepEqual(one.picks, []);
});

test('an answer is the key’s, one with credit, or another', () => {
  const fork = itemAt('scenarios/fixture-fork.json');
  const verdicts = (item: typeof fork, picks: string[][]) =>
    picks.map((pick) => verdictOf(item, said(1, { picks: pick })));
  assert.deepEqual(verdicts(fork, [['A'], ['B'], ['C']]), ['key', 'near', 'other']);
  assert.deepEqual(
    verdicts(itemAt('scenarios/fixture-shift.json'), [['more'], ['much-more'], ['same'], ['less']]),
    ['key', 'near', 'other', 'other'],
  );
  assert.deepEqual(
    verdicts(itemAt('scenarios/fixture-ask.json'), [
      ['worth-2', 'worth-3'],
      ['worth-3', 'worth-1'],
    ]),
    ['key', 'other'],
  );
  const estimate = itemAt('episodes/fixture-closing.json');
  const number = (value: number) => verdictOf(estimate, said(1, { picks: [], number: value }));
  assert.deepEqual([number(1), number(10), number(11)], ['key', 'key', 'other']);
});

test('all runs as the key leave nothing to do', () => {
  assert.deepEqual(judge(itemAt('scenarios/fixture-fork.json'), allSaid({}), false).todo, []);
});

test('the writer hears of another answer, another reason, a missing run and a changed card', () => {
  const fork = itemAt('scenarios/fixture-fork.json');
  const todo = (answers: ReturnType<typeof allSaid>, isChanged = false) =>
    judge(fork, answers, isChanged).todo.join('\n');
  assert.match(todo([said(1), said(2, { picks: ['C'] }), said(3)]), /not as the key in run 2/);
  assert.match(todo([said(1), said(2), said(3, { reason: 'second' })]), /another reason in run 3/);
  assert.match(todo([said(1), said(3)]), /no answer from run 2/);
  assert.match(todo(allSaid({}), true), /has changed since this sheet/);
});

test('a phrase counts as a give-away once all three runs quote it, at whatever length', () => {
  const text = 'The shop already runs one of those, and two people look after it. It’s old.';
  const all = (...quotes: string[]) =>
    quotedByAll(
      text,
      quotes.map((quote) => [quote]),
    );
  assert.deepEqual(
    all('shop already runs one', 'ALREADY RUNS one of those,', 'The shop already runs'),
    ['already runs'],
  );
  assert.deepEqual(all("It's old", 'it’s old.', 'It’s old'), ['It’s old']);
  assert.deepEqual(all('already runs', 'already runs', 'two people'), []);
  assert.deepEqual(all('already runs', 'already runs', 'not in the text'), []);
  assert.deepEqual(quotedByAll(text, [['already runs'], ['already runs'], []]), []);
  assert.deepEqual(all('one of', 'one of', 'one of'), []);
});

test('the report says to reword what all three quote', () => {
  const quoting = allSaid({ giveAway: ['two people'] });
  const fork = itemAt('scenarios/fixture-fork.json');
  assert.match(judge(fork, quoting, false).todo.join(), /all runs quote “two people”/);
  assert.deepEqual(judge(fork, [...quoting.slice(1), said(1)], false).todo, []);
});

test('the report shows each item with its second-best answer, its weight and its runs', () => {
  const fork = itemAt('scenarios/fixture-fork.json');
  const batch = batchOf({ 'fixture-fork': fingerprint(fork), 'thrown-out': 'x' });
  const answers = [
    said(1, { weighing: 3, why: 'It is cheap', between: ['A', 'B'] }),
    said(2, { weighing: 2, giveAway: ['one server'] }),
    said(3, { picks: ['C'], second: 'A' }),
  ];
  const text = reportText(judgeBatch(batch, [fork], answers));
  assert.match(text, /^TO LOOK AT \(1\)$/m);
  assert.match(text, /run 1: A, because first; second B; \(It is cheap\); weighing 3, A or B$/m);
  assert.match(text, /run 2: .*quotes “one server”$/m);
  assert.match(text, /"runs": \["A","A","C"\]$/m);
  assert.match(text, /decision 13: 0 clear at once, 1 needed a look, 0 made the runs hesitate/);
  assert.match(text, /thrown-out is no longer in the content/);
  assert.match(text, /0 of 1 items are as the key/);
});

test('a card that was reworded after its sheet is told apart from the one that was asked', () => {
  const [before, after] = [
    itemAt('scenarios/fixture-fork.json'),
    itemAt('scenarios/fixture-fork.json', { 'reasons[0].text': 'Another first' }),
  ];
  const batch = batchOf({ 'fixture-fork': fingerprint(before) });
  assert.match(reportText(judgeBatch(batch, [after], allSaid({}))), /has changed/);
});
