// @vitest-environment node
import { expect, it } from 'vitest';
import { readLog } from '../progress/log.ts';
import { placesOf } from './boxes.ts';
import { addDays } from './days.ts';
import { Learner, deckWith, decision, episode, forks, later, manyDecisions } from './fixture.ts';
import { emptyHistory } from './history.ts';

const START = '2026-12-22';

const placeOf = (learner: Learner, topic: number | string = 1) => {
  const place = placesOf(learner.deck, learner.history).get(topic);
  return place && { box: place.box, due: place.due };
};

/** One decision, opened today. */
const learner = () => new Learner(manyDecisions(1), START).does('teach-1');

it('right answers bring a decision back after 1, 4, 16, 45 and then every 120 days', () => {
  const one = learner();
  let day = START;
  for (const days of [1, 4, 16, 45, 120, 120]) {
    one.on(day).meets(1, `day-${day}`);
    expect(placeOf(one)?.due).toBe(addDays(day, days));
    day = addDays(day, days);
  }
});

it('a wrong answer sends a topic back to the start, due the same day', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').meets(1, 'b', 'wrong');
  expect(placeOf(one)).toEqual({ box: 0, due: '2026-12-23' });
  one.meets(1, 'c');
  expect(placeOf(one)).toEqual({ box: 1, due: '2026-12-24' });
});

it('a wrong answer counts even before the topic is due', () => {
  const one = learner().meets(1, 'a').meets(1, 'b', 'wrong');
  expect(placeOf(one)).toEqual({ box: 0, due: START });
});

it('a right answer before the topic is due does not move it', () => {
  const one = learner().meets(1, 'a').meets(1, 'b').meets(1, 'c');
  expect(placeOf(one)).toEqual({ box: 1, due: '2026-12-23' });
});

it('a right answer counts up to a fifth of the interval early, and no earlier', () => {
  // Three days of 16, and none of 4.
  const atFourDays = () => learner().meets(1, 'a').on('2026-12-23').meets(1, 'b');
  expect(placeOf(atFourDays().on('2026-12-26').meets(1, 'c'))?.box).toBe(2);
  const atSixteenDays = () => atFourDays().on('2026-12-27').meets(1, 'c');
  expect(placeOf(atSixteenDays())).toEqual({ box: 3, due: '2027-01-12' });
  expect(placeOf(atSixteenDays().on('2027-01-08').meets(1, 'd'))?.box).toBe(3);
  expect(placeOf(atSixteenDays().on('2027-01-09').meets(1, 'd'))).toEqual({
    box: 4,
    due: '2027-02-23',
  });
});

it('a late right answer moves up one, counted from the day it was given', () => {
  const one = learner().meets(1, 'a').on('2027-02-01').meets(1, 'b');
  expect(placeOf(one)).toEqual({ box: 2, due: '2027-02-05' });
});

it('partial credit waits out the same interval again', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').meets(1, 'b');
  one.on('2026-12-27').meets(1, 'c', 'partial');
  expect(placeOf(one)).toEqual({ box: 2, due: '2026-12-31' });
});

it('partial credit on a first answer brings the topic back the next day', () => {
  expect(placeOf(learner().meets(1, 'a', 'partial'))).toEqual({ box: 1, due: '2026-12-23' });
});

it('partial credit before the topic is due does not move it', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').meets(1, 'b');
  one.on('2026-12-24').meets(1, 'c', 'partial');
  expect(placeOf(one)).toEqual({ box: 2, due: '2026-12-27' });
});

it('a decision opens when the last episode that teaches its ladder is done', () => {
  const deck = deckWith({
    decisions: [decision(1)],
    scenarios: forks(1, 3),
    episodes: [episode('first-steps', 1, 1), episode('last-steps', 2, 1)],
  });
  const one = new Learner(deck, START).does('first-steps');
  expect(placeOf(one)).toBeUndefined();
  one.on('2026-12-23').does('last-steps');
  expect(placeOf(one)).toEqual({ box: 0, due: '2026-12-23' });
});

it('a decision opens on the day the last of its episodes was done, in whatever order', () => {
  const deck = deckWith({
    decisions: [decision(1)],
    scenarios: forks(1, 3),
    episodes: [episode('first-steps', 1, 1), episode('last-steps', 2, 1)],
  });
  const one = new Learner(deck, START).does('last-steps').on('2026-12-23').does('first-steps');
  expect(placeOf(one)).toEqual({ box: 0, due: '2026-12-23' });
});

it('a note opens when the first episode that shows it is done', () => {
  const deck = deckWith({
    notes: [{ id: 'facts', decisions: [] }],
    scenarios: forks('facts', 3),
    episodes: [episode('shows', 1, 'facts'), episode('shows-again', 2, 'facts')],
  });
  const one = new Learner(deck, START).does('shows');
  expect(placeOf(one, 'facts')).toEqual({ box: 0, due: START });
});

it('a topic in practice stays open when the course gains an episode about it', () => {
  const before = learner().meets(1, 'a');
  const deck = deckWith({
    decisions: [decision(1)],
    scenarios: forks(1, 3),
    episodes: [episode('teach-1', 1, 1), episode('added', 2, 1)],
  });
  const after = new Learner(deck, START);
  after.history = before.history;
  expect(placeOf(after)).toEqual({ box: 1, due: '2026-12-23' });
  const { answers } = before.on('2026-12-23').meets(1, 'b').history;
  after.history = { ...before.history, answers: [...answers].reverse() };
  expect(placeOf(after)).toEqual({ box: 2, due: '2026-12-27' });
});

