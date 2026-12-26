
const CACHE_NAME = 'abbasy-shell-v1';
const APP_ASSETS = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_ASSETS);
    try {
      const response = await fetch(
        'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
        { mode: 'cors' }
      );
      if (response.ok) {
        await cache.put(
          'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
          response
        );
      }
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith('abbasy-shell-') && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });

      if (cached) {
        fetch(request)
          .then(r => {
            if (r.ok) cache.put(request, r.clone());
          })
          .catch(() => {});
        return cached;
      }

      try {
        return await fetch(request);
      } catch (_) {
        return (await cache.match('./index.html')) || Response.error();
      }
    })());
  } else if (
    url.hostname === 'cdn.jsdelivr.net' &&
    url.pathname.includes('/@supabase/supabase-js')
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch (_) {
        return Response.error();
      }
    })());
  }
});
