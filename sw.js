// Service Worker - Gelişmiş Cache ve Sürüm Yönetimi
const CACHE_NAME = 'mayar-v5'; // VERSİYONU ARTIRDIK (v3 -> v4)
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
];

// 1. Kurulum: Yeni önbelleği oluştur ve hemen devreye gir
self.addEventListener('install', event => {
  self.skipWaiting(); // Yeni service worker'ın beklemeden aktif olmasını sağla
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(urlsToCache);
    })
  );
});

// 2. Aktivasyon: Tüm eski önbellekleri acımasızca temizle
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Eski önbellek silindi:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim()) // Kontrolü hemen devral
  );
});

// 3. Fetch: İstekleri yakala (Network First - Önce Ağa Bak)
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  
  const url = new URL(event.request.url);
  
  // API ve dış istekleri asla önbelleğe alma
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/storage-img/') || url.origin !== location.origin) {
    return;
  }

  // ÖNEMLİ: Network First (Önce internetten çek, internet yoksa cache'ten ver)
  event.respondWith(
    fetch(event.request)
      .then(fetchRes => {
        // İnternetten başarılı gelirse cache'i güncelle
        if (fetchRes.status === 200) {
          const clone = fetchRes.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return fetchRes;
      })
      .catch(() => {
        // İnternet yoksa cache'ten dön
        return caches.match(event.request).then(response => {
          if (response) return response;
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
        });
      })
  );
});
