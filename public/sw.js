const STATIC_CACHE = 'krishivaani-static-v2';
const API_CACHE = 'krishivaani-api-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/src/assets/images/crop_paddy_spots_1795851254294.jpg',
  '/src/assets/images/crop_paddy_recovering_1795851255625.jpg',
  '/src/assets/images/crop_wheat_rust_1795851255306.jpg',
  '/src/assets/images/farmer_avatar_ramesh_1795851255728.jpg',
  '/src/assets/images/expert_avatar_sharma_1795851257233.jpg',
  '/src/assets/images/hero_indian_farm_1795851256437.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== API_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with offline cache fallback for bootstrap & critical read APIs
  if (url.pathname === '/api/bootstrap') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(API_CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ offline: true }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        })
    );
    return;
  }

  // Network-first with cache fallback for HTML navigation & Vite/built assets
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && (url.pathname === '/' || !url.pathname.startsWith('/api/'))) {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const indexCached = await caches.match('/index.html');
          if (indexCached) return indexCached;
        }
        return new Response('Offline', { status: 503 });
      })
  );
});
