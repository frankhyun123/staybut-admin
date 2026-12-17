/* [2026-12-17] 탭 구조: 오늘 · 예약 · 청소 · 정산(settle.js) · 매출. 캘린더는 '오늘'의 '일정 보기'로 엽니다.
   기존 화면 위에 덧씌우는 파일입니다. 이 파일과 shell.css 를 빼면 예전 화면으로 돌아갑니다. */
(function () {
  'use strict';
  var TEN = '00000000-0000-0000-0000-000000000001', DOW = '일월화수목금토';
  var side = document.querySelector('.sidebar'), dash = document.getElementById('view-dashboard'), bk = document.getElementById('view-bookings');
  if (!side || !dash || !bk || typeof renderTodaySummary !== 'function' || typeof renderBookingList !== 'function') return;
  function nav(v) { return side.querySelector('.nav-item[data-view="' + v + '"]'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function add(ds, n) { var d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd_(d); }
  function md(ds) { var d = new Date(ds + 'T00:00:00'); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function until(ds) { var d = new Date(ds + 'T00:00:00'); return (d.getMonth() === new Date().getMonth() ? '' : (d.getMonth() + 1) + '월 ') + d.getDate() + '일까지'; }
  function boss(n) { n = String(n || '').replace(/\s*실장님?$/, '').trim(); return n ? n + ' 실장님' : ''; }

  /* ── 메뉴 ── */
  [['dashboard', '오늘'], ['bookings', '예약'], ['cleaning', '청소'], ['analysis', '매출']].forEach(function (x) {
    var n = nav(x[0]); if (!n) return;
    n.querySelectorAll('.nl-full,.nl-short').forEach(function (e) { e.textContent = x[1]; });
  });
  if (nav('cleaning') && nav('analysis')) nav('analysis').before(nav('cleaning'), nav('settle') || '');
  function go(v) {
    var n = nav(v); if (!n) return; n.click(); scrollTo(0, 0);
  }
  (function cal(n) {   // 캘린더 메뉴는 calendar.js 가 조금 늦게 만듭니다
    if (!nav('calendar') || !document.getElementById('view-calendar')) { if (n < 60) setTimeout(cal, 500, n + 1); return; }
    var sec = document.getElementById('view-calendar');
    new MutationObserver(function () {
      var on = sec.style.display !== 'none'; if (on) nav('dashboard').classList.add('active');
      var h = sec.querySelector('.cl-head h1');
      if (on && h && !sec.querySelector('[data-td-go]')) h.insertAdjacentHTML('beforebegin', '<button type="button" class="td-b" data-td-go="dashboard" style="margin-bottom:8px">‹ 오늘</button>');
      if (h && h.textContent !== '일정') h.textContent = '일정';
    }).observe(sec, { attributes: true, attributeFilter: ['style'], childList: true });
    if (location.hash === '#calendar') nav('calendar').click();
  })(0);
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-td-go]'), b = e.target.closest('[data-td-bk]');
    if (g) go(g.getAttribute('data-td-go')); else if (b) editBooking(b.getAttribute('data-td-bk'));
  });

  /* ── 오늘 ── */
  var det = document.createElement('details'); det.className = 'td-c td-d'; det.innerHTML = '<summary>앞으로 2주, 방이 얼마나 찼는지</summary>';
  var board = document.getElementById('pricing-board'); board.before(det); det.append(board);
  det.addEventListener('toggle', function () { if (det.open && window.__pbChart) window.__pbChart.resize(); });
  function line(k, b) {
    var p = [(b.num_guests || '?') + '명']; if (k === '입실') p.push((b.nights || '?') + '박');
    if (k === '숙박 중') p.push(until(b.checkout_date)); if (b.channels && b.channels.name) p.push(b.channels.name);
    return '<button type="button" class="td-g" data-td-bk="' + esc(b.id) + '"><em>' + k + '</em> ' + esc(p.join(' · ')) + '</button>';
  }
  var run = 0;
  window.renderTodaySummary = async function () {
    var box = document.getElementById('today-summary'), me = ++run; if (!box) return;
    var now = new Date(), t = ymd_(now), hr = now.getHours(), end = add(t, 7);
    dash.querySelector('.page-title').textContent = md(t);
    if (!box.firstChild) box.innerHTML = '<div class="td-c"><div class="td-e" style="border:0">불러오는 중…</div></div>';
    var r;
    try {
      r = await Promise.all([
        db.from('bookings').select('id, room_id, checkin_date, checkout_date, num_guests, nights, source, channels(name)').eq('tenant_id', TEN).neq('booking_status', 'cancelled').lte('checkin_date', end).gte('checkout_date', t),
        db.from('cleaning_tasks').select('id, status, assigned_to, scheduled_date, room_id').eq('tenant_id', TEN).gte('scheduled_date', t).lte('scheduled_date', end).neq('status', 'not_needed'),
        db.from('staff').select('id, name'),
        db.from('ops_logs').select('log_date, time_text, title, status').eq('kind', 'plan').gte('log_date', t).lte('log_date', end).order('log_date'),
        (cachedRooms || []).length ? { data: cachedRooms } : db.from('rooms').select('id, room_number, is_active')
      ]);
    } catch (e) { r = null; }
    if (me !== run) return;
    var bad = !r || r.slice(0, 2).concat(r[4]).some(function (x) { return x.error; });
    if (bad) { box.innerHTML = '<div class="td-c"><div class="td-e" style="border:0">오늘 내용을 불러오지 못했습니다. 새로고침해 주세요.</div></div>'; return; }
    var all = r[0].data || [], cl = r[1].data || [], who = {}, rooms = (r[4].data || []).filter(function (x) { return x.is_active !== false; }).sort(function (a, b) { return String(a.room_number).localeCompare(String(b.room_number), 'en', { numeric: true }); });
    (r[2].data || []).forEach(function (s) { who[s.id] = s.name; });
    var cnt = { o: 0, i: 0, c: 0 };
    var rows = rooms.map(function (rm) {
      var b = all.filter(function (x) { return x.room_id === rm.id; });
      var o = b.filter(function (x) { return x.checkout_date === t && x.checkin_date < t; })[0], i = b.filter(function (x) { return x.checkin_date === t; })[0], s = b.filter(function (x) { return x.checkin_date < t && x.checkout_date > t; })[0];
      var c = cl.filter(function (x) { return x.room_id === rm.id && x.scheduled_date === t; })[0], done = c && c.status === 'completed', fix = s && s.source === 'maintenance';
      if (o) cnt.o++; if (i) cnt.i++; if (c) cnt.c++;
      var tag = fix ? ['수리 중', ''] : s ? ['숙박 중', ''] : c && !c.assigned_to ? ['담당 없음', 'w'] : o && hr < 11 ? ['퇴실 전', ''] : c && !done ? ['청소 전', 'w'] : i ? (hr >= 16 ? ['입실 시간', 'i'] : ['준비 끝', 'g']) : ['빈 방', ''];
      var h = (o ? line('퇴실', o) : '') + (i ? line('입실', i) : '') + (s ? (fix ? '<div class="td-s">' + esc(until(s.checkout_date)) + ' 막아둔 방</div>' : line('숙박 중', s)) : '');
      if (c) h += '<div class="td-s">청소 ' + esc(c.assigned_to ? boss(who[c.assigned_to]) || '담당 있음' : '담당을 정해주세요') + '</div>';
      return '<div class="td-r"><b>' + esc(rm.room_number) + '</b><div>' + (h || '<div class="td-s">오늘 예약 없음</div>') + '</div><span class="td-t ' + tag[1] + '">' + tag[0] + '</span></div>';
    }).join('');
    /* 챙길 일: 담당 없는 청소, 평소보다 2실 이상 덜 찬 날, 일정 */
    var todo = [], none = cl.filter(function (c) { return !c.assigned_to && c.status !== 'completed'; });
    if (none.length) todo.push(['담당 없는 청소 ' + none.length + '건', none.map(function (c) { return c.scheduled_date; }).filter(function (x, k, a) { return a.indexOf(x) === k; }).sort().map(md).join(', '), 'cleaning', '담당 정하기']);
    for (var d = 0; d < 7; d++) {
      var ds = add(t, d), free = rooms.filter(function (rm) { return !all.some(function (x) { return x.room_id === rm.id && x.checkin_date <= ds && x.checkout_date > ds; }); });
      var gap = typeof pbExpect_ === 'function' ? pbExpect_(d) / 100 * rooms.length - (rooms.length - free.length) : 0;
      if (gap >= 2) todo.push([md(ds) + ' 빈 방 ' + free.length + '개', free.map(function (x) { return x.room_number; }).join(' · ') + ' · 평소보다 덜 찼습니다', 'bookings', '예약 보기']);
    }
    (r[3].data || []).filter(function (x) { return x.status !== 'cancelled' && x.status !== 'done'; }).forEach(function (x) { todo.push([x.title, md(x.log_date) + (x.time_text ? ' ' + x.time_text : ''), 'calendar', '일정 보기']); });
    box.innerHTML = '<div class="td-c"><div class="td-h">객실 <span>퇴실 ' + cnt.o + ' · 청소 ' + cnt.c + ' · 입실 ' + cnt.i + '</span></div>' + rows + '</div>' +
      '<div class="td-c"><div class="td-h">챙길 일 <span>앞으로 7일</span><button type="button" class="td-b" data-td-go="calendar">일정 전체</button></div>' +
      (todo.length ? todo.map(function (x) { return '<div class="td-r td-k"><div>' + esc(x[0]) + '<small>' + esc(x[1]) + '</small></div><button type="button" class="td-b" data-td-go="' + x[2] + '">' + x[3] + '</button></div>'; }).join('') : '<div class="td-e">지금 챙길 일이 없습니다.</div>') + '</div>';
  };

  /* ── 예약: 목록은 찾을 때만, 20건씩 ── */
  var idle = true, lim = 20, orig = renderBookingList;
  bk.classList.add('bk-idle'); bk.querySelector('.page-title').textContent = '예약';
  var f = document.createElement('div'); f.className = 'td-c'; f.id = 'bk-find';
  f.innerHTML = '<div class="td-h">예약 찾기</div><div class="bf"></div>';
  document.getElementById('bk-query-card').before(f);
  var bf = f.querySelector('.bf'), q = document.getElementById('bk-search'); q.placeholder = '예약번호, 객실, 채널'; bf.append(q);
  bk.querySelectorAll('.bk-preset').forEach(function (b) { bf.append(b); });
  bf.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-secondary" id="bk-cond" aria-expanded="false">자세한 조건</button>'); bf.append(document.getElementById('open-booking-modal'));
  document.getElementById('open-booking-modal').textContent = '예약 추가';
  function wake() { lim = 20; if (idle) { idle = false; bk.classList.remove('bk-idle'); applyBookingFilters(); } }
  function trim() {
    var rows = document.querySelectorAll('#bookings-tbody tr[data-booking-id]'), m = document.getElementById('bk-more'); if (m) m.remove();
    rows.forEach(function (r, i) { r.style.display = i < lim ? '' : 'none'; });
    if (rows.length > lim) { document.getElementById('bk-list-card').insertAdjacentHTML('beforeend', '<button type="button" id="bk-more">20건 더 보기 · 남은 ' + (rows.length - lim) + '건</button>'); }
  }
  window.renderBookingList = function (b) { if (idle) { window._bookingsList = b || []; return; } orig(b); trim(); };
  function order(all) { if (__bkSort.key === 'checkin_date') __bkSort.dir = all ? 'desc' : 'asc'; }   // 전체·검색은 최근 것부터
  q.addEventListener('input', function () { lim = 20; order(true); if (q.value.trim()) wake(); }, true);
  bf.addEventListener('click', function (e) {
    var p = e.target.closest('.bk-preset'); if (p) { lim = 20; order(p.getAttribute('data-range') === 'all'); wake(); }
    if (e.target.id === 'bk-cond') { var on = bk.classList.toggle('bk-cond'); e.target.setAttribute('aria-expanded', on); if (on) wake(); }
  }, true);
  document.addEventListener('click', function (e) { if (e.target.id === 'bk-more') { lim += 20; trim(); } });
  /* 전체 선택은 화면에 보이는 줄만. 안 보이는 예약이 함께 지워지지 않게 합니다. */
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'bk-selectall') return;
    document.querySelectorAll('#bookings-tbody tr[data-booking-id]').forEach(function (r) { if (r.style.display === 'none') r.querySelector('.bk-row-check').checked = false; });
    updateBookingSelCount();
  });
  var ct = document.querySelector('#view-cleaning .page-title'); if (ct) ct.textContent = '청소';
  if (dash.style.display !== 'none' && typeof db !== 'undefined' && db && document.getElementById('today-summary').firstChild) renderTodaySummary();
})();
