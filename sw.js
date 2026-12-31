// Notificação das 6h e das 22h. O servidor só dá o toque; o texto sai daqui.
importScripts('conselhos.js?v=2');
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('Thomas:', {
    body: conselhoDoDia(), icon: 'icone-192.png', lang: 'pt-BR',
})));
self.addEventListener('notificationclick', e => {
    e.notification.close();
    e.waitUntil(clients.openWindow('index.html'));
});
