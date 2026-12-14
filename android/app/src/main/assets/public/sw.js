const CACHE_NAME = 'vendi-giancani-v3';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/xml_portali_viewer.js',
  './data/feed-trovit.xml',
  './data/feed-kyero.xml',
  './data/feed-openimmo.xml',
  './data/sitemap-caasa.xml',
  './data/annunci_portali_sheet.json',
  './data/portali_mondiali_config.json',
  './data/SHEET_ANNUNCI_PORTALI.html',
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
