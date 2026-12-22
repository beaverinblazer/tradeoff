import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CourseGate } from './content/CourseGate';
import type { Content } from './content/content';
import { DayRun } from './day/DayRun';
import { Today } from './day/Today';
import { Backup } from './progress/Backup';
import { Notices } from './progress/Notices';
import { type ProgressStore, guardUnsaved } from './progress/store';
import type { Route } from './routes';
import { routeFromHash } from './routes';

interface ScreenProps {
  store: ProgressStore;
  /** The course, once it has loaded; a screen that needs it goes inside a CourseGate. */
  content: Promise<Content | undefined>;
}

const screens: Record<Route, (props: ScreenProps) => JSX.Element> = {
  today: ({ store, content }) => (
    <CourseGate content={content} title="Today">
      {(course) => <Today content={course} store={store} />}
    </CourseGate>
  ),
  day: ({ store, content }) => (
    <CourseGate content={content} title="Today">
      {(course) => <DayRun content={course} store={store} />}
    </CourseGate>
  ),
  backup: Backup,
};

/** The screen the hash names, followed as it changes. */
function useRoute(onChange: () => void): Route {
  const [route, setRoute] = useState(() => routeFromHash(location.hash));
  useEffect(() => {
    const follow = () => {
      setRoute(routeFromHash(location.hash));
      onChange();
    };
    addEventListener('hashchange', follow);
    // A screen may have led on before anybody listened.
    setRoute(routeFromHash(location.hash));
    return () => {
      removeEventListener('hashchange', follow);
    };
  }, [onChange]);
  return route;
}

/** The shell: the name, the messages about progress, and the screen the hash names. */
export function App({ store, content }: ScreenProps) {
  useEffect(() => guardUnsaved(store), [store]);
  const main = useRef<HTMLElement>(null);
  // The keyboard and a screen reader start at the new screen, and it shows from its top.
  const [startAtTop] = useState(() => () => {
    main.current?.focus();
    scrollTo(0, 0);
  });
  const route = useRoute(startAtTop);
  const Screen = screens[route];
  return (
    <div class="shell">
      <header class="masthead">
        <nav>
          <a class="name" href="#/today">
            Tradeoff
          </a>
          <a href="#/backup" {...(route === 'backup' ? { 'aria-current': 'page' } : {})}>
            Back up
          </a>
        </nav>
      </header>
      <main class="screen" ref={main} tabIndex={-1}>
        <Notices store={store} onBackup={route === 'backup'} />
        <Screen store={store} content={content} />
      </main>
    </div>
  );
}
