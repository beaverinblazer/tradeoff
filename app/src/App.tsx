import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { CourseContent } from './course';
import { Decisions } from './decisions/Decisions';
import { Growth } from './growth/Growth';
import { Backup } from './progress/Backup';
import { Notices } from './progress/Notices';
import { type ProgressStore, guardUnsaved } from './progress/store';
import type { Route } from './routes';
import { detailFromHash, routeFromHash } from './routes';

function Today() {
  return (
    <>
      <h1>Today</h1>
      <p class="empty">Your decisions for today will appear here.</p>
    </>
  );
}

interface ScreenProps {
  store: ProgressStore;
  content: CourseContent;
  /** Which one of the screen's things the address names. */
  detail: string | undefined;
}

const screens: Record<Route, (props: ScreenProps) => JSX.Element> = {
  today: Today,
  decisions: Decisions,
  progress: Growth,
  backup: Backup,
};

/** The links beside the name. */
const LINKS: readonly { route: Route; text: string }[] = [
  { route: 'decisions', text: 'Decisions' },
  { route: 'progress', text: 'Progress' },
  { route: 'backup', text: 'Back up' },
];

/** The address's hash, followed as it changes. */
function useHash(onChange: () => void): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const follow = () => {
      setHash(location.hash);
      onChange();
    };
    addEventListener('hashchange', follow);
    return () => {
      removeEventListener('hashchange', follow);
    };
  }, [onChange]);
  return hash;
}

/** The shell: the name, the messages about progress, and the screen the hash names. */
export function App({ store, content }: Omit<ScreenProps, 'detail'>) {
  useEffect(() => guardUnsaved(store), [store]);
  const main = useRef<HTMLElement>(null);
  // The keyboard and a screen reader start at the new screen, and it shows from its top.
  const [startAtTop] = useState(() => () => {
    main.current?.focus();
    scrollTo(0, 0);
  });
  const hash = useHash(startAtTop);
  const route = routeFromHash(hash);
  const Screen = screens[route];
  return (
    <div class="shell">
      <header class="masthead">
        <nav>
          <a class="name" href="#/today">
            Tradeoff
          </a>
          {LINKS.map((link) => (
            <a
              key={link.route}
              href={`#/${link.route}`}
              {...(route === link.route ? { 'aria-current': 'page' } : {})}
            >
              {link.text}
            </a>
          ))}
        </nav>
      </header>
      <main class="screen" ref={main} tabIndex={-1}>
        <Notices store={store} onBackup={route === 'backup'} />
        <Screen store={store} content={content} detail={detailFromHash(hash)} />
      </main>
    </div>
  );
}
