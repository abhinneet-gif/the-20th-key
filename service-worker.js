// THE 20TH KEY — service worker.
// Caches only the static shell so the game opens quickly and shows a reconnection screen offline.
// It never touches API requests: spells, coins and questions are always fetched live.

const VERSION = 'm3-1';
const SHELL = `t20k-shell-${VERSION}`;
const ASSETS = [
  './',
  'index.html',
  'privacy.html',
  'terms.html',
  'manifest.json',
  'css/main.css',
  'css/animations.css',
  'css/laboratory.css',
  'css/responsive.css',
  'css/jungle.css',
  'css/spells.css',
  'css/leaderboard.css',
  'css/admin.css',
  'js/app.js',
  'js/config.js',
  'js/ui.js',
  'js/api.js',
  'js/auth.js',
  'js/avatars.js',
  'js/story.js',
  'js/laboratory.js',
  'js/firebase-config.js',
  'js/content.js',
  'js/map-data.js',
  'js/pathfinding.js',
  'js/jungle.js',
  'js/spells.js',
  'js/expeditions.js',
  'js/tutorial.js',
  'js/leaderboard.js',
  'data/avatars.json',
  'data/story.json',
  'data/ingredients.json',
  'data/locations.json',
  'data/dialogue.json',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('t20k-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API, Firebase and fonts go straight to the network

  // Network first, falling back to the cached shell; refresh the cache when online.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
