// السهم الصحراوي – Desert Arrow (Service Worker)
const CACHE_NAME = 'desert-arrow-v4';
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
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // مربعات خرائط OpenStreetMap تُجلب من الإنترنت فقط
  if (url.hostname.includes('tile.openstreetmap.org')) {
    return;
  }

  // مكتبة Leaflet للخريطة: من الشبكة أولاً وتُحفظ فقط إذا نجحت الاستجابة (res.ok)
  if (url.hostname.includes('unpkg.com')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // طلبات فتح التطبيق: من الكاش لضمان العمل الفوري دون إنترنت
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => cached || fetch(event.request))
    );
    return;
  }

  // ملفات التطبيق الأساسية: من الكاش أولاً
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});