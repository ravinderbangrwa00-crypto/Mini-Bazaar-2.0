const CACHE_NAME = 'rg-live-store-v46';
const URLS = [
  './',
  './index.html',
  './manifest.json',
  './services/डेटा-सुरक्षित-रखना-और-निकालना.js',
  './services/डेटा-का-बैकअप-और-वापस-लाना.js',
  './services/दुकान-के-पूरे-स्टॉक-का-हिसाब-रखना.js',
  './services/बिल-बनाना-और-भुगतान-का-हिसाब-रखना.js',
  './services/नया-माल-खरीदने-का-रिकॉर्ड-रखना.js',
  './services/ग्राहक-रिटेलर-सप्लायर-की-जानकारी-रखना.js',
  './services/उधार-और-बकाया-पैसों-का-हिसाब-रखना.js',
  './services/सभी-ऑर्डर-का-प्रबंधन-करना.js',
  './services/दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js',
  './services/ऑफर-और-डिस्काउंट-का-प्रबंधन-करना.js',
  './services/बिक्री-और-मुनाफे-का-विश्लेषण-करना.js',
  './services/सिस्टम-की-सुरक्षा-संबंधी-काम-करना.js',
  './services/सिस्टम-की-जाँच-और-गलतियाँ-पहचानना.js',
  './modules/inventory/स्टॉक-प्रबंधन-की-स्क्रीन.js',
  './modules/billing/बिल-बनाने-और-भुगतान-की-स्क्रीन.js',
  './modules/purchases/नया-माल-खरीदने-की-स्क्रीन.js',
  './modules/khata/उधार-खाता-प्रबंधन-की-स्क्रीन.js',
  './modules/orders/ऑर्डर-प्रबंधन-की-स्क्रीन.js',
  './modules/parties/सप्लायर-प्रबंधन-की-स्क्रीन.js',
  './modules/finance/रोजाना-पैसों-का-हिसाब-की-स्क्रीन.js',
  './modules/finance/बिजनेस-और-GST-रिपोर्ट-की-स्क्रीन.js',
  './modules/marketing/ऑफर-और-डिस्काउंट-की-स्क्रीन.js',
  './modules/analytics/बिक्री-और-बिजनेस-विश्लेषण-की-स्क्रीन.js',
  './modules/barcodes/बारकोड-लेबल-प्रबंधन-की-स्क्रीन.js',
  './modules/system/सिस्टम-जाँच-और-सुरक्षा-की-स्क्रीन.js'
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
