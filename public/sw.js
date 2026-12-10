// Service Worker для SchoolApp — офлайн-режим
const CACHE_NAME = 'schoolapp-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

// Кэшируемые API эндпоинты (читальные запросы)
const API_CACHE_PATTERNS = [
  '/api/auth/me',
  '/api/chats',
  '/api/classes',
  '/api/schools',
  '/api/schedule',
  '/api/grades',
  '/api/homework',
  '/api/notifications',
  '/api/payments',
  '/api/absences',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).catch((err) => {
      console.warn('SW install cache warning:', err);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Стратегия: Network-first для API, с fallback на кэш
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Пропускаем не-GET запросы и запросы к другим источникам
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // API запросы — network-first с fallback на кэш
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Кэшируем успешные GET запросы к API
          if (response.ok && API_CACHE_PATTERNS.some(p => url.pathname.startsWith(p))) {
            const cloned = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, cloned);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return new Response(
              JSON.stringify({ error: 'Нет соединения. Данные недоступны офлайн.', offline: true }),
              { status: 503, headers: { 'Content-Type': 'application/json' } }
            );
          });
        })
    );
    return;
  }

  // Статические ресурсы — cache-first
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && STATIC_ASSETS.includes(url.pathname)) {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, cloned);
          });
        }
        return response;
      }).catch(() => {
        return cached || new Response('Офлайн-режим: ресурс недоступен', { status: 503 });
      });
    })
  );
});

// Обработка сообщений от клиента
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
