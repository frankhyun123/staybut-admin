/* StayBUT 알림 처리 — [2026-12-18] 알림을 누르면 어드민 상담 탭(해당 대화)이 열린다.
   서버(chat-push)가 보내는 {title, body, url, tag} 를 그대로 보여준다. url 은 우리 사이트 안 주소만 쓴다. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (_) { d = { title: '새 메시지', body: (e.data && e.data.text()) || '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '새 메시지', {
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.tag || 'staybut-chat',
    renotify: true, data: { url: d.url || '/?v=inbox' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var u = (e.notification.data && e.notification.data.url) || '/?v=inbox';
  if (u.charAt(0) !== '/' || u.charAt(1) === '/') u = '/?v=inbox';
  if (u.indexOf('/console.html') === 0) u = '/?v=inbox';
  var full = new URL(u, self.location.origin).href;
  if (new URL(full).origin !== self.location.origin) full = self.location.origin + '/?v=inbox';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cl) {
    for (var i = 0; i < cl.length; i++) {
      if (new URL(cl[i].url).origin === self.location.origin && 'navigate' in cl[i]) return cl[i].navigate(full).then(function (c) { return c && c.focus(); });
    }
    return self.clients.openWindow(full);
  }));
});
