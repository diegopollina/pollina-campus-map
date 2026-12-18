const CACHE_NAME = 'mappa-campus-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './dijkstra.js',
  './mappa.svg',
  './locali.json',
  './grafo.json',
  './manifest.webmanifest',
  './icons/android-chrome-192x192.png',
  './icons/android-chrome-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS_TO_CACHE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const chiavi = await caches.keys();
    await Promise.all(
      chiavi
        .filter((chiave) => chiave !== CACHE_NAME)
        .map((chiave) => caches.delete(chiave))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const rispostaInCache = await cache.match(event.request);
    if (rispostaInCache) {
      return rispostaInCache;
    }

    try {
      const rispostaRete = await fetch(event.request);
      if (rispostaRete.ok) {
        cache.put(event.request, rispostaRete.clone());
      }
      return rispostaRete;
    } catch (errore) {
      return cache.match('./index.html');
    }
  })());
});