/* STAY BUT admin — 캘린더(운영 일정·이력) 탭
   index.html 맨 아래 arcade.js 다음 줄에 <script src="/calendar.js?v=20261214"></script> 한 줄만 추가하면 동작.
   데이터: public.ops_logs (Supabase, 전역 db 클라이언트 사용) */
(function () {
  'use strict';
  var HIDE = ['#nav-console', '#nav-cleaning-photos', '.sidebar [data-view="goals"]'];
  var CAT = {
    '업체 방문·수리': '#151B26', '수리·시설': '#151B26',
    '청소': '#6B7280', '세탁': '#6B7280', '이불·비품 정리': '#6B7280',
    '정산·행정': '#C4C8CE', '근무': '#C4C8CE', '접대·식대': '#C4C8CE', '기타': '#D1D5DB',
    '비품 구매': '#2563EB'
  };
  var ICON = 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 13v3l2 1';
  var S = { ym: null, sel: null, rows: [], tab: 'plan', cat: 'plan', form: false };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ds(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKST() { var d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return n == null ? '' : Number(n).toLocaleString('ko-KR') + '원'; }

  function css() {
    if (document.getElementById('cal-css')) return;
    var st = document.createElement('style'); st.id = 'cal-css';
    st.textContent = [
      HIDE.join(',') + '{display:none!important}',
      '#view-calendar{--cl-line:rgba(127,127,127,.22);--cl-soft:rgba(127,127,127,.07);--cl-mute:rgba(127,127,127,.95);--cl-acc:#2563EB}',
      '#view-calendar .cl-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin:0 0 10px}',
      '#view-calendar h1{margin:0;font-size:22px;font-weight:700}',
      '#view-calendar .cl-sub{font-size:13px;color:var(--cl-mute);margin-top:4px}',
      '#view-calendar .cl-nav{display:flex;align-items:center;gap:6px}',
      '#view-calendar .cl-btn{border:1px solid var(--cl-line);background:transparent;color:inherit;border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}',
      '#view-calendar .cl-btn.pri{background:#151B26;color:#fff;border-color:#151B26}',
      '#view-calendar .cl-ym{font-weight:700;font-size:16px;min-width:110px;text-align:center}',
      '#view-calendar .cl-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}',
      '#view-calendar .cl-chip{border:1px solid var(--cl-line);border-radius:999px;padding:5px 11px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;background:transparent;color:inherit}',
      '#view-calendar .cl-chip.on{background:var(--cl-soft);font-weight:600}',
      '#view-calendar .cl-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:0 0 7px}',
      '#view-calendar .cl-wrap{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:14px;align-items:start}',
      '@media (max-width:1100px){#view-calendar .cl-wrap{grid-template-columns:1fr}}',
      '#view-calendar .cl-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid var(--cl-line);border-radius:12px;overflow:hidden}',
      '#view-calendar .cl-dow{font-size:12px;color:var(--cl-mute);padding:5px 8px;border-bottom:1px solid var(--cl-line);font-weight:600}',
      '#view-calendar .cl-cell{min-height:82px;padding:5px 6px;border-right:1px solid var(--cl-line);border-bottom:1px solid var(--cl-line);cursor:pointer;box-sizing:border-box;min-width:0}',
      '#view-calendar .cl-cell:nth-child(7n){border-right:0}',
      '#view-calendar .cl-cell.out{opacity:.38}',
      '#view-calendar .cl-cell.sel{background:var(--cl-soft);box-shadow:inset 0 0 0 2px #151B26}',
      '#view-calendar .cl-num{font-size:12px;font-weight:600;margin-bottom:3px;display:inline-block;min-width:22px;height:22px;line-height:22px;text-align:center;border-radius:50%}',
      '#view-calendar .cl-cell.today .cl-num{background:#151B26;color:#fff}',
      '#view-calendar .cl-ev{font-size:11.5px;line-height:1.3;margin-bottom:2px;padding:1px 5px;border-radius:3px;border-left:3px solid;background:var(--cl-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#view-calendar .cl-ev b{font-weight:600}',
      '#view-calendar .cl-ev.cancel{text-decoration:line-through;opacity:.55}',
      '#view-calendar .cl-more{font-size:11px;color:var(--cl-mute)}',
      '#view-calendar .cl-card{border:1px solid var(--cl-line);border-radius:10px;padding:12px;margin-bottom:12px}',
      '#view-calendar .cl-card h3{margin:0 0 6px;font-size:14px}',
      '#view-calendar .cl-item{padding:7px 0;border-top:1px solid var(--cl-line)}',
      '#view-calendar .cl-grp+.cl-item{border-top:0}',
      '#view-calendar .cl-meta{font-size:12px;color:var(--cl-mute);margin-top:3px}',
      '#view-calendar .cl-tag{font-size:11px;border:1px solid var(--cl-line);border-radius:6px;padding:1px 6px;margin-left:6px;font-weight:500}',
      '#view-calendar .cl-items{margin:6px 0 0;padding:0;list-style:none;font-size:12.5px}',
      '#view-calendar .cl-items li{display:flex;justify-content:space-between;padding:2px 0}',
      '#view-calendar .cl-tabs{display:flex;gap:4px;border:1px solid var(--cl-line);border-radius:10px;padding:3px;margin-bottom:12px}',
      '#view-calendar .cl-tabs button{flex:1;border:0;background:transparent;color:inherit;padding:7px;border-radius:8px;font-size:13px;cursor:pointer}',
      '#view-calendar .cl-tabs button.on{background:var(--cl-soft);font-weight:700}',
      '#view-calendar label.cl-f{display:block;font-size:12px;font-weight:600;margin:10px 0 4px}',
      '#view-calendar .cl-in{width:100%;box-sizing:border-box;border:1px solid var(--cl-line);border-radius:8px;padding:8px 10px;font-size:13px;background:transparent;color:inherit}',
      '#view-calendar .cl-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '#view-calendar .cl-it{display:grid;grid-template-columns:1fr 64px 28px;gap:6px;margin-bottom:6px}',
      '#view-calendar .cl-msg{font-size:12px;margin-top:8px;color:var(--cl-mute)}',
      '#view-calendar .cl-empty{font-size:13px;color:var(--cl-mute);padding:8px 0}',
      '#view-calendar .cl-grp{font-size:11px;font-weight:700;color:var(--cl-mute);margin:12px 0 2px;letter-spacing:.02em}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function setupNav() {
    var side = document.querySelector('.sidebar');
    var ref = side && side.querySelector('[data-view="bookings"]');
    if (!side || !ref) return false;
    HIDE.forEach(function (q) { document.querySelectorAll(q).forEach(function (e) { e.style.setProperty('display', 'none', 'important'); }); });
    if (side.querySelector('[data-view="calendar"]')) return true;
    var nav = ref.cloneNode(true);
    nav.classList.remove('active');
    nav.dataset.view = 'calendar';
    var w = document.createTreeWalker(nav, NodeFilter.SHOW_TEXT), n, first = true;
    while ((n = w.nextNode())) { var t = n.nodeValue.trim(); if (!t) continue; n.nodeValue = n.nodeValue.replace(t, first ? '캘린더' : '일정'); first = false; }
    var p = nav.querySelector('svg path'); if (p) { var svg = p.ownerSVGElement; svg.innerHTML = '<path d="' + ICON + '"></path>'; }
    ref.parentNode.insertBefore(nav, ref.nextSibling);

    var host = document.getElementById('view-dashboard').parentNode;
    var sec = document.createElement('section'); sec.id = 'view-calendar'; sec.style.display = 'none';
    host.appendChild(sec);

    nav.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
    side.querySelectorAll('.nav-item').forEach(function (it) {
      if (it === nav) return;
      it.addEventListener('click', function () { sec.style.display = 'none'; nav.classList.remove('active'); });
    });
    if (location.hash === '#calendar') open();
    return true;
  }

  function open() {
    document.querySelectorAll('section[id^="view-"]').forEach(function (s) { s.style.display = s.id === 'view-calendar' ? 'block' : 'none'; });
    document.querySelectorAll('.sidebar .nav-item').forEach(function (i) { i.classList.toggle('active', i.dataset.view === 'calendar'); });
    try { history.replaceState(null, '', '#calendar'); } catch (e) {}
    if (!S.ym) { var t = todayKST(); S.ym = t.slice(0, 7); S.sel = t; }
    load();
  }

  function load() {
    var y = +S.ym.slice(0, 4), m = +S.ym.slice(5, 7);
    var from = ds(new Date(y, m - 1, 1 - 7)), to = ds(new Date(y, m, 7));
    render(true);
    db.from('ops_logs').select('*').gte('log_date', from).lte('log_date', to).order('log_date').order('id')
      .then(function (r) { if (r.error) { S.err = r.error.message; S.rows = []; } else { S.err = null; S.rows = r.data || []; } render(); });
  }

  function short(r) {
    if (r.items && r.items.length) return r.items.map(function (i) { return i.name.replace(/\s*\(.*?\)/g, '') + ' ' + i.qty; }).join(', ');
    var t = clean(r.title).replace(/스테이\s?벗|스테이벗|성수(지점)?|\s*구매$/g, '').replace(/\s+/g, ' ').trim();
    return t || r.title;
  }
  function clean(t) { return String(t || '').replace(/\s*\(?[\d,]{3,}\s*원\)?/g, '').replace(/\s*총액\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
  function color(c) { return CAT[c] || '#D1D5DB'; }
  function vis(r) { return S.cat === 'all' || (S.cat === 'plan' ? r.kind === 'plan' : r.kind === 'log' && (S.cat === 'buy' ? r.category === '비품 구매' : r.category !== '비품 구매')); }

  function render(loading) {
    var sec = document.getElementById('view-calendar'); if (!sec) return;
    var y = +S.ym.slice(0, 4), m = +S.ym.slice(5, 7), today = todayKST();
    var first = new Date(y, m - 1, 1), start = new Date(y, m - 1, 1 - first.getDay());
    var by = {}; S.rows.filter(vis).forEach(function (r) { (by[r.log_date] = by[r.log_date] || []).push(r); });
    var monthRows = S.rows.filter(function (r) { return r.log_date.slice(0, 7) === S.ym; });
    var cnt = { plan: 0, buy: 0, log: 0 };
    monthRows.forEach(function (r) { if (r.kind === 'plan') cnt.plan++; else if (r.category === '비품 구매') cnt.buy++; else cnt.log++; });

    var h = '<div class="cl-head"><div><h1>캘린더</h1><div class="cl-sub">약속·일정 중심 · 이력은 필터로 · 슬랙 1시간마다 연동</div></div>' +
      '<div class="cl-nav"><button class="cl-btn pri" data-a="form">' + (S.form ? '닫기' : '+ 일정 등록') + '</button><button class="cl-btn" data-a="prev">‹</button><div class="cl-ym">' + y + '년 ' + m + '월</div><button class="cl-btn" data-a="next">›</button><button class="cl-btn" data-a="today">오늘</button></div></div>';
    h += '<div class="cl-chips">' + [['plan', '일정·약속 ' + cnt.plan, '#151B26'], ['buy', '비품 구매 이력 ' + cnt.buy, '#2563EB'], ['log', '수리·기타 이력 ' + cnt.log, '#C4C8CE'], ['all', '전체', null]].map(function (c) {
      return '<button class="cl-chip' + (S.cat === c[0] ? ' on' : '') + '" data-cat="' + c[0] + '">' + (c[2] ? '<i class="cl-dot" style="background:' + c[2] + '"></i>' : '') + c[1] + '</button>';
    }).join('') + (loading ? '<span class="cl-msg">불러오는 중…</span>' : '') + (S.err ? '<span class="cl-msg">불러오기 실패: ' + esc(S.err) + '</span>' : '') + '</div>';

    h += '<div class="cl-wrap"><div><div class="cl-grid">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (d) { return '<div class="cl-dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = ds(d);
      if (i >= 35 && d.getMonth() !== m - 1) break;
      var ev = by[k] || [], cls = 'cl-cell' + (d.getMonth() !== m - 1 ? ' out' : '') + (k === today ? ' today' : '') + (k === S.sel ? ' sel' : '');
      h += '<div class="' + cls + '" data-d="' + k + '"><span class="cl-num">' + d.getDate() + '</span>';
      ev.slice(0, 3).forEach(function (r) {
        h += '<div class="cl-ev' + (r.status === 'cancelled' ? ' cancel' : '') + '" style="border-color:' + color(r.category) + '">' + (r.time_text && r.kind === 'plan' && /\d/.test(r.time_text) ? '<b>' + esc(r.time_text.slice(0, 5)) + '</b> ' : '') + esc(short(r)) + '</div>';
      });
      if (ev.length > 3) h += '<div class="cl-more">+' + (ev.length - 3) + '건</div>';
      h += '</div>';
    }
    h += '</div></div><div>' + (S.form ? formPanel() : '') + dayPanel(by[S.sel] || []) + '</div></div>';
    sec.innerHTML = h;
    bind(sec);
  }

  function dayPanel(list) {
    var d = new Date(S.sel + 'T00:00:00');
    var h = '<div class="cl-card"><h3>' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + '일월화수목금토'[d.getDay()] + ')</h3>';
    if (!list.length) h += '<div class="cl-empty">' + (S.cat === 'plan' ? '잡힌 일정이 없습니다.' : '이 날 기록이 없습니다.') + '</div>';
    [['일정', function (r) { return r.kind === 'plan'; }], ['비품 구매', function (r) { return r.kind === 'log' && r.category === '비품 구매'; }], ['기타 이력', function (r) { return r.kind === 'log' && r.category !== '비품 구매'; }]].forEach(function (g) {
      var sub = list.filter(g[1]); if (!sub.length) return;
      h += '<div class="cl-grp">' + g[0] + ' ' + sub.length + '</div>';
      sub.forEach(function (r) {
        var st = { tentative: '미확정', cancelled: '취소', done: '완료' }[r.status];
        h += '<div class="cl-item"><div style="display:flex;align-items:flex-start;gap:7px;font-size:13.5px;font-weight:600;line-height:1.4"><i class="cl-dot" style="margin-top:6px;background:' + color(r.category) + '"></i><span>' + esc(clean(r.title)) + (st ? '<span class="cl-tag">' + st + '</span>' : '') + '</span></div>';
        h += '<div class="cl-meta">' + [r.time_text, r.kind === 'log' && r.category !== '비품 구매' ? r.category : '', r.room ? r.room + '호' : '', r.author].filter(Boolean).map(esc).join(' · ') + '</div>';
        if (r.items && r.items.length) h += '<ul class="cl-items">' + r.items.map(function (it) { return '<li><span>' + esc(it.name) + '</span><b>' + esc(it.qty) + esc(it.unit || '개') + '</b></li>'; }).join('') + '</ul>';
        if (r.note && !/미인식/.test(r.note)) h += '<div class="cl-meta">' + esc(r.note) + '</div>';
        h += '</div>';
      });
    });
    return h + '</div>';
  }

  function formPanel() {
    var log = S.tab === 'log';
    var cats = log ? ['비품 구매', '수리·시설', '세탁', '근무', '접대·식대', '기타'] : ['업체 방문·수리', '청소', '이불·비품 정리', '정산·행정', '기타'];
    var h = '<div class="cl-card"><div class="cl-tabs"><button data-tab="plan" class="' + (!log ? 'on' : '') + '">일정 등록</button><button data-tab="log" class="' + (log ? 'on' : '') + '">이력 남기기</button></div>';
    h += '<form id="cl-form"><label class="cl-f">' + (log ? '내용' : '제목') + '</label><input class="cl-in" name="title" required placeholder="' + (log ? '예: 생수·휴지 구매' : '예: 누전 점검 업체 방문') + '">';
    h += '<div class="cl-row"><div><label class="cl-f">날짜</label><input class="cl-in" type="date" name="log_date" required value="' + S.sel + '"></div>' +
      '<div><label class="cl-f">' + (log ? '금액(원)' : '시간') + '</label><input class="cl-in" name="' + (log ? 'amount' : 'time_text') + '" ' + (log ? 'inputmode="numeric" placeholder="선택"' : 'placeholder="예: 10:00~11:00"') + '></div></div>';
    h += '<div class="cl-row"><div><label class="cl-f">종류</label><select class="cl-in" name="category">' + cats.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="cl-f">객실·장소</label><input class="cl-in" name="room" placeholder="예: 201, 세탁실"></div></div>';
    if (log) h += '<label class="cl-f">품목·수량</label><div id="cl-its"><div class="cl-it"><input class="cl-in" placeholder="품목 (예: 생수 2L)"><input class="cl-in" inputmode="numeric" placeholder="수량"><span></span></div></div><button type="button" class="cl-btn" data-a="addit" style="font-size:12px;padding:4px 10px">+ 품목 추가</button>';
    else h += '<label class="cl-f">상태</label><select class="cl-in" name="status"><option value="confirmed">확정</option><option value="tentative">미확정</option></select>';
    h += '<label class="cl-f">메모</label><textarea class="cl-in" name="note" rows="2"></textarea>';
    h += '<div style="margin-top:12px;display:flex;justify-content:flex-end"><button class="cl-btn pri" type="submit">' + (log ? '이력 저장' : '일정 등록') + '</button></div><div class="cl-msg" id="cl-msg"></div></form></div>';
    return h;
  }

  function bind(sec) {
    sec.querySelectorAll('[data-d]').forEach(function (c) { c.onclick = function () { S.sel = c.dataset.d; render(); }; });
    sec.querySelectorAll('[data-cat]').forEach(function (c) { c.onclick = function () { S.cat = c.dataset.cat; render(); }; });
    sec.querySelectorAll('[data-tab]').forEach(function (c) { c.onclick = function () { S.tab = c.dataset.tab; render(); }; });
    sec.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a, y = +S.ym.slice(0, 4), m = +S.ym.slice(5, 7);
        if (a === 'addit') { var row = document.createElement('div'); row.className = 'cl-it'; row.innerHTML = '<input class="cl-in" placeholder="품목"><input class="cl-in" inputmode="numeric" placeholder="수량"><span></span>'; document.getElementById('cl-its').appendChild(row); return; }
        if (a === 'form') { S.form = !S.form; if (S.form) S.tab = 'plan'; render(); return; }
        if (a === 'today') { var t = todayKST(); S.ym = t.slice(0, 7); S.sel = t; }
        else { var d = new Date(y, m - 1 + (a === 'next' ? 1 : -1), 1); S.ym = ds(d).slice(0, 7); S.sel = ds(d); }
        load();
      };
    });
    var f = document.getElementById('cl-form');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      var fd = new FormData(f), msg = document.getElementById('cl-msg');
      var row = { kind: S.tab, title: fd.get('title').trim(), log_date: fd.get('log_date'), category: fd.get('category'), room: (fd.get('room') || '').trim() || null, note: (fd.get('note') || '').trim() || null, source: 'manual' };
      var who = (document.querySelector('.sidebar-footer') || {}).textContent || '';
      row.author = (who.match(/[\w.+-]+@[\w.-]+/) || [null])[0];
      if (S.tab === 'log') {
        var amt = String(fd.get('amount') || '').replace(/[^\d]/g, ''); row.amount = amt ? +amt : null;
        var its = []; f.querySelectorAll('#cl-its .cl-it').forEach(function (r) { var i = r.querySelectorAll('input'); var n = i[0].value.trim(), q = +i[1].value.replace(/[^\d]/g, ''); if (n) its.push({ name: n, qty: q || 1, unit: '개' }); });
        row.items = its.length ? its : null;
      } else { row.time_text = (fd.get('time_text') || '').trim() || null; row.status = fd.get('status'); }
      msg.textContent = '저장 중…';
      db.from('ops_logs').insert(row).then(function (r) {
        if (r.error) { msg.textContent = '저장 실패: ' + r.error.message; return; }
        S.sel = row.log_date; S.ym = row.log_date.slice(0, 7); S.form = false; load();
      });
    };
  }

  function boot() {
    ['cal-css','view-calendar'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});
    var o=document.querySelector('.sidebar [data-view="calendar"]'); if(o) o.remove();
    if (typeof db === 'undefined' || !db.from) return setTimeout(boot, 400);
    css();
    if (!setupNav()) return setTimeout(boot, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
