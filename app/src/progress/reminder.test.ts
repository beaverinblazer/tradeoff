import { afterEach, describe, expect, it } from 'vitest';
import { addDays } from '../schedule/days.ts';
import { emptyHistory } from '../schedule/history.ts';
import { answers } from './fixture.ts';
import {
  ASK_AGAIN_AFTER,
  QUIET_FOR,
  REMIND_AFTER,
  REMIND_AFTER_IF_KEPT,
  isExportDue,
  mayAskToKeep,
  readMemo,
  writeMemo,
} from './reminder.ts';

afterEach(() => {
  localStorage.clear();
});

const log = answers(0, 5);
const FIRST = '2026-12-01';

describe('the export reminder', () => {
  it('comes 14 days after the first entry when nothing was exported yet', () => {
    expect(isExportDue(log, {}, false, addDays(FIRST, REMIND_AFTER - 1))).toBe(false);
    expect(isExportDue(log, {}, false, addDays(FIRST, REMIND_AFTER))).toBe(true);
  });

  it('comes 14 days after the last export', () => {
    const on = '2027-02-01';
    const memo = { exported: { on, entries: 4 } };
    expect(isExportDue(log, memo, false, addDays(on, REMIND_AFTER - 1))).toBe(false);
    expect(isExportDue(log, memo, false, addDays(on, REMIND_AFTER))).toBe(true);
  });

  it('waits 30 days when the browser has agreed to keep the data', () => {
    expect(isExportDue(log, {}, true, addDays(FIRST, REMIND_AFTER_IF_KEPT - 1))).toBe(false);
    expect(isExportDue(log, {}, true, addDays(FIRST, REMIND_AFTER_IF_KEPT))).toBe(true);
  });

  it('never comes when nothing is new since the last export, or nothing was done at all', () => {
    const memo = { exported: { on: FIRST, entries: 5 } };
    expect(isExportDue(log, memo, false, '2028-01-01')).toBe(false);
    expect(isExportDue(emptyHistory(), {}, false, '2028-01-01')).toBe(false);
  });

  it('is quiet for 7 days after “Not now”', () => {
    const on = '2027-02-01';
    expect(isExportDue(log, { putOffOn: on }, false, addDays(on, QUIET_FOR - 1))).toBe(false);
    expect(isExportDue(log, { putOffOn: on }, false, addDays(on, QUIET_FOR))).toBe(true);
  });

  it('is not silenced by a date from a clock that was wrong', () => {
    const memo = { exported: { on: '2099-01-01', entries: 1 }, putOffOn: '2099-01-01' };
    expect(isExportDue(log, memo, false, '2027-02-01')).toBe(true);
  });
});

it('the browser is asked to keep the data at most once a week', () => {
  expect(mayAskToKeep({}, FIRST)).toBe(true);
  expect(mayAskToKeep({ askedOn: FIRST }, addDays(FIRST, ASK_AGAIN_AFTER - 1))).toBe(false);
  expect(mayAskToKeep({ askedOn: FIRST }, addDays(FIRST, ASK_AGAIN_AFTER))).toBe(true);
});

it('what the reminders remember comes back, and is empty when it can’t be read', () => {
  const memo = { exported: { on: FIRST, entries: 5 }, askedOn: FIRST };
  writeMemo(memo);
  expect(readMemo()).toEqual(memo);
  for (const bad of ['{', '{"askedOn":7}', 'null']) {
    localStorage.setItem('tradeoff-reminders', bad);
    expect(readMemo()).toEqual({});
  }
});
