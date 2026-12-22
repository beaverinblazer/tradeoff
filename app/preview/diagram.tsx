// The made-up diagrams, to look at in the dev server; not part of the build.
import { type Diagram as DiagramItem, partsAt, stepsOf } from '@tradeoff/content/schema';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Diagram } from '../src/diagram/Diagram.tsx';
import { company, line, longWords, outbox, replicas, shop } from '../src/diagram/fixture.ts';
import type { Marks } from '../src/diagram/words.ts';
import '../src/tokens.css';
import '../src/app.css';

/** One diagram with its steps; any part can be chosen, and "Grade" calls the first box right. */
function Example({ diagram }: { diagram: DiagramItem }) {
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<string>();
  const [graded, setGraded] = useState(false);
  const parts = partsAt(diagram, step);
  const [answer = ''] = parts;
  const marks: Marks = {
    ...(picked === undefined ? {} : { [picked]: graded ? 'wrong' : 'selected' }),
    ...(graded ? { [answer]: 'right' } : {}),
  };
  const go = (next: number) => {
    setStep(next);
    setPicked(undefined);
    setGraded(false);
  };
  return (
    <section>
      <Diagram
        diagram={diagram}
        step={step}
        marks={marks}
        {...(graded ? {} : { choices: parts, onChoose: setPicked })}
      />
      <p>
        Step{' '}
        {Array.from({ length: stepsOf(diagram) }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            disabled={n === step}
            onClick={() => {
              go(n);
            }}
          >
            {n}
          </button>
        ))}{' '}
        <button
          type="button"
          onClick={() => {
            setGraded(true);
          }}
        >
          Grade
        </button>
      </p>
    </section>
  );
}

const root = document.getElementById('app');
if (!root) throw new Error('the preview page has no #app');
render(
  <main class="screen">
    {[shop, company, replicas, outbox, line, longWords].map((diagram) => (
      <Example key={diagram.id} diagram={diagram} />
    ))}
  </main>,
  root,
);
