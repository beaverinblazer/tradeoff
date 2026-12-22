// The scores of a session or a Defend, line by line.
import { COACHING } from './words.ts';
import type { GuideLine } from './ResultForm.tsx';

interface ScoresProps {
  scores: readonly number[];
  guide: readonly GuideLine[];
  /** The scores were given by this very guide, so its words for them hold. */
  isSameGuide: boolean;
  isOwnReport: boolean;
}

export function Scores({ scores, guide, isSameGuide, isOwnReport }: ScoresProps) {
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
            </div>
          );
        })}
      </dl>
      <p class="aside">
        {isOwnReport && 'You tapped these in yourself. '}
        {COACHING}
      </p>
    </>
  );
}
