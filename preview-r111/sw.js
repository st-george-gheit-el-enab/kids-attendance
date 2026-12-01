// Kids Attendance PWA service worker.
// Shell files are cached so the app opens offline; everything is network-first
// when online so updates arrive without a version dance. Cross-origin calls
// (the Apps Script API) are never intercepted; the app itself queues offline.
const CACHE = 'att-shell-v55-preview';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'maskable-512.png',
  'apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  // Cache the shell AND the exact versioned bundle files that index.html points to,
  // so the very first install already opens offline (no second visit needed).
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await c.addAll(ASSETS);
      try {
        const html = await (await fetch('index.html', { cache: 'no-store' })).text();
        const found = html.match(/bundle\.(?:js|css)\?v=[A-Za-z0-9._-]+/g) || [];
        await Promise.all(Array.from(new Set(found)).map((u) => c.add(u).catch(() => {})));
      } catch (err) { /* offline at install: later fetches fill the cache */ }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API and fonts go straight to network
  // Versioned bundle files (bundle.js?v=rNN) never change under the same URL:
  // serve them from the cache instantly, fetch only the first time.
  if (/^\?v=/.test(url.search) && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((resp) => {
        if (resp && resp.ok) { const copy = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return resp;
      }))
    );
    return;
  }
  // Everything else (index.html, icons): network first so updates arrive, but
  // after 3 s on a slow link the cached copy opens the app right away.
  const fromCache = () => caches.match(req).then((hit) => {
    if (hit) return hit;
    if (req.mode === 'navigate') return caches.match('./');
    return Response.error();
  });
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => { fromCache().then((hit) => { if (!done && hit && hit.type !== 'error') { done = true; resolve(hit); } }); }, 3000);
    fetch(req, { cache: 'no-store' })
      .then((resp) => {
        if (resp && resp.ok) { const copy = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        if (!done) { done = true; clearTimeout(timer); resolve(resp); }
      })
      .catch(() => { clearTimeout(timer); if (!done) { done = true; fromCache().then(resolve); } });
  }));
});
