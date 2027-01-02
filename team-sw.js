/* 스테이벗 팀(team.html) 전용 알림. 어드민 알림(sw.js)과 따로 움직인다. 손님 글은 받지도 보여주지도 않는다. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
function room(v) { return /^(air|book|agd|exp|cms|op|fin)$/.test(v) ? v : ''; }
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(String(d.title || '스테이벗 팀'), { body: String(d.body || '새 연락이 왔어요'), icon: '/staybut-192.png', badge: '/staybut-badge.png', tag: String(d.tag || 'team'), renotify: true, data: { room: room(d.room) } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var k = room(e.notification.data && e.notification.data.room);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cl) {
    for (var i = 0; i < cl.length; i++) if (new URL(cl[i].url).pathname === '/team.html') { cl[i].postMessage({ room: k }); return cl[i].focus(); }
    return self.clients.openWindow('/team.html?dock=1' + (k ? '&room=' + k : '')); // dock: 앱으로 설치해 쓰면 화면 오른쪽에 붙어 열린다
  }));
});
