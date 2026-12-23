// A part of the app that few open, loaded once somebody does: the first visit goes without it.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

interface LaterProps<P> {
  load: () => Promise<ComponentType<P>>;
  /** What could not be loaded, as the start of a sentence. */
  name: string;
  /** What the part itself takes. */
  given: P;
}

export function Later<P extends object>({ load, name, given }: LaterProps<P>) {
  const [part, setPart] = useState<{ Part: ComponentType<P> } | 'failed'>();
  useEffect(() => {
    if (part !== undefined) return;
    load().then(
      (Part) => {
        setPart({ Part });
      },
      () => {
        setPart('failed');
      },
    );
  }, [part, load]);
  if (part === undefined) return <p role="status">Loading…</p>;
  if (part !== 'failed') return <part.Part {...given} />;
  return (
    <>
      <p role="status">{name} could not be loaded. Are you offline?</p>
      <p>
        <button
          type="button"
          class="button"
          onClick={() => {
            setPart(undefined);
          }}
        >
          Try again
        </button>
      </p>
    </>
  );
}
