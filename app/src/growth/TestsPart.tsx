// Both tests side by side, on the progress screen and at the end of the final test.
import type { TestResults } from '../schedule/figures.ts';
import { Row, shareOf } from './Row.tsx';
import { testsFigure } from './tests.ts';
import './growth.css';

export function TestsPart({ results }: { results: TestResults }) {
  const { sides, meaning, about } = testsFigure(results);
  return (
    <section>
      <h2>The first test and the final test</h2>
      {meaning.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      {sides.map(({ title, bars }) => (
        <div key={title} class="figure">
          <h3>{title}</h3>
          <dl>
            {bars.map(({ label, points, of }) => (
              <Row key={label} label={label} share={shareOf(points, of)}>
                <strong>{points}</strong> of {of} right
              </Row>
            ))}
          </dl>
        </div>
      ))}
      <p class="aside">{about}</p>
    </section>
  );
}
