// What a screen that needs the course shows until the course is there, and if it never comes.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { RunBar } from '../look/Head.tsx';
import { ReloadButton } from '../offline/ReloadButton.tsx';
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

/** A phone on a slow network may need a minute for the course, the first time. */
export const SLOW_AFTER = 2_000;

function OnItsWay() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, SLOW_AFTER);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <>
      <p class="empty">Loading the course…</p>
      {isSlow && (
        <p class="empty">
          On a slow connection this can take a minute. It is downloaded once, and again only when it
          has changed.
        </p>
      )}
    </>
  );
}

interface CourseGateProps {
  content: Promise<Content | undefined>;
  /** The screen's name, its heading until the screen itself is there. */
  title: string;
  /** The screen has no tabs, so it needs a way out here too. */
  isRunning?: boolean;
  children: (content: Content) => ComponentChildren;
}

export function CourseGate({ content, title, isRunning = false, children }: CourseGateProps) {
  const state = useContent(content);
  if (state.is === 'here') return <>{children(state.content)}</>;
  return (
    <>
      {isRunning && <RunBar />}
      <h1>{title}</h1>
      <div role="status">
        {state.is === 'loading' && <OnItsWay />}
        {state.is === 'empty' && (
          <p>There is nothing to learn here yet: the course is still being written.</p>
        )}
        {state.is === 'failed' && (
          <p>
            The course did not load. Your progress is safe. Check your connection, then try again.
          </p>
        )}
      </div>
      {state.is === 'failed' && <ReloadButton text="Try again" isMain />}
    </>
  );
}
