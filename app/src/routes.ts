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
  'backup',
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
  backup: 'Back up',
  privacy: 'Privacy',
  unknown: 'No such page',
};

export const titled = (name: string) => `${name} · Tradeoff`;

/** What the tab, the history and a screen reader call the screen a hash names. */
export function titleFromHash(hash: string): string {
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

/** An address beside the app's own page, for which the site answers with that page: "/foo". */
export const isElsewhere = (path: string) => path !== '/' && path !== '/index.html';

/** Which one of the screen's things a hash names: 13 in "#/decisions/13". */
export function detailFromHash(hash: string): string | undefined {
  const detail = partsOf(hash)[1];
  return detail === '' ? undefined : detail;
}
