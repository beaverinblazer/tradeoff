// The made-up cards, to answer in the dev server; not part of the build.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Card, type CardProps } from '../src/cards/Card.tsx';
import { cards, library } from '../src/cards/fixture.ts';
import { ReportTo } from '../src/report/ReportProblem.tsx';
import '../src/tokens.css';
import '../src/app.css';

/** One card after another. The address names the first (#fixture-ask), and what is reported shows. */
function Preview() {
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      cards.findIndex(({ id }) => `#${id}` === location.hash),
    ),
  );
  const [reported, setReported] = useState<Parameters<CardProps['onAnswer']>[0]>();
  const scenario = cards[at % cards.length];
  if (!scenario) return null;
  return (
    <main class="screen">
      <h1>Preview: cards</h1>
      <Card
        scenario={scenario}
        library={library}
        onAnswer={setReported}
        onNext={() => {
          setAt((now) => now + 1);
          setReported(undefined);
        }}
      />
      <p class="empty">
        {scenario.id}: {reported ? JSON.stringify(reported) : 'nothing reported yet'}
      </p>
    </main>
  );
}

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
render(
  <ReportTo.Provider value="reports@example.com">
    <Preview />
  </ReportTo.Provider>,
  root,
);
