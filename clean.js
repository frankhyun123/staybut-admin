/* [2026-12-17] 청소 관리 주간 표 — 왼쪽은 객실, 위는 요일. 칸 색은 담당자입니다.
   index.html 의 renderWeekBoard · updateWeekSummary · renderCleaningMobile_ 를 덮어씁니다. 이 파일을 빼면 예전 화면으로 돌아갑니다.
   담당 변경·완료·삭제는 기존 상세 창(openCleaningTaskModal_), 안내 보내기는 기존 pickCleanerShare_ 를 그대로 씁니다. */
(function () {
  'use strict';
  if (typeof renderWeekBoard !== 'function' || typeof cleaningShareSupplies !== 'function') return;
  var N = 7, DOW = ['월', '화', '수', '목', '금', '토', '일'], pay = false, shown = {}, tries = 0;
  var css = '.cg-w{overflow-x:auto;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;border:1px solid var(--border);border-radius:12px;background:var(--surface)}' +
    '.cg{display:grid;grid-template-columns:64px repeat(7,minmax(0,1fr));min-width:800px;word-break:keep-all}' +
    '.cg>div{box-sizing:border-box;min-width:0;border-bottom:1px solid var(--border);border-left:1px solid var(--border);padding:5px}.cg>.l{border-bottom:0}' +
    '.cg>.rm{position:sticky;left:0;z-index:2;border-left:0;border-right:1px solid var(--border);margin-right:-1px;background:var(--surface);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;color:var(--text)}' +
    '.cg>.td{background:rgba(37,99,235,.07)}' +
    '.cg .hd{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;font-size:13px;color:var(--text-soft)}.cg .hd b{font-size:16px;font-weight:700;color:var(--text)}.cg .hd.we b{color:var(--danger-500)}.cg .hd em{flex:none;white-space:nowrap;font-style:normal;font-size:11px;font-weight:700;color:#fff;background:#2563EB;border-radius:5px;padding:2px 6px}' +
    '.cg .sh{flex:none;width:32px;height:32px;padding:0;border:0;border-radius:7px;background:none;color:var(--text-soft);cursor:pointer;display:flex;align-items:center;justify-content:center}.cg .sh:hover{background:rgba(127,127,127,.16);color:var(--text)}.cg .sh svg{width:17px;height:17px}' +
    '.cg .tk{display:block;width:100%;min-height:54px;box-sizing:border-box;margin:0 0 4px;padding:7px 9px;border:0;border-radius:8px;text-align:left;font:inherit;line-height:1.4;cursor:pointer;background:var(--b);color:var(--f)}.cg .tk:last-child{margin-bottom:0}.cg .tk:hover{filter:brightness(.96)}.cg .tk:focus-visible,.cg .sh:focus-visible,.cg-p:focus-visible{outline:2px solid #2563EB;outline-offset:1px}' +
    '.cg .tk b{display:flex;align-items:center;gap:4px;font-size:13.5px;font-weight:700}.cg .tk b span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cg .tk b svg{flex:none;margin-left:auto;width:15px;height:15px}.cg .tk small{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cg .tk.no{background:transparent;color:#B42318;box-shadow:inset 0 0 0 1.5px #D92D20}html[data-theme="dark"] .cg .tk.no{color:#ff9a8d;box-shadow:inset 0 0 0 1.5px #ff9a8d}' +
    '.cg .tk.off{background:var(--surface-soft);color:var(--text-soft)}' +
    '.cg .sm{font-size:12.5px;font-weight:600;color:var(--text);text-align:center;padding:9px 4px}.cg .sm i{display:block;font-style:normal;font-size:11.5px;color:var(--text-soft)}' +
    '.cg-s{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;margin:0 2px 12px;font-size:13.5px;color:var(--text)}.cg-s span{display:inline-flex;align-items:center;gap:7px}.cg-s span i{width:11px;height:11px;border-radius:3px}.cg-s b{font-weight:700}.cg-s .bad{color:#B42318;font-weight:700}html[data-theme="dark"] .cg-s .bad{color:#ff9a8d}' +
    '.cg-p{margin-left:auto;min-height:38px;padding:0 14px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
    '.cg-n{margin:9px 2px 0;font-size:12.5px;color:var(--text-soft)}' +
    '#view-cleaning #cleaning-stats{display:none}@media(max-width:900px){.cg{grid-template-columns:50px repeat(7,100px);min-width:750px;width:750px}.cg .tk{padding:7px}.cg-p{min-height:44px}.cg .sh{width:36px;height:40px}.cg .hd{gap:3px}.cg .hd.td span{display:none}.cg .hd em{order:-1}}';
  var PAL = [['#DCE9FB', '#174A8C', '#23426b', '#cfe2fb'], ['#FBE6D4', '#84400F', '#5e3a1f', '#fbdcc0'], ['#E9E1FA', '#51319A', '#443468', '#e2d6fb'], ['#D5EFEC', '#0F5B55', '#1d4d49', '#c4eeea'], ['#F8DFEC', '#8A2459', '#5f2c47', '#fbd3e6'], ['#E8EAC9', '#55590F', '#464a1c', '#eaedc0']];
  var OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="완료"><path d="M20 6 9 17l-5-5"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function nm(s) { return String(s || '').replace(/\s*실장님?$/, '').trim(); }
  function extra(t) { return typeof t.notes === 'string' && t.notes.indexOf('[추가청소]') === 0; }
  function feeOf(t) { return t.status === 'not_needed' ? 0 : Number(t.payout_amount != null ? t.payout_amount : roomCleaningFee(t.rooms && t.rooms.room_number)) || 0; }
  /* 담당자 색: 등록된 순서로 고정. 새 사람이 와도 기존 색은 바뀌지 않습니다. */
  function colors() {
    var o = {}, a = (cachedStaff || []).slice().sort(function (x, y) { return String(x.created_at).localeCompare(String(y.created_at)); });
    a.forEach(function (s, i) { o[s.id] = PAL[i % PAL.length]; });
    return o;
  }
  function dark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  function tint(c) { return dark() ? '--b:' + c[2] + ';--f:' + c[3] : '--b:' + c[0] + ';--f:' + c[1]; }
  function week() { var s = weekStartMon_(cleaningCalDate), a = []; for (var i = 0; i < N; i++) { var d = new Date(s); d.setDate(d.getDate() + i); a.push(d); } return a; }
  function roomNo(t) { return (t.rooms && t.rooms.room_number) || '기타'; }

  function cell(t, col) {
    var sup = {}; try { sup = cleaningShareSupplies(t) || {}; } catch (e) {}
    var off = t.status === 'not_needed', x = extra(t), who = off ? '청소 없음' : t.assigned_to ? nm(t.assigned_staff && t.assigned_staff.name) || '담당' : '담당 미정';
    var sub = [x ? (t.notes.replace('[추가청소]', '').trim() || '추가 청소') : (sup.guests || '?') + '명'];
    if (!x && sup.bedding > 0) sub.push('이불 ' + sup.bedding);
    if (t.status === 'issue') sub.push('특이사항');
    if (t.memo && String(t.memo).trim()) sub.push(String(t.memo).trim());
    var p = pay && !off ? '<small>' + won(feeOf(t)) + (Number(t.extra_pay) ? ' +' + won(t.extra_pay) : '') + '원</small>' : '';
    var c = off ? null : t.assigned_to ? (col[t.assigned_to] || PAL[PAL.length - 1]) : null;
    return '<button type="button" class="tk' + (off ? ' off' : c ? '' : ' no') + '"' + (c ? ' style="' + tint(c) + '"' : '') + ' data-cg-task="' + esc(t.id) + '" title="' + esc(who + ' · ' + sub.join(' · ')) + '"><b><span>' + esc(who) + '</span>' + (t.status === 'completed' ? OK : '') + '</b><small>' + esc(sub.join(' · ')) + '</small>' + p + '</button>';
  }
  function table() {
    var days = week(), today = ymd_(new Date()), col = colors(), by = {}, rooms = tlRooms().map(function (r) { return String(r.room_number); });
    days.forEach(function (d) { var k = ymd_(d); (cleaningTasksByDate[k] || []).forEach(function (t) { var r = roomNo(t); if (rooms.indexOf(r) < 0) rooms.push(r); (by[r + '|' + k] = by[r + '|' + k] || []).push(t); }); });
    rooms.sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
    var h = '<div class="cg-w"><div class="cg"><div class="rm"></div>';
    days.forEach(function (d, i) {
      var k = ymd_(d), n = (cleaningTasksByDate[k] || []).length;
      h += '<div class="hd' + (k === today ? ' td' : '') + (i > 4 ? ' we' : '') + '" data-cg-day="' + k + '"><span>' + DOW[i] + '</span><b>' + d.getDate() + '</b>' + (k === today ? '<em>오늘</em>' : '') +
        (n ? '<button type="button" class="sh" data-cg-send="' + k + '" title="안내 카드 받기" aria-label="' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 안내 카드 받기">' + SEND + '</button>' : '') + '</div>';
    });
    rooms.forEach(function (r, ri) {
      var l = !pay && ri === rooms.length - 1 ? ' l' : '';
      h += '<div class="rm' + l + '">' + esc(r) + '</div>';
      days.forEach(function (d) { var k = ymd_(d); h += '<div class="' + (k === today ? 'td' : '') + l + '">' + (by[r + '|' + k] || []).map(function (t) { return cell(t, col); }).join('') + '</div>'; });
    });
    if (pay) {
      h += '<div class="rm l" style="font-size:13px">합계</div>';
      days.forEach(function (d) {
        var k = ymd_(d), f = 0, e = 0; (cleaningTasksByDate[k] || []).forEach(function (t) { f += feeOf(t); if (t.status !== 'not_needed') e += Number(t.extra_pay || 0); });
        h += '<div class="sm l' + (k === today ? ' td' : '') + '">' + (f + e ? won(f + e) + '원' + (e ? '<i>추가보수 ' + won(e) + ' 포함</i>' : '') : '') + '</div>';
      });
    }
    return h + '</div></div><div class="cg-n">인원은 청소 뒤 들어올 손님 기준입니다. 칸을 누르면 담당을 바꿀 수 있습니다.</div>';
  }
  function paint() {
    var ds = week(), k = ymd_(ds[0]), html = table(), lbl = document.getElementById('cal-month-label');
    if (lbl) lbl.textContent = (ds[0].getMonth() + 1) + '월 ' + ds[0].getDate() + '일 – ' + (ds[6].getMonth() + 1) + '월 ' + ds[6].getDate() + '일';
    ['cleaning-week-board', 'cl-mobile'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var w = el.querySelector('.cg-w'), x = w ? w.scrollLeft : 0; el.innerHTML = html; w = el.querySelector('.cg-w');
      var t = w.querySelector('.hd.td');
      w.scrollLeft = shown[id] === k ? x : (t ? t.offsetLeft - w.querySelector('.rm').offsetWidth : 0);
      if (w.clientWidth) shown[id] = k;
    });
    if (window.markUpdated) markUpdated();
    if (!(cachedRooms || []).length && tries++ < 20) setTimeout(paint, 500);   // 객실 목록이 늦게 올 때
  }
  function summary(tasks) {
    var el = document.getElementById('cleaning-week-summary'); if (!el) return;
    var a = (tasks || []).filter(function (t) { return t.status !== 'not_needed'; }), col = colors(), by = {}, none = 0, sum = 0;
    a.forEach(function (t) {
      var v = feeOf(t) + Number(t.extra_pay || 0); sum += v;
      if (!t.assigned_to) { none++; return; }
      var o = by[t.assigned_to] = by[t.assigned_to] || { n: nm(t.assigned_staff && t.assigned_staff.name) || '담당', c: 0, v: 0 }; o.c++; o.v += v;
    });
    var h = '<div class="cg-s"><span><b>청소 ' + a.length + '건</b>' + (pay ? won(sum) + '원' : '') + '</span>';
    if (none) h += '<span class="bad">담당 미정 ' + none + '건</span>';
    Object.keys(by).sort(function (x, y) { return by[y].c - by[x].c; }).forEach(function (id) {
      var c = col[id] || PAL[PAL.length - 1];
      h += '<span><i style="background:' + (dark() ? c[3] : c[1]) + '"></i>' + esc(by[id].n) + ' ' + by[id].c + '건' + (pay ? ' · ' + won(by[id].v) + '원' : '') + '</span>';
    });
    el.innerHTML = h + '<button type="button" class="cg-p" aria-pressed="' + pay + '">' + (pay ? '정산 숨기기' : '정산 보기') + '</button></div>';
  }
  window.renderWeekBoard = paint;
  window.renderCleaningMobile_ = function () {};
  window.updateWeekSummary = summary;

  var sec = document.getElementById('view-cleaning');
  sec.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cg-task]'), s = e.target.closest('[data-cg-send]');
    if (s) pickCleanerShare_(s.getAttribute('data-cg-send'));
    else if (t) openCleaningTaskModal_(t.getAttribute('data-cg-task'));
    else if (e.target.closest('.cg-p')) { pay = !pay; cleaningRefreshLocal_(); }
  });
  var st = document.createElement('style'); st.textContent = css; document.head.append(st);
  [['cleaning-week-card-btn', '주간 카드'], ['cleaning-week-excel-btn', '엑셀'], ['cleaning-add-btn', '청소 추가'], ['cleaning-refresh-btn', '새로고침']].forEach(function (x) { var b = document.getElementById(x[0]); if (b) b.textContent = x[1]; });
  var sub = sec.querySelector('.page-subtitle'); if (sub) sub.textContent = '예약이 들어오면 청소가 자동으로 잡힙니다.';
  new MutationObserver(function () { if (document.querySelector('.cg-s')) cleaningRefreshLocal_(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
