// The page's side of the offline app: it asks for the worker, and opens a new version by itself: at
// the opening, under a screen that says so, and after that between two screens. Nothing here is
// needed for a new version to arrive: the browser looks for one at every opening, so a page that is
// broken can't prevent it.
import { nameInWorker } from '../../worker/release.ts';
import { OFFLINE } from '../../worker/switch.ts';
import { type Route, routeFromHash } from '../routes.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** How long anybody waits for a new version. */
export const WAITS = 10_000;
/** How long the updating screen stays at least, so that it can be read. */
export const SEEN = 1_200;
const TRIED = 'tradeoff-tried-versions';

/** Undefined in an older browser, and on a page that is not on https. */
const workers = () => (navigator as { serviceWorker?: ServiceWorkerContainer }).serviceWorker;

const saidIn = (page: Document, name: 'version' | 'version-name') =>
  page.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content;

/** What the version that is running is called; "dev" in the dev server. */
export const versionName = () => saidIn(document, 'version-name') ?? 'unknown';

interface Version {
  /** What tells it from every other one. */
  id: string | undefined;
  name: string | undefined;
}

/** The version that opens when this page is loaded again. */
async function nextVersion(): Promise<Version> {
  const response = await fetch('/', { cache: 'no-cache' });
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  return { id: saidIn(page, 'version'), name: saidIn(page, 'version-name') };
}

/** What the version on the site is called, while it is still on its way here. */
const nameOnSite = async () =>
  nameInWorker(await (await fetch('/sw.js', { cache: 'no-cache' })).text());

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

/** The versions that have run in this tab, or should have; undefined where nothing is remembered. */
function readTried(): string[] | undefined {
  try {
    return sessionStorage.getItem(TRIED)?.split(' ') ?? [];
  } catch {
    return undefined;
  }
}

/** Whether they are remembered; without that a version could be tried for ever. */
function setTried(versions: Iterable<string>): boolean {
  try {
    sessionStorage.setItem(TRIED, [...versions].join(' '));
    return true;
  } catch {
    return false;
  }
}

const pause = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time));

const comingIn = ({ installing, waiting }: ServiceWorkerRegistration) => installing ?? waiting;

/** Has the browser look; ends as soon as a new version is on its way, or there is none. */
const find = (registration: ServiceWorkerRegistration) =>
  new Promise<ServiceWorker | null>((resolve) => {
    const tell = () => {
      resolve(comingIn(registration));
    };
    // The browser may have found one by itself: `update` then ends only once that one is here.
    if (comingIn(registration)) tell();
    registration.addEventListener('updatefound', tell);
    registration.update().then(tell, tell);
  });

/** Ends when a new version has taken over, or has failed. */
const settled = (coming: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const look = () => {
      if (coming.state === 'activated' || coming.state === 'redundant') resolve();
    };
    coming.addEventListener('statechange', look);
    look();
  });

/** The updating screen, while it covers the app. */
export interface Cover {
  /** Says what the new version is called. */
  name: (name: string | undefined) => void;
  /** Takes it away: the app goes on as it was. */
  end: () => void;
}

/** What a learner does to begin something: a pick, a word, a key, a file. */
const BEGINS = ['click', 'keydown', 'input', 'drop'];

interface Options {
  /** Settled once the page has loaded what it needs, so that the worker finds it already here. */
  loaded: Promise<unknown>;
  /** Whether a reload would lose something. */
  hasUnsaved: () => boolean;
  /** Puts the updating screen over the app. */
  cover: () => Cover;
  reload?: () => void;
}

