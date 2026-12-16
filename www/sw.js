const CACHE_NAME = 'vendi-giancani-v4';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './css/incarico.css',
  './js/app.js',
  './js/incarico/incarico_coach.js',
  './js/incarico/incarico_hub.js',
  './js/incarico/incarico_api.js',
  './js/incarico/incarico_dati.js',
  './js/incarico/incarico_venditori.js',
  './js/incarico/incarico_firma.js',
  './js/incarico/incarico_submit.js',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/logo_giancani.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
