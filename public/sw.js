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
// Toucher un rappel ouvre la page concernée.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(`./#/${event.notification.data ?? ''}`, self.registration.scope).href;
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    if (open) { await open.navigate(url).catch(() => {}); return open.focus(); }
    return self.clients.openWindow(url);
  })());
});
// Rappel envoyé par le serveur, même quand ALVA est fermée.
self.addEventListener('push', (event) => {
  let r = {};
  try { r = event.data.json(); } catch { /* message vide */ }
  event.waitUntil(self.registration.showNotification('ALVA', { body: r.body ?? 'Tu as un rappel.', tag: r.tag, icon: './icon-192.png', data: r.page }));
});
