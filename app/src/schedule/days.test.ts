// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { addDays, localDay } from './days.ts';
import { recordAnswer, emptyHistory } from './history.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

const inZone = <T>(zone: string, run: () => T): T => {
  vi.stubEnv('TZ', zone);
  return run();
};

it('a day ends at the midnight where the learner is, not at UTC midnight', () => {
  const instant = new Date('2026-12-22T21:30:00Z');
  expect(inZone('America/New_York', () => localDay(instant))).toBe('2026-12-22');
  expect(inZone('Europe/Tallinn', () => localDay(instant))).toBe('2026-12-22');
  expect(inZone('Asia/Tokyo', () => localDay(instant))).toBe('2026-12-23');
  expect(inZone('Pacific/Kiritimati', () => localDay(instant))).toBe('2026-12-23');
  const newYear = new Date('2026-12-31T21:30:00Z');
  expect(inZone('Asia/Tokyo', () => localDay(newYear))).toBe('2027-01-01');
});

it('an answer is saved with the day where the learner was', () => {
  const answer = {
    topic: 13,
    scenario: 'one',
    card: 'fork',
    part: 'review',
    result: 'right',
    confidence: 'high',
  } as const;
  const { answers } = inZone('Asia/Tokyo', () =>
    recordAnswer(emptyHistory(), answer, new Date('2026-12-22T21:30:00Z')),
  );
  expect(answers).toEqual([{ ...answer, at: '2026-12-22T21:30:00.000Z', day: '2026-12-23' }]);
});

it('a clock change neither loses nor doubles a day', () => {
  // The clocks change on 8 March and 1 November 2026 in New York, 29 March and 25 October in
  // Tallinn, and at midnight itself on 6 September in Santiago.
  for (const [zone, day, next] of [
    ['America/New_York', '2026-03-07', '2026-03-08'],
    ['America/New_York', '2026-03-08', '2026-03-09'],
    ['America/New_York', '2026-11-01', '2026-11-02'],
    ['Europe/Tallinn', '2026-03-29', '2026-03-30'],
    ['Europe/Tallinn', '2026-10-25', '2026-10-26'],
    ['America/Santiago', '2026-09-05', '2026-09-06'],
  ] as const) {
    expect(
      inZone(zone, () => addDays(day, 1)),
      zone,
    ).toBe(next);
  }
  // 23 and 25 hours long: both ends of the day are still that day.
  for (const day of ['2026-03-08', '2026-11-01']) {
    const ends = inZone('America/New_York', () =>
      ['T00:00', 'T23:59'].map((time) => localDay(new Date(day + time))),
    );
    expect(ends).toEqual([day, day]);
  }
});

it('adding days follows the calendar over months, years and leap days', () => {
  expect(addDays('2026-12-22', 16)).toBe('2027-01-07');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  expect(addDays('2026-10-01', 150)).toBe('2027-02-28');
});
