// Caches the game so it can be installed and played offline.
// Same-origin files are served from the cache and refreshed in the background;
// the score API always goes to the network (scores.js falls back to
// localStorage when it can't).
const CACHE = 'echo-weaver-v1';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // Flask serves the guide at /guide, the static build at guide.html; cache
      // whichever exists. Everything else is cached on first use.
      .then(cache => Promise.all(['./', 'guide', 'guide.html'].map(path => cache.add(path).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.includes('/api/')) return;

  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(request, { ignoreSearch: url.origin === location.origin });
      const network = fetch(request)
        .then(response => {
          if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
