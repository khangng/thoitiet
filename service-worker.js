// Service Worker — Thời tiết Việt Nam
const CACHE = 'vn-weather-v3';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (e.request.method !== 'GET') return;

  const isData = /open-meteo\.com|rainviewer\.com|api\.windy\.com|air-quality-api|bigdatacloud/.test(url);
  const isTile = /tile\.openstreetmap\.org|tilecache\.rainviewer|openweathermap\.org\/map|windy/.test(url);

  if (isData) {
    // Dữ liệu thời tiết: luôn ưu tiên mạng, fallback cache khi offline
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        return r;
      }).catch(() => caches.match(e.request))
    );
  } else if (isTile) {
    // Tile bản đồ/ảnh: cache-first cho nhanh
    e.respondWith(
      caches.match(e.request).then(c => c || fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(cc => cc.put(e.request, copy)).catch(()=>{});
        return r;
      }).catch(()=>c))
    );
  } else {
    // App shell: thử mạng trước để luôn có bản mới, fallback cache khi offline
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        return r;
      }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
    );
  }
});
