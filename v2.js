/* 새 화면은 성수 계정으로 들어왔을 때만 켭니다. 보이는 모양만 바꾸며, 권한은 서버가 그대로 정합니다.
   되돌리기: index.html 에서 v2.css · v2.js 두 줄과 머리말의 staybut.v2 한 줄을 빼면 됩니다. */
(function () {
  if (typeof db === 'undefined' || !db) return;
  var WHO = 'seongsu@staybut.net', H = document.documentElement, on = H.classList.contains('v2'), data = null, at = 0, busy = false;
  function mine(u) { return !!u && String(u.email || '').toLowerCase() === WHO; }
  function set(v) {
    if (v !== on) { on = v; H.classList.toggle('v2', v); }
    try { if (v) localStorage.setItem('staybut.v2', '1'); else localStorage.removeItem('staybut.v2'); } catch (e) {}
    if (v) { today(); board(); }
  }
  db.auth.onAuthStateChange(function (ev, s) { if (s && s.user) set(mine(s.user)); });   // 로그아웃 때는 그대로 두어 로그인 화면까지 이어집니다

  /* 로그인: 화면이 옆으로 밀리며 넘어감 */
  var app0 = window.showApp, split = document.querySelector('.login-split');
  if (typeof app0 === 'function' && split) window.showApp = function (u) {
    set(mine(u));
    var lv = document.getElementById('login-view');
    if (!on || !lv.offsetParent && getComputedStyle(lv).display === 'none' || !document.getElementById('login-password').value) return app0(u);
    split.classList.add('v2in');
    setTimeout(function () { app0(u); split.classList.remove('v2in'); }, 780);
  };

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function p2(n) { return ('0' + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function md(s) { return +s.slice(5, 7) + '/' + +s.slice(8, 10); }
  var ROOMS = ['101', '102', '201', '202', '301'], box = el('div', 'v2x');
  box.id = 'v2-rooms'; var left = 0;
  box.addEventListener('scroll', function (e) { if (box.isConnected && e.target.offsetParent) left = e.target.scrollLeft; }, true);

  async function load() {
    if (busy || Date.now() - at < 20000) return; busy = true;
    try {
      var t = ymd(new Date()), r = await Promise.all([
        db.from('bookings').select('id,checkin_date,checkout_date,num_guests,rooms(room_number),channels(name)').eq('tenant_id', '00000000-0000-0000-0000-000000000001').neq('booking_status', 'cancelled').lte('checkin_date', t).gte('checkout_date', t),
        db.from('cleaning_tasks').select('status,rooms(room_number),staff:assigned_to(name)').eq('scheduled_date', t).neq('status', 'not_needed')
      ]);
      if (!r[0].error && !r[1].error) { data = { t: t, b: r[0].data || [], c: r[1].data || [] }; at = Date.now(); draw(); }
    } catch (e) {} finally { busy = false; }
  }
  function talk(room) {
    var n = document.getElementById('nav-console'); if (!n) return; n.click();
    var q = document.querySelector('#view-inbox .ib-q input'); if (q) { q.value = room; q.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function card(no, k) {
    var t = data.t, h = new Date().getHours(), of = function (x) { return x.rooms && String(x.rooms.room_number) === no; };
    var bs = data.b.filter(of), c = data.c.filter(of)[0], done = c && /^(done|completed)$/.test(c.status);
    var o = bs.filter(function (b) { return b.checkout_date === t && b.checkin_date < t; })[0], i = bs.filter(function (b) { return b.checkin_date === t && b.checkout_date > t; })[0], s = bs.filter(function (b) { return b.checkin_date < t && b.checkout_date > t; })[0];
    var tag = s ? ['숙박 중', ''] : o && h < 12 ? ['오늘 퇴실', 'w'] : c && !done && h < 16 ? ['청소 중', 'w'] : i ? (h < 16 ? [o ? '청소 완료' : '입실 대기', 'g'] : ['오늘 입실', '']) : ['빈 방', 'e'];
    var e = el('article', 'v2-r'), ph = el('div', 'v2-ph'), im = el('img'), b = el('div', 'v2-b'), f = el('div', 'v2-f'), cur = s || i || o;
    e.style.setProperty('--k', k + 2); im.src = '/room-' + no + '.jpg'; im.alt = no + '호 사진'; im.loading = 'lazy';
    ph.append(im, el('span', 'v2-t ' + tag[1], tag[0])); b.append(el('b', '', no + '호'));
    function line(x) { var p = el('p', '', x); p.title = x; b.append(p); }
    function who(x) { return ((x.channels && x.channels.name) || '') + (x.num_guests ? ' · ' + x.num_guests + '명' : ''); }
    if (s) { line('숙박 ' + md(s.checkin_date) + ' ~ ' + md(s.checkout_date)); line(who(s)); }
    if (o) line('퇴실 11시 · ' + who(o)); if (i) line('입실 16시 · ' + who(i));
    if (!cur) line('오늘 예약 없음');
    if (c) line('청소 ' + ((c.staff && c.staff.name) || '담당 미정') + (done ? ' · 완료' : ''));
    if (cur) { var x = el('button', '', '예약'); x.type = 'button'; x.setAttribute('aria-label', no + '호 예약 보기'); x.onclick = function () { editBooking(cur.id); }; f.append(x); }
    var y = el('button', '', '대화'); y.type = 'button'; y.setAttribute('aria-label', no + '호 대화 보기'); y.onclick = function () { talk(no); }; f.append(y);
    e.append(ph, b, f); return e;
  }
  function draw() {
    if (!data) return;
    var h = el('div', 'v2-h', '오늘 객실'), g = el('div', 'v2-g');
    ROOMS.forEach(function (n, k) { g.append(card(n, k)); }); box.replaceChildren(h, g); g.scrollLeft = left;
  }
  var ts = document.getElementById('today-summary'), pb = document.getElementById('pricing-board'), played = false;
  function today() {
    if (!on || !ts) return; var s = ts.querySelector('.dash-strip'); if (!s) return;
    if (s.nextElementSibling !== box) { var x = left, g = box.querySelector('.v2-g'); s.after(box); if (g) g.scrollLeft = x; }
    if (!played) { played = true; H.classList.add('v2play'); [].forEach.call(s.children, function (c, k) { c.style.setProperty('--k', k); }); setTimeout(function () { H.classList.remove('v2play'); }, 1800); }
    load();
  }
  function board() {
    if (!on || !pb || !pb.firstElementChild || pb.querySelector('.v2-d')) return;
    var ch = window.__pbChart; if (!ch || !ch.data) return;
    var ds = ch.data.datasets[0], M = { '#3B82F6': '#17a5c4', '#F59E0B': '#e0a030', '#E24B4A': '#d9574c' };
    ds.backgroundColor = ds.backgroundColor.map(function (c) { return M[c] || c; }); ds.borderRadius = 7; ds.maxBarThickness = 40; ch.update('none');
    [].forEach.call(pb.querySelectorAll('i'), function (i) { if (i.style.backgroundColor === 'rgb(59, 130, 246)') i.style.backgroundColor = '#17a5c4'; });
    var n = ds.data.reduce(function (a, b) { return a + b; }, 0), all = ds.data.length * 5, pc = Math.round(n / all * 100), L = 2 * Math.PI * 70;
    var d = el('div', 'ceo-card v2-d v2x'), o = el('div', 'v2-o'), m = el('div');
    o.innerHTML = '<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="70"/><circle cx="80" cy="80" r="70" stroke-dasharray="' + L * pc / 100 + ' ' + L + '"/></svg>';
    m.append(el('b', '', pc + '%'), '예약됨'); o.append(m); d.append(el('h3', '', '앞으로 2주'), o, el('p', '', '남은 방 ' + (all - n) + '박 · 전체 ' + all + '박')); pb.append(d);
  }
  if (ts) new MutationObserver(today).observe(ts, { childList: true, subtree: true });
  if (pb) new MutationObserver(board).observe(pb, { childList: true });
  if (on) { today(); board(); }
})();
