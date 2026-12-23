// The page's side of the offline app: it asks for the worker, looks for new versions while it is
// open, and goes over to one between two screens. Nothing here is needed for a new version to
// arrive: the browser looks for one at every opening, so a page that is broken can't prevent it.
import { OFFLINE } from '../../worker/switch.ts';
import { type Route, routeFromHash } from '../routes.ts';

const HOUR = 3_600_000;
/** How long someone who asked for the newest version waits for it. */
export const WAITS = 10_000;
const TRIED = 'tradeoff-tried-version';

/** Undefined in an older browser, and on a page that is not on https. */
const workers = () => (navigator as { serviceWorker?: ServiceWorkerContainer }).serviceWorker;

const versionIn = (page: Document) =>
  page.querySelector<HTMLMetaElement>('meta[name="version"]')?.content;

/** The version of the app that is running; "dev" in the dev server. */
export const appVersion = () => versionIn(document) ?? 'unknown';

/** The version that opens when this page is loaded again. */
async function nextVersion(): Promise<string | undefined> {
  const response = await fetch('/', { cache: 'no-cache' });
  return versionIn(new DOMParser().parseFromString(await response.text(), 'text/html'));
}

/** Screens with something in the middle: a card, an episode, a test, a chat's result, a file, a message. */
const IS_BUSY: Record<Route, boolean> = {
  today: false,
  day: true,
  session: true,
  sessions: false,
  defend: true,
  test: true,
  decisions: false,
  progress: false,
  help: false,
  how: false,
  backup: true,
  feedback: true,
  privacy: false,
  unknown: false,
};

/** Whether nothing is cut short by a new version between these two screens. */
export function isBetween(from: Route, to: Route): boolean {
  // An import may still be running when the learner leaves its screen.
  return from !== 'backup' && !(IS_BUSY[from] && IS_BUSY[to]);
}

/** Once for each version: if the reload does not bring it, another would not either. */
function mayTry(version: string): boolean {
  try {
    if (sessionStorage.getItem(TRIED) === version) return false;
    sessionStorage.setItem(TRIED, version);
    return true;
  } catch {
    return false;
  }
}

interface Options {
  /** Settled once the page has loaded what it needs, so that the worker finds it already here. */
  loaded: Promise<unknown>;
  /** Whether a reload would lose something. */
  hasUnsaved: () => boolean;
  reload?: () => void;
}

/** Keeps the app on this device, and up to date. Returns what stops it. */
export function keepUpToDate({
  loaded,
  hasUnsaved,
  reload = () => {
    location.reload();
  },
}: Options): () => void {
  const container = workers();
  if (!container || !OFFLINE) return () => undefined;
  const mine = versionIn(document);
  let next: string | undefined;
  let askedAt = Date.now();

  const look = async () => {
    if (container.controller) next = await nextVersion().catch(() => undefined);
  };
  // Registering again costs nothing, and starts over when the first download failed.
  const register = () => container.register('/sw.js', { updateViaCache: 'none' });
  const ask = async () => {
    askedAt = Date.now();
    try {
      await (await register()).update();
    } catch {
      // Offline, or the download failed: it is asked again when the app is next looked at, and the
      // app works on without it.
      askedAt = 0;
    }
  };
  const isSeen = () => document.visibilityState === 'visible';
  const askInTime = () => {
    if (isSeen() && Date.now() - askedAt >= HOUR) void ask();
  };
  const askNow = () => void ask();
  const goOver = ({ oldURL, newURL }: HashChangeEvent) => {
    const [from, to] = [oldURL, newURL].map((url) => routeFromHash(new URL(url).hash));
    if (!from || !to || !isBetween(from, to) || hasUnsaved()) return;
    if (next !== undefined && next !== mine && mayTry(next)) reload();
  };
  const onChange = () => void look();

  container.addEventListener('controllerchange', onChange);
  document.addEventListener('visibilitychange', askInTime);
  addEventListener('online', askNow);
  addEventListener('hashchange', goOver);
  // Each time, whenever it was last asked: a second too early would make it two hours.
  const timer = setInterval(() => {
    if (isSeen()) void ask();
  }, HOUR);
  // A new version may have taken over while this page was loading.
  onChange();
  // The browser asks too when a page opens, but in its own time.
  void loaded.catch(() => undefined).then(ask);

  return () => {
    container.removeEventListener('controllerchange', onChange);
    document.removeEventListener('visibilitychange', askInTime);
    removeEventListener('online', askNow);
    removeEventListener('hashchange', goOver);
    clearInterval(timer);
  };
}

/** Has the browser fetch the newest version, if there is one; ends when it is here, or in time. */
export async function fetchNewest(): Promise<void> {
  const inTime = new Promise<void>((resolve) => setTimeout(resolve, WAITS));
  const fetching = async () => {
    const registration = await workers()?.getRegistration();
    await registration?.update();
    const coming = registration?.installing ?? registration?.waiting;
    if (!coming) return;
    await new Promise<void>((resolve) => {
      const look = () => {
        if (coming.state === 'activated' || coming.state === 'redundant') resolve();
      };
      coming.addEventListener('statechange', look);
      look();
    });
  };
  // Offline there is nothing to fetch, and the version that is here goes on.
  await Promise.race([fetching().catch(() => undefined), inTime]);
}
