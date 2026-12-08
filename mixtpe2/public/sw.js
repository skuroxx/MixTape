// MixTape PWA Service Worker: caches app shell only, never caches audio streams or API responses.
const CACHE = 'mixtape-shell-v4';
const SHELL = [
  '/',
  '/icons/winter/icon-192.png?v=210',
  '/icons/winter/icon-512.png?v=210',
  '/icons/christmas/icon-192.png?v=210',
  '/icons/christmas/icon-512.png?v=210',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never intercept cross-origin requests (YouTube, Cloudflare stream worker, fonts, artwork CDNs)
  if (url.origin !== self.location.origin) return;

  // Never cache API calls, audio streams, or dynamic manifest.json
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/stream') || url.pathname === '/manifest.json') return;

  // Icons: network-first so theme/seasonal icon changes never serve stale cached icons
  if (url.pathname.startsWith('/icons/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Navigation requests: network-first, fallback to cached shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Static app shell assets (JS, CSS, icons, manifest): stale-while-revalidate
  if (/\.(?:js|css|png|svg|ico|json|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
  }
});
