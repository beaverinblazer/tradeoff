import { z } from 'zod';

// The screens the shell can show; later issues add theirs here.
const Route = z.enum(['today', 'day', 'backup']);
export type Route = z.infer<typeof Route>;

/** The screen a location hash names ("#/today"); anything unknown is Today. */
export function routeFromHash(hash: string): Route {
  const parsed = Route.safeParse(hash.replace(/^#\/?/, ''));
  return parsed.success ? parsed.data : 'today';
}