/** Keeps the app on this device, and up to date. Returns what stops it. */
export function keepUpToDate({
  loaded,
  hasUnsaved,
  cover,
  reload = () => {
    location.reload();
  },
}: Options): () => void {
  const container = workers();
  if (!container || !OFFLINE) return () => undefined;
  const mine = saidIn(document, 'version');
  let next: Version | undefined;
  let askedAt = Date.now();
  let hasBegun = false;

  const look = async () => {
    if (container.controller) next = await nextVersion().catch(() => undefined);
  };
  /**
   * The version to go over to, if there is one. Each is tried once: where the reload does not bring
   * it, another would not either, and while a deploy spreads the old and the new may come in turn.
   */
  const newer = () => {
    const tried = readTried();
    const id = next?.id;
    return tried && id !== undefined && id !== mine && !tried.includes(id) ? id : undefined;
  };
  /** Goes over to it, or says that it can't. */
  const goOver = () => {
    const version = newer();
    if (version === undefined || hasUnsaved()) return false;
    const tried = new Set([...(readTried() ?? []), ...(mine === undefined ? [] : [mine]), version]);
    if (!setTried(tried)) return false;
    reload();
    return true;
  };

  /** At the opening, before the learner begins anything: a new version opens at once. */
  const openNewest = async () => {
    const opened = Date.now();
    await look();
    let coming: ServiceWorker | null = null;
    if (!newer()) {
      const registration = await container.getRegistration();
      coming = registration ? await find(registration) : null;
      // It may have taken over meanwhile.
      if (!coming) await look();
    }
    const isLate = hasBegun || Date.now() - opened > WAITS;
    if (isLate || hasUnsaved() || !(coming ?? newer())) return;
    const screen = cover();
    if (coming) void nameOnSite().then(screen.name, () => undefined);
    else screen.name(next?.name);
    const arrival = coming && settled(coming).then(look);
    await Promise.race([Promise.all([arrival, pause(SEEN)]), pause(WAITS)]);
    // A tap or a key on the screen began nothing: the app under it takes none.
    if (!goOver()) screen.end();
  };

  // Registering again costs nothing, and starts over when the first download failed.
  const register = () => container.register('/sw.js', { updateViaCache: 'none' });
  const ask = async () => {
    askedAt = Date.now();
    // Offline, or the download failed: it is asked again later, and the app works on without it.
    await register()
      .then((registration) => registration.update())
      .catch(() => undefined);
  };
  const isSeen = () => document.visibilityState === 'visible';
  const askWhenSeen = () => {
    if (isSeen() && Date.now() - askedAt >= MINUTE) void ask();
  };
  const askNow = () => void ask();
  const begin = () => {
    hasBegun = true;
  };
  const move = ({ oldURL, newURL }: HashChangeEvent) => {
    const [from, to] = [oldURL, newURL].map((url) => routeFromHash(new URL(url).hash));
    if (from && to && isBetween(from, to)) goOver();
  };
  const onChange = () => void look();

  for (const type of BEGINS) addEventListener(type, begin, true);
  container.addEventListener('controllerchange', onChange);
  document.addEventListener('visibilitychange', askWhenSeen);
  addEventListener('online', askNow);
  addEventListener('hashchange', move);
  // Each time, whenever it was last asked: a second too early would make it two hours.
  const timer = setInterval(() => {
    if (isSeen()) void ask();
  }, HOUR);
  // On a first visit there is nothing to update, and the network is the course's.
  if (container.controller) void openNewest().catch(() => undefined);
  else void loaded.catch(() => undefined).then(ask);

  return () => {
    for (const type of BEGINS) removeEventListener(type, begin, true);
    container.removeEventListener('controllerchange', onChange);
    document.removeEventListener('visibilitychange', askWhenSeen);
    removeEventListener('online', askNow);
    removeEventListener('hashchange', move);
    clearInterval(timer);
  };
}

/** Has the browser fetch the newest version, if there is one; ends when it is here, or in time. */
export async function fetchNewest(): Promise<void> {
  const fetching = async () => {
    const registration = await workers()?.getRegistration();
    await registration?.update();
    const coming = registration && comingIn(registration);
    if (coming) await settled(coming);
  };
  // Offline there is nothing to fetch, and the version that is here goes on.
  await Promise.race([fetching().catch(() => undefined), pause(WAITS)]);
}
