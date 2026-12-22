// What a screen that needs the course shows until the course is there, and if it never comes.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Content } from './content.ts';

type Loading =
  { is: 'loading' } | { is: 'failed' } | { is: 'empty' } | { is: 'here'; content: Content };

function useContent(coming: Promise<Content | undefined>): Loading {
  const [state, setState] = useState<Loading>({ is: 'loading' });
  useEffect(() => {
    let isWanted = true;
    const show = (next: Loading) => {
      if (isWanted) setState(next);
    };
    coming.then(
      (content) => {
        show(content ? { is: 'here', content } : { is: 'empty' });
      },
      (error: unknown) => {
        // Whoever writes the content reads there which file it is.
        reportError(error);
        show({ is: 'failed' });
      },
    );
    return () => {
      isWanted = false;
    };
  }, [coming]);
  return state;
}

interface CourseGateProps {
  content: Promise<Content | undefined>;
  /** The screen's name, its heading until the screen itself is there. */
  title: string;
  children: (content: Content) => ComponentChildren;
}

export function CourseGate({ content, title, children }: CourseGateProps) {
  const state = useContent(content);
  if (state.is === 'here') return <>{children(state.content)}</>;
  return (
    <>
      <h1>{title}</h1>
      <div role="status">
        {state.is === 'loading' && <p class="empty">One moment…</p>}
        {state.is === 'empty' && (
          <p>There is nothing to learn here yet: the course is still being written.</p>
        )}
        {state.is === 'failed' && (
          <p>
            The course did not load. Your progress is safe. Check your connection, then try again.
          </p>
        )}
      </div>
      {state.is === 'failed' && (
        <button
          type="button"
          class="button main"
          onClick={() => {
            location.reload();
          }}
        >
          Try again
        </button>
      )}
    </>
  );
}
