const CACHE_NAME = 'rg-live-store-v43';
const URLS = [
  './',
  './index.html',
  './manifest.json',
  './services/database.js',
  './services/backup-service.js',
  './services/inventory-service.js',
  './services/billing-service.js',
  './services/purchase-service.js',
  './services/people-service.js',
  './services/khata-service.js',
  './services/orders-service.js',
  './services/finance-service.js',
  './modules/inventory/stock-ui.js',
  './modules/billing/pos-ui.js',
  './modules/purchases/purchase-ui.js',
  './modules/khata/khata-ui.js',
  './modules/orders/orders-ui.js',
  './modules/parties/supplier-ui.js',
  './modules/finance/cashbook-ui.js',
  './modules/finance/reports-ui.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(URLS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html')))
  );
});
