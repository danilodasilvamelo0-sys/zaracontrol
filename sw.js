// Notificação do conselho do dia. O servidor só dá o toque; o texto sai daqui.
importScripts('conselhos.js');
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('Conselho do Thomas para amanhã', {
    body: conselhoDoDia(), icon: 'icone-192.png', tag: 'conselho', lang: 'pt-BR',
})));
self.addEventListener('notificationclick', e => {
    e.notification.close();
    e.waitUntil(clients.openWindow('index.html'));
});
