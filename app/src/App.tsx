import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Backup } from './progress/Backup';
import { Notices } from './progress/Notices';
import { type ProgressStore, guardUnsaved } from './progress/store';
import type { Route } from './routes';
import { routeFromHash } from './routes';

function Today() {
  return (
    <>
      <h1>Today</h1>
      <p class="empty">Your decisions for today will appear here.</p>
    </>
  );
}

const screens: Record<Route, (props: { store: ProgressStore }) => JSX.Element> = {
  today: Today,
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
    return () => {
      removeEventListener('hashchange', follow);
    };
  }, [onChange]);
  return route;
}

/** The shell: the name, the messages about progress, and the screen the hash names. */
export function App({ store }: { store: ProgressStore }) {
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
        <Screen store={store} />
      </main>
    </div>
  );
}
