/* 새 화면은 아래 두 계정(성수·운영대행)에서 켭니다. 위쪽 '화면 바꾸기' 버튼으로 이 기기에서만 바꿔 봅니다. 보이는 모양만 바꾸며, 권한은 서버가 그대로 정합니다.
   되돌리기: index.html 에서 v2.css · v2.js 두 줄과 머리말의 staybut.v2 한 줄을 빼면 됩니다. */
(function () {
  if (typeof db === 'undefined' || !db) return;
  var WHO = ['5b087601-5236-42fc-b293-49d4545dbbe3', 'eef481a7-616b-4490-a12a-199303965da7'], me = null, H = document.documentElement, on = H.classList.contains('v2'), data = null, at = 0, busy = false;
  function may(u) { return !!u && WHO.indexOf(u.id) >= 0; }
  function old(u) { try { return localStorage.getItem('staybut.look.' + u.id) === 'old'; } catch (e) { return false; } }
  function mine(u) { me = may(u) ? u : null; sw(); return !!me && !old(me); }
  /* 화면 바꾸기 버튼: CMS 버튼 바로 앞 */
  var lk = document.createElement('button'); lk.id = 'look-go'; lk.type = 'button'; lk.hidden = true;
  lk.onclick = function () { turn(on ? 'old' : 'new'); };
  /* 운영대행 계정은 해·달 두 버튼: 해 = 이전 화면(라이트), 달 = 바뀐 화면(다크) */
  var two = document.createElement('div'); two.id = 'look-two'; two.hidden = true; two.setAttribute('role', 'group'); two.setAttribute('aria-label', '화면 밝기');
  [['old', '라이트', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/></svg>'], ['new', '다크', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>']].forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = x[2] + '<span>' + x[1] + '</span>'; b.title = x[1]; b.setAttribute('aria-label', x[1]); b.dataset.to = x[0]; b.onclick = function () { if (b.getAttribute('aria-pressed') !== 'true') turn(x[0]); }; two.append(b); });
  function bright() { try { return (localStorage.getItem('staybut.theme') || 'light') === 'light'; } catch (e) { return true; } }
  function turn(to) {
    if (!me) return;
    if (Array.prototype.some.call(document.querySelectorAll('textarea'), function (t) { return t.offsetParent && t.value.trim() && t.value !== t.defaultValue; }) && !confirm('쓰고 있던 글이 지워져요. 화면을 바꿀까요?')) return;
    try { localStorage.setItem('staybut.look.' + me.id, to); if (to === 'new') localStorage.setItem('staybut.v2', '1'); else localStorage.removeItem('staybut.v2'); } catch (e) { return; }
    if (me.id === WHO[1] && to === 'old') try { localStorage.setItem('staybut.theme', 'light'); } catch (e) {}
    location.reload();
  }
  function sw() {
    var b = document.getElementById('cms-go') || document.getElementById('theme-seg'); if (b && lk.nextElementSibling !== b) b.before(lk);
    var op = !!me && me.id === WHO[1]; if (b && two.parentNode !== b.parentNode) b.before(two); two.hidden = !op; H.classList.toggle('look2', op);
    Array.prototype.forEach.call(two.children, function (x) { x.setAttribute('aria-pressed', x.dataset.to === 'new' ? String(!!me && !old(me)) : String(!!me && old(me) && bright())); });
    lk.hidden = !me || op; if (me && !lk.firstChild) { lk.innerHTML = '화면<span> 바꾸기</span>'; lk.setAttribute('aria-label', '화면 바꾸기'); }
  }
  var saleOff = null, bar = document.querySelector('meta[name="theme-color"]');
  /* 새 화면은 어두운 색 하나만 씁니다. 저장된 라이트·다크 선택은 건드리지 않고, 끄면 그 선택으로 돌아갑니다 */
  var stay0 = null;
  function paintBars() {
    var g = { booking: ['#4279dc', '#2b58b3', '#fff'], airbnb: ['#d94a31', '#b0301b', '#fff'], agoda: ['#8259d8', '#643bb2', '#fff'], expedia: ['#f5cd62', '#dfa92f', '#16161b'] };
    Object.keys(g).forEach(function (k) { if (TL_CH[k]) { TL_CH[k].bg = 'linear-gradient(180deg,' + g[k][0] + ',' + g[k][1] + ')'; TL_CH[k].fg = g[k][2]; } });
  }
  var pal0 = window.tlApplyPalette_; if (typeof pal0 === 'function') window.tlApplyPalette_ = function () { pal0(); if (on) paintBars(); };
  function look() {
    var m = 'light'; try { m = localStorage.getItem('staybut.theme') || 'light'; } catch (e) {}
    H.setAttribute('data-theme', on || m === 'dark' || m === 'arcade' ? 'dark' : 'light');
    if (!on && m === 'arcade') H.setAttribute('data-skin', 'arcade'); else H.removeAttribute('data-skin');
    if (on && bar) bar.setAttribute('content', '#1a2b40');
    if (typeof window.tlApplyPalette_ === 'function') window.tlApplyPalette_();
    if (typeof TL_STAY === 'object') { stay0 = stay0 || TL_STAY.dark; TL_STAY.dark = on ? 'linear-gradient(180deg,#24936d,#17714f)' : stay0; }
  }
  window.addEventListener('staybut:theme', function () { if (on) look(); });
  function set(v) {
    if (v !== on) { on = v; H.classList.toggle('v2', v); look(); if (!v && saleOff) saleOff(); }
    try { if (v) localStorage.setItem('staybut.v2', '1'); else localStorage.removeItem('staybut.v2'); } catch (e) {}
    if (v) { today(); sales(); }
  }
  /* 로그인 창은 계정과 상관없이 늘 이 모양(CMS 로그인과 같음). 기기에 저장하지 않고, 로그인하면 계정별 화면으로 돌아갑니다 */
  function door() { if (!on) { on = true; H.classList.add('v2'); look(); } }
  function atDoor() { var v = document.getElementById('login-view'); return !!v && getComputedStyle(v).display !== 'none'; }
  db.auth.onAuthStateChange(function (ev, s) { if (s && s.user) { var v = mine(s.user); if (v || !atDoor()) set(v); } else if (!s) { me = null; sw(); door(); } });   // 로그인 창이 떠 있는 동안에는 바꾸지 않고 showApp 에서 바꿉니다

  /* 로그인 창: 비밀번호 보기 버튼과 맨 아래 회사 표시 */
  (function () {
    var p = document.getElementById('login-password'), v = document.getElementById('login-view'), f = document.getElementById('login-form'); if (!p || !v || !f) return;
    var w = document.createElement('span'), b = document.createElement('button'), t = document.createElement('div'); w.className = 'pw-w'; p.before(w); w.append(p, b); b.type = 'button'; b.className = 'pw-eye';
    function eye(show) { p.type = show ? 'text' : 'password'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>' + (show ? '<path d="M4 4l16 16"/>' : '') + '</svg>'; b.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기'); }
    b.onclick = function () { eye(p.type === 'password'); p.focus(); }; f.addEventListener('submit', function () { eye(false); }); eye(false);
    t.className = 'lg-foot'; t.textContent = '© STAY BUT · 허가된 직원만 이용할 수 있습니다'; v.append(t);
  })();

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
  /* 대화: 상담 탭에서 그 방을 고르고, 지금 손님의 대화가 있으면 바로 엽니다 */
  function find(room) { var q = document.querySelector('#view-inbox .ib-q input'); if (q) { q.value = room; q.dispatchEvent(new Event('input', { bubbles: true })); } chips(); }
  function talk(room, b) {
    var n = document.getElementById('nav-console'); if (!n) return; n.click(); find(room);
    var k = 0, want = b && md(b.checkin_date) + '('; if (!b) return;
    (function go() {
      if (k++ > 24) return;
      var x = [].filter.call(document.querySelectorAll('#view-inbox .ib-i'), function (e) { var t = (e.querySelector('.ib-k') || {}).textContent || ''; return t.indexOf(want) >= 0 && t.indexOf('~ ' + md(b.checkout_date) + '(') > 0 && e.querySelector('.ib-t b').textContent === room + '호'; })[0];
      if (x) x.click(); else setTimeout(go, 250);
    })();
  }
  var ib = el('div', 'v2x'); ib.id = 'v2-ib';
  function now(no) {
    var t = data.t, h = new Date().getHours(), bs = data.b.filter(function (x) { return x.rooms && String(x.rooms.room_number) === no; });
    var o = bs.filter(function (b) { return b.checkout_date === t && b.checkin_date < t; })[0], i = bs.filter(function (b) { return b.checkin_date === t && b.checkout_date > t; })[0], s = bs.filter(function (b) { return b.checkin_date < t && b.checkout_date > t; })[0];
    return { b: s || (o && h < 12 ? o : i || o), t: s ? md(s.checkout_date) + '까지 숙박' : o && h < 12 ? '오늘 퇴실' : i ? '오늘 입실' : '빈 방' };
  }
  function chips() {
    var w = document.querySelector('#view-inbox .ib'); if (!on || !w || !data) return;
    var q = document.querySelector('#view-inbox .ib-q input'), v = q ? q.value.trim() : '';
    if (w.previousElementSibling !== ib) w.before(ib);
    ib.replaceChildren.apply(ib, ROOMS.map(function (no) { var x = now(no), b = el('button', v === no ? 'on' : ''); b.type = 'button'; b.style.setProperty('--ph', 'url(' + location.origin + '/room-' + no + '.jpg)'); b.setAttribute('aria-pressed', String(v === no)); b.append(el('b', '', no + '호'), el('span', '', x.t)); b.onclick = function () { if (v === no) find(''); else if (innerWidth > 768) talk(no, x.b); else find(no); }; return b; }));
  }
  document.addEventListener('input', function (e) { if (on && e.target.closest && e.target.closest('#view-inbox .ib-q')) setTimeout(chips, 0); });
  document.addEventListener('click', function (e) { if (on && e.target.closest && e.target.closest('#nav-console')) setTimeout(function () { chips(); load(); }, 60); });
  /* 예약·청소 표의 방 번호에 객실 사진 */
  function pics(sel) { if (on) [].forEach.call(document.querySelectorAll(sel), function (e) { var n = e.textContent.trim(); if (ROOMS.indexOf(n) >= 0) { e.classList.add('v2-rl'); e.style.setProperty('--ph', 'url(' + location.origin + '/room-' + n + '.jpg)'); } }); }
  function allPics() { pics('#timeline-inner-bk .tl-lab'); pics('.cg>.rm'); }
  [document.getElementById('timeline-inner-bk'), document.getElementById('view-cleaning')].forEach(function (e) { if (e) new MutationObserver(allPics).observe(e, { childList: true, subtree: true }); });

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
    var y = el('button', '', '대화'); y.type = 'button'; y.setAttribute('aria-label', no + '호 대화 보기'); y.onclick = function () { talk(no, now(no).b); }; f.append(y);
    e.append(ph, b, f); return e;
  }
  function draw() {
    if (!data) return;
    var h = el('div', 'v2-h', '객실 현황'), g = el('div', 'v2-g');
    ROOMS.forEach(function (n, k) { g.append(card(n, k)); }); box.replaceChildren(h, g); g.scrollLeft = left; chips();
  }
  var ts = document.getElementById('today-summary'), played = false;
  function today() {
    if (!on || !ts) return; var s = ts.querySelector('.dash-strip'); if (!s) return;
    if (s.nextElementSibling !== box) { var x = left, g = box.querySelector('.v2-g'); s.after(box); if (g) g.scrollLeft = x; }
    if (!played) { played = true; H.classList.add('v2play'); [].forEach.call(s.children, function (c, k) { c.style.setProperty('--k', k); }); setTimeout(function () { H.classList.remove('v2play'); }, 1800); }
    load(); sales();
  }
  /* 매출 요약: CMS 대시보드와 같은 계산(체크인 달 기준 매출, 숙박일 기준 가동률). 예약 표를 읽기만 합니다 */
  var pb = document.getElementById('pricing-board'), sale = el('div', 'v2x'), R = null, MM = null, sAt = 0, sBusy = false; sale.id = 'v2-sales';
  var CC = { booking: '#6f9fff', airbnb: '#ff7f6b', agoda: '#b39bff', expedia: '#ffc35c', direct: '#9fb0bf' }, CN = { booking: '부킹닷컴', airbnb: '에어비앤비', agoda: '아고다', expedia: '익스피디아', direct: '직접 예약' };
  var IC = { won: '<path d="M4 7l4 11 4-11 4 11 4-11M3 12h18"/>', pie: '<path d="M12 4a8 8 0 1 0 8 8h-8z"/><path d="M15 3.5A8 8 0 0 1 20.5 9H15z"/>', tag: '<path d="M4 12V5h7l9 9-7 7z"/><circle cx="8" cy="9" r="1.2"/>' };
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function mon(k) { return +k.slice(5, 7) + '월'; }
  function dn(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; }
  function dk(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function add(p) { for (var i = 1; i < arguments.length; i++) p.append(arguments[i]); return p; }
  async function sales() {
    if (!on || !pb) return;
    if (pb.nextElementSibling !== sale) pb.after(sale);
    if (sBusy || Date.now() - sAt < 3e5) return; sBusy = true;
    try {
      var all = [], k = 0, r;
      do {
        r = await db.from('bookings').select('id,checkin_date,checkout_date,gross_amount,net_amount,source,booking_status,review_status,rooms(room_number),channels(code)').eq('tenant_id', '00000000-0000-0000-0000-000000000001').order('id').range(k, k + 999);
        if (r.error) throw r.error; all = all.concat(r.data); k += 1000;
      } while (r.data.length === 1000);
      var g = await db.from('app_settings').select('value').eq('key', 'revenue_targets').maybeSingle(), tg = {};
      try { tg = JSON.parse(g.data.value) || {}; } catch (e) {}
      R = sum(all, tg); sAt = Date.now(); paint();
    } catch (e) { if (!R) sale.replaceChildren(el('p', 'v2-er', '매출 숫자를 불러오지 못했습니다. 새로고침해 주세요.')); } finally { sBusy = false; }
  }
  function key(b) { return (b.rooms && b.rooms.room_number) + b.checkin_date + b.checkout_date + (+b.gross_amount || 0); }
  function sum(all, tg) {
    var L = all.filter(function (b) { return b.rooms && b.checkin_date && b.checkout_date && b.booking_status !== 'cancelled' && b.review_status !== 'rejected' && b.source !== 'maintenance' && b.source !== 'comp'; });
    var now = new Date(), first = L.reduce(function (a, b) { return b.checkin_date < a ? b.checkin_date : a; }, '9999-12-31'), n = (typeof cachedRooms !== 'undefined' && cachedRooms || []).filter(function (r) { return r.is_active !== false; }).length || ROOMS.length, M = [];
    for (var i = -6; i < 3; i++) {
      var a = ymd(new Date(now.getFullYear(), now.getMonth() + i, 1)), z = ymd(new Date(now.getFullYear(), now.getMonth() + i + 1, 1)), f = a > first ? a : first;
      M.push({ mm: a.slice(0, 7), a: dn(a), z: dn(z), from: f, cap: Math.max(0, dn(z) - dn(f)) * n, gross: 0, net: 0, count: 0, nights: 0, set: {}, rev: 0, on: {}, ch: {}, fe: {}, rm: {}, target: +tg[a.slice(0, 7)] || 0 });
    }
    L.forEach(function (b) {
      var ci = dn(b.checkin_date), co = dn(b.checkout_date), gr = +b.gross_amount || 0, m = M.filter(function (x) { return x.mm === b.checkin_date.slice(0, 7); })[0], no = b.rooms.room_number;
      if (m) { var c = (b.channels && b.channels.code) || 'direct', q = m.rm[no] = m.rm[no] || [0, 0]; m.gross += gr; m.net += b.net_amount == null ? gr : +b.net_amount; m.count++; m.nights += co - ci; m.ch[c] = (m.ch[c] || 0) + gr; m.fe[c] = (m.fe[c] || 0) + (b.net_amount == null ? 0 : gr - b.net_amount); q[0] += gr; q[1] += co - ci; }
      M.forEach(function (x) { for (var d = Math.max(ci, x.a); d < Math.min(co, x.z); d++) { x.set[no + d] = 1; x.rev += gr / (co - ci); var o = x.on[no] = x.on[no] || [{}, 0, 0, 0, 0], we = (d + 4) % 7 > 4 ? 3 : 1; o[0][d] = 1; o[we] += gr / (co - ci); o[we + 1]++; } });
    });
    M.forEach(function (x) { x.sold = Object.keys(x.set).length; });
    fix = all.filter(function (b) { return b.source === 'maintenance' || b.source === 'comp'; }).map(key);
    return { month: ymd(now).slice(0, 7), L: M.filter(function (x) { return x.count; }) };
  }
  function paint() { draw2(sale, false); draw2(an, true); }
  function draw2(to, full) {
    if (!R || !R.L.length || full && !document.getElementById('analysis-sheet')) return;
    var L = R.L, ix = L.findIndex(function (x) { return x.mm === (full ? AM : MM || R.month); }); if (ix < 0) { if (full) return; ix = L.length - 1; }
    var M = L[ix], P = L[ix - 1], fut = M.mm > R.month, cmp = !fut && P && /-01$/.test(P.from), oc = M.cap ? Math.round(M.sold / M.cap * 100) : 0;
    function vs(v) { return add(el('p', '', mon(P.mm) + '보다 '), el('b', v >= 0 ? 'up' : 'dn', (v >= 0 ? '+' : '') + v + '%')); }
    function tx(a, b) { return add(el('p', '', a), el('b', '', b)); }
    var k3 = el('div', 'v2-k');
    [['won', fut ? '지금까지 잡힌 매출' : '매출', num(M.gross), M.target ? tx('목표 ' + num(M.target / 1e4) + '만원의 ', Math.round(M.gross / M.target * 100) + '%') : cmp ? vs(Math.round((M.gross / P.gross - 1) * 100)) : tx('예약 ', M.count + '건')],
     ['pie', '수수료 뺀 금액', num(M.net), tx('채널 수수료 ', num(M.gross - M.net) + '원')],
     ['tag', '1박 평균', M.nights ? num(M.gross / M.nights) : '-', cmp && M.nights && P.nights ? vs(Math.round((M.gross / M.nights / (P.gross / P.nights) - 1) * 100)) : tx('예약 ', M.count + '건')]
    ].forEach(function (x) { var t = el('div', 't'), v = el('strong', '', x[2]); t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[x[0]] + '</svg>'; t.append(x[1]); v.append(el('small', '', '원')); k3.append(add(el('div', 'v2-c'), t, v, x[3])); });

    var mx = Math.max.apply(null, L.map(function (x) { return x.gross; })) || 1, bs = el('div', 'v2-bs'), bst = L.filter(function (x) { return x.mm <= R.month; }).sort(function (a, b) { return b.gross - a.gross; })[0];
    var h = add(el('header'), add(el('h3', '', '월별 매출'), el('small', '', '만원, 체크인 기준')), add(el('span', 'lg'), el('i'), '매출', el('i', 'p'), '예약된 금액')); if (bst) h.append(el('span', 'pk', '가장 높은 달 ' + mon(bst.mm)));
    L.forEach(function (x) { var b = el('button', (x.mm > R.month ? 'p' : '') + (x === M ? ' on' : '')), g = el('i'); b.type = 'button'; b.setAttribute('aria-pressed', String(x === M)); b.setAttribute('aria-label', mon(x.mm) + ' ' + num(x.gross) + '원 보기'); g.style.height = (x.gross / mx * 100).toFixed(1) + '%'; b.append(add(el('span', 'z'), el('b', '', num(x.gross / 1e4)), g), el('span', '', mon(x.mm))); b.onclick = function () { if (full) sheetSetView(x.mm); else { MM = x.mm; paint(); } }; bs.append(b); });
    var c1 = add(el('section', 'v2-c'), h, bs); if (!/-01$/.test(L[0].from)) c1.append(el('p', 'fn', mon(L[0].mm) + '은 ' + md(L[0].from) + '부터의 기록입니다.'));

    var C = 2 * Math.PI * 42, o = el('div', 'v2-o'), m = el('div'), dl = el('div', 'v2-l');
    o.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="42" stroke-dasharray="' + oc / 100 * C + ' 400"/></svg>';
    add(o, add(m, el('b', '', oc + '%'), M.cap + '박 중 ' + M.sold + '박'));
    Object.keys(M.ch).filter(function (c) { return M.ch[c] > 0; }).sort(function (a, b) { return M.ch[b] - M.ch[a]; }).forEach(function (c) { var d = el('i'); d.style.background = CC[c] || CC.direct; add(dl, add(el('div'), d, el('span', '', CN[c] || '기타'), el('b', '', num(M.ch[c]) + '원'), el('em', '', Math.round(M.ch[c] / M.gross * 100) + '%'))); });
    var c2 = add(el('section', 'v2-c'), add(el('header'), add(el('h3', '', '가동률'), el('small', '', mon(M.mm)))), o, dl);

    var rx = Math.max.apply(null, ROOMS.map(function (n) { return (M.rm[n] || [0])[0]; }).concat([1])), tb = el('table'), tr = el('tr'); ['객실', '', '매출', '박수', '1박 평균'].forEach(function (x) { tr.append(el('th', '', x)); }); tb.append(tr);
    ROOMS.forEach(function (n) { var x = M.rm[n] || [0, 0], hb = el('div', 'hb'), i = el('i'); i.style.width = x[0] / rx * 100 + '%'; hb.append(i); tb.append(add(el('tr'), el('td', '', n + '호'), add(el('td'), hb), el('td', '', num(x[0]) + '원'), el('td', '', x[1] + '박'), el('td', '', x[1] ? num(x[0] / x[1]) + '원' : '-'))); });
    var c3 = add(el('section', 'v2-c v2-tb'), add(el('header'), add(el('h3', '', '객실별 매출'), el('small', '', mon(M.mm)))), tb);
    var days = M.z - dn(M.from), roc = el('div', 'v2-oc'), cf = el('div', 'v2-cf'), mm = el('div', 'v2-m');
    if (full) {
      ROOMS.forEach(function (n) { var x = M.on[n] || [{}, 0, 0, 0, 0], nn = Object.keys(x[0]).length, pc = days > 0 ? Math.round(nn / days * 100) : 0, z = el('div', 'z'), i = el('i'); i.style.height = pc + '%'; z.append(i, el('b', '', pc + '%')); function w(v) { return x[v + 1] ? (x[v] / x[v + 1] / 1e4).toFixed(1) + '만' : '-'; } roc.append(add(el('div'), z, el('span', 'n', n + '호'), nn + '/' + days + '박', el('br'), '평일 ' + w(1), el('br'), '주말 ' + w(3))); });
      var cm = Math.max.apply(null, Object.keys(M.ch).map(function (c) { return M.ch[c]; }).concat([1]));
      Object.keys(M.ch).filter(function (c) { return M.ch[c] > 0; }).sort(function (a, b) { return M.ch[b] - M.ch[a]; }).forEach(function (c) { var g = M.ch[c], f = M.fe[c] || 0, hb = el('div', 'hb'), i = el('i'), j = el('i'); i.style.width = (g - f) / cm * 100 + '%'; j.style.width = f / cm * 100 + '%'; hb.append(i, j); cf.append(add(el('div'), add(el('div', 'r'), el('span', '', CN[c] || '기타'), el('b', '', num(g) + '원')), hb, el('div', 's', '받는 돈 ' + num(g - f) + '원, 수수료 ' + num(f) + '원 (' + (f / g * 100).toFixed(1) + '%)'))); });
      [['예약 건수', M.count, '건'], ['판매된 숙박', M.sold, '박'], ['빈 숙박', M.cap - M.sold, '박'], ['객실당 하루 매출', M.cap ? num(M.rev / M.cap) : '-', '원']].forEach(function (x) { mm.append(add(el('div', 'v2-c'), el('p', '', x[0]), add(el('strong', '', x[1]), el('small', '', x[2])))); });
      var lg = add(el('span', 'lg'), el('i'), '받는 돈', el('i', 'fe'), '수수료');
      to.replaceChildren(k3, mm, add(el('div', 'v2-2'), c1, c2), add(el('div', 'v2-2 e'), add(el('section', 'v2-c'), add(el('header'), add(el('h3', '', '객실별 가동률'), el('small', '', mon(M.mm) + ', 주말은 금·토'))), roc), add(el('section', 'v2-c'), add(el('header'), add(el('h3', '', '채널별 실적'), el('small', '', mon(M.mm))), lg), cf)), c3);
      return;
    }
    to.replaceChildren(el('div', 'v2-h', (M.mm.slice(0, 4) !== R.month.slice(0, 4) ? M.mm.slice(0, 4) + '년 ' : '') + mon(M.mm) + ' 매출'), k3, add(el('div', 'v2-2'), c1, c2), c3);
  }
  /* 매출 탭: 월 전체·체크인 기준일 때 위에 같은 요약을 얹고, 아래 상세는 펼쳐 둡니다 */
  var an = el('div', 'v2x'), AM = null, fix = [], rs0 = window.renderSheet, ex0 = window.sheetExportImage; an.id = 'v2-an';
  function ck() { var s = document.querySelectorAll('#analysis-sheet select'); return [].some.call(s, function (x) { return x.value === 'checkin_date'; }); }
  function dash(f) { return function (x) { return f(x) ? '#c9a59c' : '#ff7a5c'; }; }
  function after() {
    var h = document.getElementById('analysis-sheet'); if (!h || !h.querySelector('.as-shell')) return;
    AM = __sheetView; h.classList.toggle('v2m', AM !== 'all' && __sheetWeek === 'all' && ck() && !!R && R.L.some(function (x) { return x.mm === AM; }));
    h.querySelector('.as-shell').before(an); draw2(an, true);
    var keep = R ? R.L.length : 9;
    [].forEach.call(h.querySelectorAll('.as-more .as-c'), function (c) {
      var t = (c.querySelector('.as-ct') || {}).textContent || ''; if (t === '취소 현황') c.classList.add('v2w'); if (t === '국적 분포') c.classList.add('v2w'); if (t === '월별 추이' && h.classList.contains('v2m')) c.classList.add('as-hide');
      if (t === '취소 현황') [].forEach.call(c.querySelectorAll('div[style*="gap:14px"]'), function (w) { w.classList.add('v2t'); [].forEach.call(w.children, function (x, k) { if (k >= keep) x.classList.add('as-hide'); }); });   // 예약이 거의 없는 먼 달은 그래프에서 뺍니다
    });
    if (h.classList.contains('v2m')) { var ft = h.querySelectorAll('.as-shell>.as-cards>.as-c .as-ct')[1]; if (ft) ft.textContent = '채널별 상세'; }
    [].forEach.call(h.querySelectorAll('.as-c'), function (c) {   // 객실별 판매율은 위 그래프와 겹쳐 하한선 표만 남깁니다
      var t = c.querySelector('.as-ct'), sc = c.querySelector('.as-sec'); if (!h.classList.contains('v2m') || !t || t.textContent.indexOf('객실별') || !sc) return;
      while (sc.previousElementSibling && !sc.previousElementSibling.classList.contains('as-ch')) sc.previousElementSibling.remove();
      t.textContent = '객단가 하한선'; sc.remove(); c.lastElementChild.remove(); });
  }
  /* 그래프는 만들어지기 직전에 색만 바꾸고, 예약이 거의 없는 먼 달은 뺍니다 */
  function tint(id, g) {
    var keep = R ? R.L.length : 9, mo = /^(asGross|asBook|asNights)$/.test(id), sc = (g.options && g.options.scales) || {};
    function m(x) { return x === '#d6d3cd' || x === '#a8a39a' ? '#8b6058' : '#ee5637'; }
    if (mo) g.data.labels = g.data.labels.slice(0, keep);
    g.data.datasets.forEach(function (d) {
      if (mo) d.data = d.data.slice(0, keep);
      if (g.type === 'bar') d.backgroundColor = Array.isArray(d.backgroundColor) ? d.backgroundColor.map(m) : '#ee5637';
      if (g.type === 'line') { d.borderColor = d.pointBackgroundColor = d.pointBorderColor = '#ff7a5c'; d.backgroundColor = 'rgba(255,90,58,.14)'; if (d.segment) d.segment.borderColor = dash(d.segment.borderDash); }
    });
    Object.keys(sc).forEach(function (k) { var q = sc[k]; q.ticks = Object.assign({}, q.ticks, { color: '#d0d8e1' }); if (!q.grid || q.grid.display !== false) q.grid = Object.assign({}, q.grid, { color: 'rgba(255,255,255,.1)' }); });
  }
  if (typeof rs0 === 'function') {
    window.renderSheet = function () {
      if (!on) return rs0.apply(this, arguments);
      window.__asMore = true;
      if (fix.length && __sheetRows) __sheetRows = __sheetRows.filter(function (b) { return fix.indexOf(key(b)) < 0; });   // 점검·무료 숙박은 CMS처럼 뺍니다
      var C0 = window.Chart; if (C0) window.Chart = function (e, g) { try { tint(e.id, g); } catch (x) {} return new C0(e, g); };
      try { rs0.apply(this, arguments); } finally { window.Chart = C0; }
      after();
      if (!R) sales().then(function () { if (R && on) window.renderSheet(); });
    };
    saleOff = function () { an.remove(); var h = document.getElementById('analysis-sheet'); if (h) h.classList.remove('v2m'); window.__asMore = false; };
  }
  if (typeof ex0 === 'function') window.sheetExportImage = function (btn) {   // 저장하는 그림도 같은 바탕색으로
    var h = document.getElementById('analysis-sheet'); if (!on || !h) return ex0(btn);
    h.style.background = '#1c2836'; h.style.padding = '20px'; ex0(btn);
    var n = 0, t = setInterval(function () { if (n++ > 100 || !btn || !btn.disabled) { clearInterval(t); h.style.background = h.style.padding = ''; } }, 300);
  };
  if (ts) new MutationObserver(today).observe(ts, { childList: true, subtree: true });
  if (on) { look(); today(); sales(); }
})();
