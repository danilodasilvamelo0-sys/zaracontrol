/* A página Diárias foi removida. Este arquivo só desinstala o service worker dela dos aparelhos que já a abriram. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('diarias-')).map(k => caches.delete(k)))).then(() => self.registration.unregister())
));
