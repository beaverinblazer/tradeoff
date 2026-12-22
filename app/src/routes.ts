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
]);
export type Route = z.infer<typeof Route>;

const partsOf = (hash: string) => hash.replace(/^#\/?/, '').split('/');

/** The screen a location hash names ("#/today"); anything unknown is Today. */
export function routeFromHash(hash: string): Route {
  const parsed = Route.safeParse(partsOf(hash)[0]);
  return parsed.success ? parsed.data : 'today';
}

/** Which one of the screen's things a hash names: 13 in "#/decisions/13". */
export function detailFromHash(hash: string): string | undefined {
  const detail = partsOf(hash)[1];
  return detail === '' ? undefined : detail;
}
