import { z } from 'zod';

// The screens the shell can show; later issues add theirs here.
const Route = z.enum([
  'today',
  'day',
  'session',
  'sessions',
  'defend',
  'test',
  'decisions',
  'progress',
  'help',
  'how',
  'backup',
  'feedback',
  'privacy',
  'unknown',
]);
export type Route = z.infer<typeof Route>;

const partsOf = (hash: string) => hash.replace(/^#\/?/, '').split('/');

const isTestName = (name: string | undefined) => name === 'first' || name === 'final';

/** The screen a location hash names ("#/today"); none is Today, and there are two tests. */
export function routeFromHash(hash: string): Route {
  const [name, detail] = partsOf(hash);
  if (name === 'test' && !isTestName(detail)) return 'unknown';
  return name ? Route.catch('unknown').parse(name) : 'today';
}

const NAMES: Record<Route, string> = {
  today: 'Today',
  day: 'Your day',
  session: 'AI session',
  sessions: 'AI sessions',
  defend: 'Defend your choice',
  test: 'Test',
  decisions: 'Decisions',
  progress: 'Progress',
  help: 'Help',
  how: 'How Tradeoff works',
  backup: 'Back up and move',
  feedback: 'Give feedback',
  privacy: 'Privacy',
  unknown: 'No such page',
};

export const titled = (name: string) => `${name} · Tradeoff`;

/** The app's own address, with no screen named: what a search engine and a bookmark call it. */
const HOME_TITLE = 'Tradeoff: learn system design as trade-offs';

/** What the tab, the history and a screen reader call the screen a hash names. */
export function titleFromHash(hash: string): string {
  if (hash === '') return HOME_TITLE;
  const route = routeFromHash(hash);
  const detail = detailFromHash(hash);
  const name =
    route === 'decisions' && detail !== undefined
      ? `Decision ${detail}`
      : route === 'session' && detail !== undefined
        ? `AI session ${detail}`
        : route === 'test' && isTestName(detail)
          ? `The ${detail} test`
          : NAMES[route];
  return titled(name);
}

/** Which one of the screen's things a hash names: 13 in "#/decisions/13". */
export function detailFromHash(hash: string): string | undefined {
  const detail = partsOf(hash)[1];
  return detail === '' ? undefined : detail;
}

/** The tabs, in their order, each with its icon of the same name. */
export const TABS = ['today', 'decisions', 'progress', 'help'] as const;
type Tab = (typeof TABS)[number];

/** The tab a screen stands under; `none` runs from start to end and has a way out in their place. */
const TAB_OF: Record<Route, Tab | 'none' | undefined> = {
  today: 'today',
  day: 'none',
  session: 'none',
  sessions: 'today',
  defend: 'none',
  test: 'none',
  decisions: 'decisions',
  progress: 'progress',
  help: 'help',
  how: 'help',
  backup: 'help',
  feedback: 'help',
  privacy: 'help',
  unknown: undefined,
};
export const tabOf = (route: Route) => TAB_OF[route];
export const nameOf = (route: Route) => NAMES[route];
