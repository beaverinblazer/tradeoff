// Both tests side by side, on the progress screen and at the end of the final test.
import type { ComponentChildren } from 'preact';
import type { TestResults } from '../schedule/figures.ts';
import { shareOf } from '../look/Meter.tsx';
import { ShareRow } from './ShareRow.tsx';
import { testsFigure } from './tests.ts';
import './growth.css';

interface TestsPartProps {
  results: TestResults;
  /** The questions with their answers, or when they come. */
  children?: ComponentChildren;
}

export function TestsPart({ results, children }: TestsPartProps) {
  const { title: heading, sides, meaning, about } = testsFigure(results);
  return (
    <section>
      <h2>{heading}</h2>
      {meaning.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      <div class="figures">
        {sides.map(({ title, bars }) => (
          <div key={title} class="figure panel">
            <h3>{title}</h3>
            <dl>
              {bars.map(({ label, points, of }) => (
                <ShareRow key={label} label={label} share={shareOf(points, of)}>
                  <strong>{points}</strong> of {of} right
                </ShareRow>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p class="aside">{about}</p>
      {children}
    </section>
  );
}
