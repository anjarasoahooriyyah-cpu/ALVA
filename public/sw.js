// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
const CACHE = 'alva-v1';
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const html = await (await fetch('./', { cache: 'reload' })).text();
    const assets = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
    await cache.addAll(['./', ...assets]);
    for (const css of assets.filter((a) => a.endsWith('.css'))) {
      const text = await (await fetch(css)).text();
      const fonts = [...text.matchAll(/url\((?:\.\/)?([^)"']+\.woff2)\)/g)].map((m) => new URL(m[1], new URL(css, self.registration.scope)).href);
      await cache.addAll(fonts);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      if (cached) return cached;
      throw error;
    }
  })());
});
