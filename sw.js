// السهم الصحراوي – Desert Arrow (Service Worker)
// v5: refresh the app shell so GitHub Pages updates are not hidden by an old cache.
const CACHE_NAME = 'desert-arrow-v5';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // OpenStreetMap tiles always come directly from the network.
  if (url.hostname.includes('tile.openstreetmap.org')) return;

  // Leaflet library: network first, with cached fallback for offline use.
  if (url.hostname.includes('unpkg.com')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
            );
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // App navigation: network first so a newly published index.html is shown.
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      const indexUrl = new URL('./index.html', self.location).href;
      try {
        const freshRequest = new Request(event.request, { cache: 'no-store' });
        const response = await fetch(freshRequest);
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) => cache.put(indexUrl, copy))
          );
        }
        return response;
      } catch (error) {
        const cached = await caches.match(indexUrl);
        if (cached) return cached;
        return new Response('التطبيق غير متاح حالياً دون اتصال بالإنترنت.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Other app assets: cache first for offline support.
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
