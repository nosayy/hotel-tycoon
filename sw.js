const CACHE_NAME = 'hotel-tycoon-v4.0.4';
const V = '?v=4.0.4';
const ASSETS = [
  './',
  './index.html',
  './style.css' + V,
  './touch.css' + V,
  './manifest.json',
  './vendor/peerjs.min.js?v=1.5.4',
  './js/lang.js' + V,
  './js/config.js' + V,
  './js/audio.js' + V,
  './js/state.js' + V,
  './js/daily-challenges.js' + V,
  './js/tutorial.js' + V,
  './js/debug.js' + V,
  './js/guests.js' + V,
  './js/economy.js' + V,
  './js/events.js' + V,
  './js/nav.js' + V,
  './js/sim-guests.js' + V,
  './js/sim-services.js' + V,
  './js/sim-events.js' + V,
  './js/sim-staff.js' + V,
  './js/sim-core.js' + V,
  './js/net.js' + V,
  './js/draw.js' + V,
  './js/hq.js' + V,
  './js/ui.js' + V,
  './js/main.js' + V,
  './assets/characters/player-city.png?v=4.0.4',
  './assets/characters/player-beach.png?v=4.0.4',
  './assets/characters/player-ski.png?v=4.0.4',
  './assets/characters/player-palace.png?v=4.0.4',
  './assets/characters/player-futuristic.png?v=4.0.4',
  './assets/characters/player-safari.png?v=4.0.4',
  './assets/furniture/bed-city.png?v=4.0.4',
  './assets/furniture/bed-beach.png?v=4.0.4',
  './assets/furniture/bed-ski.png?v=4.0.4',
  './assets/furniture/bed-palace.png?v=4.0.4',
  './assets/furniture/bed-futuristic.png?v=4.0.4',
  './assets/furniture/bed-safari.png?v=4.0.4'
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