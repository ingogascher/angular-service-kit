// Shows the page `/offline/index.html` of an app when one of its pages cannot be loaded, and does nothing else: every other
// request goes to the network as without it, and no data is ever stored. The app starts it with registerOfflinePage.
//
// Stored are that page and the files it names in `href` and `src`, all of them below `/offline/`; what a style needs, such
// as a font, the page names in a link with `rel="preload"`.
/* global self, AbortController, caches, clearTimeout, fetch, Request, Response, setTimeout, URL */
const FOLDER = '/offline/';
const PAGE = `${FOLDER}index.html`;
const CACHE = 'offline-page';
const PATIENCE_MS = 10_000;
const NAMED_FILE = /\s(?:href|src)="([^"]+)"/gu;

const notPages = new URL(self.location.href).searchParams.getAll('not');
const isPageOfApp = (pathname) =>
  !notPages.some((address) => pathname === address || pathname.startsWith(`${address}/`));

/** Asks the server whether the file has changed, whatever the browser remembers. */
async function load(address) {
  const answer = await fetch(new Request(address, { cache: 'no-cache' }));
  if (!answer.ok) {
    throw new Error(`${address}: ${answer.status}`);
  }
  return answer;
}

/** All or nothing: a page without its files would be worse than the one from before. */
async function store() {
  const page = await load(PAGE);
  const text = await page.clone().text();
  const names = [...new Set([...text.matchAll(NAMED_FILE)].map(([, address]) => address))];
  const files = await Promise.all(names.map(load));
  const cache = await caches.open(CACHE);
  await Promise.all(
    [page, ...files].map((file, index) => cache.put([PAGE, ...names][index], file)),
  );
  const kept = new Set([PAGE, ...names].map((address) => new URL(address, self.location).href));
  const stored = await cache.keys();
  await Promise.all(stored.filter(({ url }) => !kept.has(url)).map((file) => cache.delete(file)));
}

/**
 * The answer of the server; nothing if there is none in time. Then the question is taken back: left open, it would keep the
 * next one for the same page waiting in the cache of the browser.
 */
async function askServer(request) {
  const patience = new AbortController();
  const timer = setTimeout(() => {
    patience.abort();
  }, PATIENCE_MS);
  const answer = await fetch(request, { signal: patience.signal }).catch(() => undefined);
  clearTimeout(timer);
  return answer;
}

async function loadPage(event) {
  const answer = await askServer(event.request);
  if (answer?.ok) {
    event.waitUntil(store().catch(() => undefined)); // the page may have changed with the app
    return answer;
  }
  if (answer?.type === 'opaqueredirect') {
    return answer;
  }
  return (await caches.match(PAGE)) ?? answer ?? Response.error();
}

self.addEventListener('install', (event) => {
  event.waitUntil(store().then(() => self.skipWaiting()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  // Sent on from here, the form of a foreign page would look to the server like one of the app, with the session of the user.
  if (origin !== self.location.origin || request.method !== 'GET') {
    return;
  }
  if (pathname.startsWith(FOLDER)) {
    event.respondWith(caches.match(request).then((stored) => stored ?? fetch(request)));
  } else if (request.mode === 'navigate' && isPageOfApp(pathname)) {
    event.respondWith(loadPage(event));
  }
});
