// The service worker: it keeps the app on the device and answers for it. It has to stay simple, as a
// wrong one is hard to take back. The build writes the release over it, as its first line.
import { PAGE, type Release } from './release.ts';
import { answer, clean, download, fileFor, forget, repair } from './copies.ts';

declare const self: ServiceWorkerGlobalScope & {
  /** Null when the app is not to work offline: this worker then only removes itself. */
  release: Release | null;
};
const { release } = self;

if (release) {
  self.addEventListener('install', (event) => {
    // It takes over as soon as it has everything, so that no page, broken or left open, can hold up
    // the next version. A page that runs already goes on with what it has.
    event.waitUntil(download(release).then(() => self.skipWaiting()));
  });
  self.addEventListener('activate', (event) => {
    // Tabs are told of the new version even when there is no room to clean up.
    const cleaned = clean(release).catch(() => undefined);
    event.waitUntil(cleaned.then(() => self.clients.claim()));
  });
  self.addEventListener('fetch', (event) => {
    const path = fileFor(release, event.request);
    if (path === undefined) return;
    event.respondWith(answer(release, path, event.request));
    if (path === PAGE) event.waitUntil(repair(release).catch(() => undefined));
  });
} else {
  self.addEventListener('install', (event) => {
    // It has nothing to fetch, and Chrome can forget a worker that asks to take over while the one
    // before it is still answering for the page: it asks a second later.
    const second = new Promise((resolve) => setTimeout(resolve, 1000));
    event.waitUntil(second.then(() => self.skipWaiting()));
  });
  self.addEventListener('activate', (event) => {
    event.waitUntil(forget().then(() => self.registration.unregister()));
  });
}
