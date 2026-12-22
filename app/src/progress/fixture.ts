// FIXTURE: made-up logs, and a file of one.
import type { Answer, History } from '../schedule/history.ts';
import { emptyHistory, recordAnswer, recordEpisode, recordSession } from '../schedule/history.ts';
import { fileText } from './file.ts';
import { VERSION } from './log.ts';

const START = Date.parse('2026-12-01T09:00:00.000Z');

/** The minute the n-th thing happened. */
export const minute = (n: number) => new Date(START + n * 60_000);

export const answer = (n: number, more: Partial<Answer> = {}): History =>
  recordAnswer(
    emptyHistory(),
    {
      topic: (n % 80) + 1,
      scenario: `fixture-${n}`,
      card: 'fork',
      part: 'review',
      result: 'right',
      confidence: 'medium',
      ...more,
    },
    minute(n),
  );

/** Answers numbered from `from` up to, not including, `to`. */
export const answers = (from: number, to: number): History => ({
  ...emptyHistory(),
  answers: Array.from({ length: to - from }, (_, i) => answer(from + i).answers).flat(),
});

/** Something in every list. */
export const everyKind = (): History =>
  recordSession(recordEpisode(answers(0, 3), 'fixture-episode', minute(3)), 4, [12, 19], minute(4));

export const fileOf = (log: History, version = VERSION) =>
  new File([fileText(version, { ...log })], 'fixture.json', { type: 'application/json' });
