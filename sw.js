const CACHE_NAME = 'hotel-tycoon-v4.0.7';
const V = '?v=4.0.7';
const ASSETS = [
  './',
  './index.html',
  './style.css' + V,
  './style-hud.css' + V,
  './style-modals.css' + V,
  './style-worlds.css' + V,
  './touch.css' + V,
  './manifest.json',
  './vendor/peerjs.min.js?v=1.5.4',
  './js/config.js' + V,
  './js/config-layout.js' + V,
  './js/config-builds.js' + V,
  './js/config-chapters.js' + V,
  './js/config-rules.js' + V,
  './js/audio.js' + V,
  './js/state.js' + V,
  './js/state-chapters.js' + V,
  './js/state-save.js' + V,
  './js/state-challenges.js' + V,
  './js/state-staff.js' + V,
  './js/state-coop.js' + V,
  './js/state-actions.js' + V,
  './js/daily-challenges.js' + V,
  './js/tutorial.js' + V,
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
  './js/draw-effects.js' + V,
  './js/draw-interiors.js' + V,
  './js/draw-background.js' + V,
  './js/draw-people.js' + V,
  './js/draw.js' + V,
  './js/lang-data.js' + V,
  './js/lang-extra.js' + V,
  './js/lang-changelog.js' + V,
  './js/lang.js' + V,
  './js/hq.js' + V,
  './js/ui.js' + V,
  './js/ui-management.js' + V,
  './js/ui-modals.js' + V,
  './js/ui-backup.js' + V,
  './js/ui-minigames.js' + V,
  './js/ui-saves.js' + V,
  './js/ui-hud.js' + V,
  './js/ui-update.js' + V,
  './js/ui-input.js' + V,
  './js/ui-start.js' + V,
  './js/debug.js' + V,
  './js/main-loop.js' + V,
  './js/bot.js' + V,
  './js/main.js' + V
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