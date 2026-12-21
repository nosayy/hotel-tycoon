const CACHE_NAME = 'hotel-tycoon-v4.0.9';
const ASSETS = [
  './',
  './index.html',
  './style.css?v=4.0.9',
  './style-hud.css?v=4.0.9',
  './style-modals.css?v=4.0.9',
  './style-worlds.css?v=4.0.9',
  './touch.css?v=4.0.9',
  './manifest.json',
  './js/audio.js?v=4.0.9',
  './js/config.js?v=4.0.9',
  './js/daily-challenges.js?v=4.0.9',
  './js/debug.js?v=4.0.9',
  './js/draw.js?v=4.0.9',
  './js/economy.js?v=4.0.9',
  './js/events.js?v=4.0.9',
  './js/guests.js?v=4.0.9',
  './js/hq.js?v=4.0.9',
  './js/lang.js?v=4.0.9',
  './js/main.js?v=4.0.9',
  './js/nav.js?v=4.0.9',
  './js/net.js?v=4.0.9',
  './js/sim-core.js?v=4.0.9',
  './js/sim-events.js?v=4.0.9',
  './js/sim-guests.js?v=4.0.9',
  './js/sim-services.js?v=4.0.9',
  './js/sim-staff.js?v=4.0.9',
  './js/state.js?v=4.0.9',
  './js/tutorial.js?v=4.0.9',
  './js/ui.js?v=4.0.9',
  './vendor/peerjs.min.js?v=1.5.4'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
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
    fetch(event.request, { cache: 'no-cache' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then(cached => {
        if(cached) return cached;
        if(event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 503, statusText: 'Offline asset unavailable' });
      }))
  );
});
