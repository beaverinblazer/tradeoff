import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CourseGate } from './content/CourseGate';
import type { Content } from './content/content';
import { DayRun } from './day/DayRun';
import { Today } from './day/Today';
import { Decisions } from './decisions/Decisions';
import { Growth } from './growth/Growth';
import { TestScreen } from './measuring/TestScreen';
import { Backup } from './progress/Backup';
import { Notices } from './progress/Notices';
import { Privacy } from './progress/Privacy';
import { type ProgressStore, guardUnsaved } from './progress/store';
import type { Route } from './routes';
import { detailFromHash, routeFromHash, titleFromHash, titled } from './routes';
import { DefendScreen } from './sessions/DefendScreen';
import { SessionScreen } from './sessions/SessionScreen';
import { Sessions } from './sessions/Sessions';
import { Missing } from './title';

interface ScreenProps {
  store: ProgressStore;
  /** The course, once it has loaded; a screen that needs it goes inside a CourseGate. */
  content: Promise<Content | undefined>;
  /** Which one of the screen's things the address names. */
  detail: string | undefined;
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
  session: ({ store, content, detail }) => (
    <CourseGate content={content} title="AI session">
      {(course) => <SessionScreen number={Number(detail)} course={course} store={store} />}
    </CourseGate>
  ),
  sessions: ({ store, content }) => (
    <CourseGate content={content} title="AI sessions">
      {(course) => <Sessions course={course} store={store} />}
    </CourseGate>
  ),
  defend: ({ store, content }) => (
    <CourseGate content={content} title="Defend your choice">
      {(course) => <DefendScreen course={course} store={store} />}
    </CourseGate>
  ),
  test: ({ store, content, detail }) => (
    <CourseGate content={content} title="Test">
      {(course) => <TestScreen which={detail} content={course} store={store} />}
    </CourseGate>
  ),
  decisions: ({ store, content, detail }) => (
    <CourseGate content={content} title="Decisions">
      {(course) => <Decisions content={course} store={store} detail={detail} />}
    </CourseGate>
  ),
  progress: ({ store, content }) => (
    <CourseGate content={content} title="Progress">
      {(course) => <Growth content={course} store={store} />}
    </CourseGate>
  ),
  backup: Backup,
  privacy: Privacy,
  unknown: () => (
    <>
      <h1>No such page</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a class="button main" href="#/today">
          Go to Today
        </a>
      </p>
    </>
  ),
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
    // A screen may have led on before anybody listened.
    setHash(location.hash);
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
  const [missing, setMissing] = useState<string>();
  const title = missing === undefined ? titleFromHash(hash) : titled(missing);
  // Before the focus moves to the new screen.
  useLayoutEffect(() => {
    document.title = title;
  }, [title]);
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
        <Missing.Provider value={setMissing}>
          <Screen store={store} content={content} detail={detailFromHash(hash)} />
        </Missing.Provider>
      </main>
      <footer class="foot">
        <a href="#/privacy" {...(route === 'privacy' ? { 'aria-current': 'page' } : {})}>
          Privacy
        </a>
      </footer>
    </div>
  );
}