it('an episode done on two devices opens its topic on the earlier day, whichever log came first', () => {
  const { deck, history } = learner().on('2026-12-23').does('teach-1');
  const reversed = { ...history, episodes: [...history.episodes].reverse() };
  expect(placesOf(deck, reversed).get(1)?.due).toBe(START);
});

it('doing an episode again does not start its topic again', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').meets(1, 'b');
  one.on('2026-12-24').does('teach-1');
  expect(placeOf(one)).toEqual({ box: 2, due: '2026-12-27' });
});

it('a decision found weak in an AI session starts again, due the next day', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').meets(1, 'b').endsSession(1);
  expect(placeOf(one)).toEqual({ box: 0, due: '2026-12-24' });
});

it('a weak decision is not brought back by a right answer on the day of the session', () => {
  const one = learner().meets(1, 'a').on('2026-12-23').endsSession(1).meets(1, 'b');
  expect(placeOf(one)).toEqual({ box: 0, due: '2026-12-24' });
});

it('a code pasted again days later, on another device, does not send its weak decision back twice', () => {
  const one = learner().meets(1, 'a').pastesCode(1);
  one.on('2026-12-23').meets(1, 'b').on('2026-12-24');
  const before = placeOf(one);
  expect(placeOf(one.pastesCode(1))).toEqual(before);
});

it('a decision not taught yet is left alone when an AI session finds it weak', () => {
  const one = new Learner(manyDecisions(2), START).does('teach-1').endsSession(2);
  expect(placeOf(one, 2)).toBeUndefined();
  one.on('2026-12-30').does('teach-2');
  expect(placeOf(one, 2)).toEqual({ box: 0, due: '2026-12-30' });
});

it('two devices that answer the same topic on one day move it up once', () => {
  const phone = learner();
  const desk = new Learner(phone.deck, START);
  desk.history = phone.history;
  phone.on('2026-12-23').meets(1, 'a');
  desk.on('2026-12-23').meets(1, 'b');
  const joined = new Learner(phone.deck, '2026-12-23');
  joined.history = {
    ...emptyHistory(),
    episodes: phone.history.episodes,
    answers: [...desk.history.answers, ...phone.history.answers],
  };
  expect(placeOf(joined)).toEqual({ box: 1, due: '2026-12-24' });
});

it('the order in which two histories are joined changes nothing', () => {
  const deck = manyDecisions(3);
  const phone = new Learner(deck, START).does('teach-1').meets(1, 'a').endsSession(1);
  const desk = new Learner(deck, START).does('teach-1', 'teach-2').meets(1, 'b', 'wrong');
  desk.on('2026-12-23').meets(2, 'c');
  const join = (a: Learner, b: Learner) =>
    placesOf(deck, {
      answers: [...a.history.answers, ...b.history.answers],
      episodes: [...a.history.episodes, ...b.history.episodes],
      sessions: [...a.history.sessions, ...b.history.sessions],
    });
  expect(join(phone, desk)).toEqual(join(desk, phone));
});

it('a note with practice moves like a decision, in fewer steps: 1, 7, 35 and then every 150 days', () => {
  const deck = deckWith({
    notes: [{ id: 'facts', decisions: [] }],
    scenarios: forks('facts', 3),
    episodes: [episode('shows', 1, 'facts'), later],
  });
  const one = new Learner(deck, START).does('shows');
  let day = START;
  for (const days of [1, 7, 35, 150, 150]) {
    one.on(day).meets('facts', `day-${day}`, 'right', 'note');
    expect(placeOf(one, 'facts')?.due).toBe(addDays(day, days));
    day = addDays(day, days);
  }
  one.meets('facts', 'c', 'wrong', 'note');
  expect(placeOf(one, 'facts')).toEqual({ box: 0, due: one.day });
});

it('a log made with the steps before these gives each topic a next day that makes sense, and stays as it was', () => {
  const deck = deckWith({
    decisions: [decision(1)],
    notes: [{ id: 'facts', decisions: [] }],
    scenarios: [...forks(1, 9), ...forks('facts', 4)],
    episodes: [{ ...episode('teach-1', 1, 1), notes: ['facts'] }, later],
  });
  /** Right each time it came, on the days the old steps gave: 1, 3, 7, 16, 35, 75 and 150 later. */
  const days = [0, 1, 4, 11, 27, 62, 137, 287].map((n) => addDays(START, n));
  const due = (topic: number | string) => {
    const one = new Learner(deck, START).does('teach-1');
    return days.map((day) => {
      one.on(day).meets(topic, `on-${day}`, 'right', topic === 1 ? 'fork' : 'note');
      // As version 2 of the log saved it, and as it is read today.
      const { log, unreadable } = readLog(structuredClone({ ...one.history }));
      expect(unreadable).toBe(0);
      const next = placesOf(deck, log).get(topic)?.due ?? '';
      expect(log).toEqual(one.history);
      // Never today again, nor later than the longest step.
      expect(next > day).toBe(true);
      expect(next <= addDays(day, 150)).toBe(true);
      return next;
    });
  };
  const after = (...counts: number[]) => counts.map((n) => addDays(START, n));
  // An answer too early for the new steps leaves the day where it is, so the topic comes a little sooner.
  expect(due(1)).toEqual(after(1, 5, 5, 27, 72, 72, 257, 407));
  expect(due('facts')).toEqual(after(1, 8, 8, 46, 46, 212, 212, 437));
});
