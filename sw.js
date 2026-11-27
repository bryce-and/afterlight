// Afterlight service worker.
// Game files: network first (always the newest version when online), cached copy when offline.
// CDN libraries and fonts: cached copy first (their URLs are pinned to exact versions), refreshed in the background.
const CACHE = 'afterlight-v3'; // U26: v2 for the mobile build; H45: v3 drops the stale ?v= copies every release used to leave behind
const CDN = ['cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/** H45: a new release's file (?v=<stamp>) replaces the copies of that file from older releases, so the cache stops growing. */
async function putGameFile(req, res) {
  const c = await caches.open(CACHE);
  const url = new URL(req.url);
  if (url.searchParams.has('v') && !(await c.match(req))) {
    for (const k of await c.keys()) {
      const u = new URL(k.url);
      if (u.origin === url.origin && u.pathname === url.pathname && u.search !== url.search) await c.delete(k);
    }
  }
  await c.put(req, res);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => { if (res.ok) e.waitUntil(putGameFile(req, res.clone())); return res; })
        .catch(() => caches.match(req).then((hit) => hit || Promise.reject(new Error(`offline and not cached: ${url.pathname}`)))),
    );
  } else if (CDN.includes(url.hostname)) {
    // H45: stale-while-revalidate. Font and script tags load these as opaque responses, so a failed download can't be told from a good
    // one; it used to be cached forever. Now every load refreshes the copy in the background, so a bad copy heals on the next visit.
    const refresh = fetch(req).then(async (res) => {
      if (res.ok || res.type === 'opaque') { const c = await caches.open(CACHE); await c.put(req, res.clone()); }
      return res;
    });
    e.waitUntil(refresh.catch(() => {}));
    e.respondWith(caches.match(req).then((hit) => hit || refresh));
  }
});
