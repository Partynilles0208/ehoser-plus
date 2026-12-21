const CACHE_NAME = 'ehoser-plus-offline-v5';
const APP_SHELL_URLS = [
  '/chat/?app=1',
  '/chat/',
  '/login/?app=1',
  '/shared/ehoser-ui.js',
  '/shared/ehoser-theme.css',
  '/shared/layout.css',
  '/shared/access.css',
  '/shared/chat.css',
  '/shared/dashboard.css',
  '/shared/assets/abendsee.webp',
  '/shared/assets/chat-pattern.svg',
  '/shared/fonts/outfit.woff2',
  '/shared/fonts/symbols.woff2',
  '/shared/mark.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never serve cached API responses: network errors trigger client offline read-only mode
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    return;
  }

  const isOwnShared = url.origin === self.location.origin && url.pathname.startsWith('/shared/');
  if (isOwnShared) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok && self.location.hostname !== '127.0.0.1' && self.location.hostname !== 'localhost') {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          return (await cache.match(req)) || new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  const isStaticAsset =
    url.hostname === 'cdn.tailwindcss.com' ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com');

  if (isStaticAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        }).catch(() => null);
        return cached || (await networkPromise) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // Page navigations (e.g. /mobile/, /chat/?app=1)
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkRes = await fetch(req);
          if (networkRes && networkRes.ok) {
            cache.put(req, networkRes.clone()).catch(() => {});
            if (url.pathname.startsWith('/chat')) {
              cache.put('/chat/?app=1', networkRes.clone()).catch(() => {});
            }
          }
          return networkRes;
        } catch {
          return (
            (await cache.match(req)) ||
            (await cache.match('/chat/?app=1')) ||
            (await cache.match('/chat/')) ||
            (await cache.match('/login/?app=1')) ||
            new Response('Offline', { status: 503 })
          );
        }
      })
    );
  }
});
