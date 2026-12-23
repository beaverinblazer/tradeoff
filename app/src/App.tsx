import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CourseGate } from './content/CourseGate';
import type { Content } from './content/content';
import { DayRun } from './day/DayRun';
import { SessionOfDay } from './day/SessionOfDay';
import { Today } from './day/Today';
import { Decisions } from './decisions/Decisions';
import { GiveFeedback } from './feedback/Feedback';
import { Growth } from './growth/Growth';
import { Help } from './help/Help';
import { Icon } from './look/Icon';
import { Later } from './Later';
import { TestScreen } from './measuring/TestScreen';
import { Nowhere } from './Nowhere';
import { Backup } from './progress/Backup';
import { CopyReminder, Notices } from './progress/Notices';
import { type ProgressStore, guardUnsaved } from './progress/store';
import type { Route } from './routes';
import {
  TABS,
  detailFromHash,
  nameOf,
  routeFromHash,
  tabOf,
  titleFromHash,
  titled,
} from './routes';
import { DefendScreen } from './sessions/DefendScreen';
import { Sessions } from './sessions/Sessions';
import { Missing } from './title';

interface ScreenProps {
  store: ProgressStore;
  /** The course, once it has loaded; a screen that needs it goes inside a CourseGate. */
  content: Promise<Content | undefined>;
  /** Which one of the screen's things the address names. */
  detail: string | undefined;
}

// Two pages of text that are read once at most.
const loadHow = async () => (await import('./help/How')).How;
const loadPrivacy = async () => (await import('./progress/Privacy')).Privacy;

const screens: Record<Route, (props: ScreenProps) => JSX.Element> = {
  today: ({ store, content }) => (
    <CourseGate content={content} title="Today">
      {(course) => <Today content={course} store={store} />}
    </CourseGate>
  ),
  day: ({ store, content }) => (
    <CourseGate content={content} title="Today" isRunning>
      {(course) => <DayRun content={course} store={store} />}
    </CourseGate>
  ),
  session: ({ store, content, detail }) => (
    <CourseGate content={content} title="AI session" isRunning>
      {(course) => <SessionOfDay number={Number(detail)} course={course} store={store} />}
    </CourseGate>
  ),
  sessions: ({ store, content }) => (
    <CourseGate content={content} title="AI sessions">
      {(course) => <Sessions course={course} store={store} />}
    </CourseGate>
  ),
  defend: ({ store, content }) => (
    <CourseGate content={content} title="Defend your choice" isRunning>
      {(course) => <DefendScreen course={course} store={store} />}
    </CourseGate>
  ),
  test: ({ store, content, detail }) => (
    <CourseGate content={content} title="Test" isRunning>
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
  help: Help,
  how: ({ content }) => (
    <CourseGate content={content} title="How Tradeoff works">
      {(course) => (
        <Later load={loadHow} name="This page" given={{ episodes: course.episodes.length }} />
      )}
    </CourseGate>
  ),
  backup: Backup,
  feedback: GiveFeedback,
  privacy: () => <Later load={loadPrivacy} name="This page" given={{}} />,
  unknown: Nowhere,
};

/** The four tabs: at the bottom of a phone, a menu at the side of a laptop. */
function Tabs({ route, isInside }: { route: Route; isInside: boolean }) {
  const own = tabOf(route);
  return (
    <nav class="tabs" aria-label="Main">
      <strong>Tradeoff</strong>
      {TABS.map((tab) => (
        <a
          key={tab}
          href={`#/${tab}`}
          // A screen under a tab is in it, but is not the tab's own.
          {...(tab === own ? { 'aria-current': tab === route && !isInside ? 'page' : 'true' } : {})}
        >
          <span>
            <Icon name={tab} />
          </span>
          <span>{nameOf(tab)}</span>
        </a>
      ))}
    </nav>
  );
}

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

/** The shell: the tabs, the messages about progress, and the screen the hash names. */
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
  const isRunning = tabOf(route) === 'none';
  return (
    <div class="shell">
      {!isRunning && <Tabs route={route} isInside={detailFromHash(hash) !== undefined} />}
      <main class="screen" ref={main} tabIndex={-1}>
        <Notices store={store} onBackup={route === 'backup'} />
        <Missing.Provider value={setMissing}>
          <Screen store={store} content={content} detail={detailFromHash(hash)} />
        </Missing.Provider>
        {/* Not in the middle of a lesson, a test or a message, which it would lead away from. */}
        {!isRunning && route !== 'backup' && route !== 'feedback' && <CopyReminder store={store} />}
      </main>
    </div>
  );
}
