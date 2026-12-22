// The scores of a session or a Defend, line by line.
import { dayInWords } from '../progress/words.ts';
import type { LocalDay } from '../schedule/days.ts';
import type { SessionDone } from '../schedule/history.ts';
import { COACHING } from './words.ts';
import type { GuideLine } from './ResultForm.tsx';

interface ScoresProps {
  scores: readonly number[];
  guide: readonly GuideLine[];
  /** The scores were given by this very guide, so its words for them hold. */
  isSameGuide: boolean;
  isOwnReport: boolean;
  earlier?: Earlier | undefined;
}

/** The scores of the time before. */
export interface Earlier {
  day: LocalDay;
  scores: readonly number[];
  /** Given by the same guide as the new ones, so line stands beside line. */
  isSameGuide: boolean;
}

/** Of a session done more than once, in order: the scores before the last ones. */
export function earlierOf(done: readonly SessionDone[]): Earlier | undefined {
  const [before, last] = done.filter((one) => 'scores' in one).slice(-2);
  return (
    before &&
    last && { day: before.day, scores: before.scores, isSameGuide: before.prompt === last.prompt }
  );
}

const sumOf = (scores: readonly number[]) => scores.reduce((sum, score) => sum + score, 0);

export function Scores({ scores, guide, isSameGuide, isOwnReport, earlier }: ScoresProps) {
  return (
    <>
      <dl class="given-scores">
        {scores.map((score, i) => {
          const line = isSameGuide ? guide[i] : undefined;
          return (
            <div key={i}>
              <dt>{line?.dimension ?? `Line ${i + 1} of the guide then`}</dt>
              <dd>
                <strong>{score} of 4</strong>
                {line && <span>{line.scores[score]}</span>}
              </dd>
              {earlier?.isSameGuide && (
                <dd class="earlier">
                  {earlier.scores[i]} of 4 on {dayInWords(earlier.day)}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
      {earlier && (
        <p>
          {sumOf(scores)} of {scores.length * 4} points. On {dayInWords(earlier.day)} it was{' '}
          {sumOf(earlier.scores)} of {earlier.scores.length * 4}
          {!earlier.isSameGuide &&
            ', in another version of this session, so the lines can’t be compared one by one'}
          .
        </p>
      )}
      <p class="aside">
        {isOwnReport && 'You tapped these in yourself. '}
        {COACHING}
      </p>
    </>
  );
}
