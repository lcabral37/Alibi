// Offline support: every file the game needs is cached on install.
const CACHE = 'alibi-v13'; // bump when the file list changes
const FILES = [
  './',
  './index.html',
  './style.css',
  './js/app.js',
  './js/logic.js',
  './js/avatars.js', './js/art.js', './js/themes.js', './js/builder.js', './js/deduce.js', './js/build-worker.js', './daily.html',
  './puzzles.json',
  './daily.json',
  './days.json',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first, so a new version shows up straight away when online; the
// cache answers when offline (or when the network takes too long).
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? './' : req;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(req).then((res) => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    try {
      const res = await Promise.race([network, timeout]);
      if (res) return res;
    } catch { /* offline */ }
    const cached = await cache.match(key, { ignoreSearch: true });
    return cached || network;
  })());
});
