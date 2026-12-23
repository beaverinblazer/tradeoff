// A built site at one address of this machine, and a Chrome without a window to open it in.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};

/**
 * Serves `site.folder`, which can be changed on the way: that is a deploy. As Cloudflare Pages does,
 * it answers with 404.html for what is not there; without one, with the app's page. `site.wait`, if
 * set, holds up an address.
 */
export async function serve(folder) {
  const close = () => {
    server.close();
    server.closeAllConnections();
  };
  const site = { folder, wait: undefined, url: '', close };
  const server = createServer((request, response) => {
    void (async () => {
      const { pathname } = new URL(request.url, 'http://localhost');
      await site.wait?.(pathname);
      const wanted = join(site.folder, normalize(pathname));
      const isThere = existsSync(wanted) && statSync(wanted).isFile();
      const none = join(site.folder, '404.html');
      const isNone = !isThere && pathname !== '/' && existsSync(none);
      const file = isThere ? wanted : isNone ? none : join(site.folder, 'index.html');
      response.writeHead(isNone ? 404 : 200, {
        'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
        'cache-control': 'public, max-age=0, must-revalidate',
      });
      response.end(readFileSync(file));
    })();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  site.url = `http://localhost:${server.address().port}/`;
  return site;
}

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

/** One tab, driven over Chrome's own protocol. */
async function openTab(address) {
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Chrome does not answer'));
  });
  let count = 0;
  const waiting = new Map();
  /** Errors of the page, and questions it put to the learner. */
  const problems = [];
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      waiting.set(++count, resolve);
      socket.send(JSON.stringify({ id: count, method, params }));
    });
  socket.onmessage = ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(data);
    if (id) waiting.get(id)?.(result ?? error);
    if (method === 'Runtime.exceptionThrown') {
      problems.push(params.exceptionDetails.exception?.description ?? 'an error');
    }
    if (method === 'Page.javascriptDialogOpening') {
      problems.push(`the page asked: ${params.type}`);
      void send('Page.handleJavaScriptDialog', { accept: true });
    }
  };
  for (const part of ['Page', 'Runtime', 'Network']) await send(`${part}.enable`);
  /** What an expression gives in the page; undefined while it is between two pages. */
  const run = async (expression) =>
    (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))
      ?.result?.value;
  /** Waits until the expression is true; false when it does not become so in time. */
  const until = async (expression, time = 15_000) => {
    const end = Date.now() + time;
    while (Date.now() < end) {
      if ((await run(expression)) === true) return true;
      await pause(50);
    }
    return false;
  };
  return { send, run, until, problems, open: (url) => send('Page.navigate', { url }) };
}

/** Starts Chrome with an empty profile of its own, which goes with it. */
export async function startChrome() {
  if (!existsSync(CHROME)) throw new Error(`no Chrome at ${CHROME}: set CHROME to where it is`);
  const profile = mkdtempSync(join(tmpdir(), 'tradeoff-chrome-'));
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const address = await new Promise((resolve, reject) => {
    let said = '';
    chrome.stderr.on('data', (data) => {
      said += data;
      const found = /ws:\/\/[^\s]+/.exec(said);
      if (found) resolve(new URL(found[0]));
    });
    chrome.on('exit', () => reject(new Error(`Chrome did not start: ${said}`)));
  });
  const list = async () => (await fetch(`http://${address.host}/json`)).json();
  return {
    /** The tab it starts with, or a new one. */
    async tab(isNew = false) {
      const target = isNew
        ? await (await fetch(`http://${address.host}/json/new`, { method: 'PUT' })).json()
        : (await list()).find(({ type }) => type === 'page');
      return openTab(target.webSocketDebuggerUrl);
    },
    async close() {
      const isOver = new Promise((resolve) => chrome.on('exit', resolve));
      chrome.kill();
      await isOver;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
