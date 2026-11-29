const CACHE_NAME = 'hotel-tycoon-v3.5.1';
const V = '?v=3.5.1';
const ASSETS = [
  './',
  './index.html',
  './style.css' + V,
  './touch.css' + V,
  './manifest.json',
  './js/lang.js' + V,
  './js/config.js' + V,
  './js/audio.js' + V,
  './js/state.js' + V,
  './js/nav.js' + V,
  './js/sim.js' + V,
  './js/net.js' + V,
  './js/draw.js' + V,
  './js/ui.js' + V,
  './js/main.js' + V
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      /* cache:'reload' obíde HTTP cache prehliadača, aby sa nikdy nezačalo so starým súborom */
      Promise.allSettled(ASSETS.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    /* no-cache = vždy overiť na serveri (žiadna miešanka starých a nových súborov) */
    fetch(event.request, { cache: 'no-cache' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then(cached => cached || caches.match('./index.html')))
  );
});
