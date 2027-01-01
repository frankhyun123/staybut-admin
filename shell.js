/* [2026-12-17] 4개 탭 구조: 오늘 · 예약 · 매출 · 청소. 캘린더는 '오늘'의 '일정' 버튼으로 엽니다.
   기존 화면 위에 덧씌우는 파일입니다. 이 파일과 shell.css 를 빼면 예전 화면으로 돌아갑니다. */
(function () {
  'use strict';
  var side = document.querySelector('.sidebar'), dash = document.getElementById('view-dashboard'), bk = document.getElementById('view-bookings');
  if (!side || !dash || !bk || typeof renderBookingList !== 'function') return;
  function nav(v) { return side.querySelector('.nav-item[data-view="' + v + '"]'); }

  /* ── 메뉴 ── */
  var HOME = '현황';
  [['dashboard', HOME], ['bookings', '예약'], ['cleaning', '청소'], ['analysis', '매출']].forEach(function (x) {
    var n = nav(x[0]); if (!n) return;
    n.querySelectorAll('.nl-full,.nl-short').forEach(function (e) { e.textContent = x[1]; });
  });
  if (nav('cleaning') && nav('analysis')) nav('analysis').after(nav('cleaning'));   // 오늘 · 예약 · 매출 · 청소
  // 첫 화면 제목: 이름과 오늘 날짜 (한국 시간). 켜 둔 채 자정이 지나도 바뀝니다
  (function day() {
    var t = dash.querySelector('.page-title'), d = new Date(Date.now() + 324e5), x = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' (' + '일월화수목금토'[d.getUTCDay()] + ')';
    if (t && t.dataset.day !== x) {
      t.dataset.day = x; var o = t.querySelector('.hd-day');
      if (!o) { o = document.createElement('span'); o.className = 'hd-day'; t.firstChild.nodeValue = HOME; t.firstChild.after(o); }
      o.textContent = x;
    }
    setTimeout(day, 30000);
  })();
  function go(v) {
    var n = nav(v); if (!n) return; n.click(); scrollTo(0, 0);
  }
  (function cal(n) {   // 캘린더 메뉴는 calendar.js 가 조금 늦게 만듭니다
    if (!nav('calendar') || !document.getElementById('view-calendar')) { if (n < 60) setTimeout(cal, 500, n + 1); return; }
    var sec = document.getElementById('view-calendar');
    new MutationObserver(function () {
      var on = sec.style.display !== 'none'; if (on) nav('dashboard').classList.add('active');
      var h = sec.querySelector('.cl-head h1');
      if (on && h && !sec.querySelector('[data-td-go]')) h.insertAdjacentHTML('beforebegin', '<button type="button" class="td-b" data-td-go="dashboard" style="margin-bottom:8px">‹ ' + HOME + '</button>');
      if (h && h.textContent !== '일정') h.textContent = '일정';
    }).observe(sec, { attributes: true, attributeFilter: ['style'], childList: true });
    if (location.hash === '#calendar') nav('calendar').click();
  })(0);
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-td-go]');
    if (g) go(g.getAttribute('data-td-go'));
  });

  /* ── 오늘: 예전 화면 그대로. 일정으로 가는 버튼만 둡니다 ── */
  document.getElementById('ops-refresh-btn').insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-secondary" data-td-go="calendar">일정</button>');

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

  /* ── 자동 갱신: 새로고침 버튼 대신 화면을 조용히 다시 읽습니다 ──
     오늘 30초(기존), 청소 1분, 예약 5분. 다른 앱에 갔다 돌아오면 바로. 창을 열었거나 입력·선택 중이면 쉽니다. */
  var today0 = window.renderTodaySummary;
  window.renderTodaySummary = async function () {   // 뒤에서 그린 뒤 바꿔 끼워, 깜빡임과 필터 초기화가 없게
    var box = document.getElementById('today-summary'); if (!box || !box.querySelector('#today-guest-segs')) return today0();
    var on = [].slice.call(box.querySelectorAll('#today-guest-segs button')).filter(function (b) { return b.style.fontWeight === '650'; })[0], f = on && on.dataset.f;
    var tmp = document.createElement('div'); tmp.id = 'today-summary'; tmp.style.display = 'none'; box.before(tmp);
    try { var p = today0(); tmp.removeAttribute('id'); await p; box.innerHTML = tmp.innerHTML; } finally { tmp.remove(); }
    if (f && box.querySelector('#today-guest-segs')) todayGuestFilter(f);
  };
  function shown(id) { var e = document.getElementById(id); return e && e.offsetParent !== null; }
  function busy() {
    var a = document.activeElement;
    return document.hidden || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.offsetParent) || document.querySelector('.cp-bg, .bk-row-check:checked') ||
      [].some.call(document.querySelectorAll('.modal-backdrop'), function (m) { return getComputedStyle(m).display !== 'none'; });
  }
  async function keep(sel, fn) {   // 옆으로 밀어둔 위치 유지
    var e = document.querySelector(sel), x = e && e.scrollLeft; window.__quiet = true;
    try { await fn(); } finally { window.__quiet = false; }
    e = document.querySelector(sel); if (e && x) e.scrollLeft = x;
  }
  var last = { c: Date.now(), b: Date.now() };
  function tick(back) {
    if (busy() || typeof db === 'undefined' || !db) return;
    var n = Date.now();
    if (shown('view-cleaning') && n - last.c > (back ? 5000 : 58000)) { last.c = n; keep('.cg-w', loadCleaning); }
    if (shown('view-bookings') && n - last.b > (back ? 30000 : 298000)) { last.b = n; keep('#timeline-wrap-bk', loadBookings); }
    if (back && shown('view-dashboard')) loadDashboard();
  }
  setInterval(tick, 15000, false);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(true); });
})();

/* [2026-12-18] 메뉴 위 글자 로고 + 메뉴 접기 (PC) */
(function () {
  var b = document.querySelector('.sidebar-brand'), sh = document.querySelector('.app-shell'); if (!b || !sh) return;
  b.innerHTML = '<a class="sb-logo" href="/" aria-label="StayBUT 어드민 처음으로">Stay<b>BUT</b></a>' +
    '<button type="button" class="sb-fold" aria-label="메뉴 접기" aria-expanded="true"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7.5 3.5v13" stroke="currentColor" stroke-width="1.6"/></svg></button>';
  var f = b.querySelector('.sb-fold');
  function set(m) { sh.classList.toggle('sb-mini', m); f.setAttribute('aria-expanded', !m); f.setAttribute('aria-label', m ? '메뉴 펼치기' : '메뉴 접기'); try { localStorage.setItem('staybut.sidebar', m ? 'mini' : ''); } catch (e) {} }
  var saved = ''; try { saved = localStorage.getItem('staybut.sidebar') || ''; } catch (e) {}
  set(saved === 'mini');
  f.addEventListener('click', function () { set(!sh.classList.contains('sb-mini')); });
  side_titles();
  function side_titles() { document.querySelectorAll('.sidebar .nav-item').forEach(function (n) { if (!n.title) n.title = n.textContent.trim(); }); }
})();
