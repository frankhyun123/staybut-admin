/* [2026-12-17] 정산 탭 — 청소비를 주 단위(월~일)로, 실장님별로 봅니다. 읽기만 합니다.
   금액 = 청소비(payout_amount, 없으면 객실 기본값) + 추가보수. 이 파일을 빼면 탭이 사라집니다. */
(function () {
  'use strict';
  var TEN = '00000000-0000-0000-0000-000000000001', DOW = '일월화수목금토', WEEKS = 8;
  var side = document.querySelector('.sidebar'), ref = side && side.querySelector('.nav-item[data-view="cleaning"]'), base = document.getElementById('view-cleaning');
  if (!ref || !base || typeof weekStartMon_ !== 'function' || typeof roomCleaningFee !== 'function') return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function boss(n) { n = String(n || '').replace(/\s*실장님?$/, '').trim(); return n ? n + ' 실장님' : '담당'; }
  function add(ds, n) { var d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd_(d); }
  function md(ds) { var d = new Date(ds + 'T00:00:00'); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function range(ws) { var e = add(ws, 6); return md(ws) + ' – ' + (ws.slice(0, 7) === e.slice(0, 7) ? Number(e.slice(8)) + '일' : md(e)); }
  function monday() { return ymd_(weekStartMon_(new Date())); }
  function fee(t) { return Number(t.payout_amount != null ? t.payout_amount : roomCleaningFee(t.rooms && t.rooms.room_number)) || 0; }
  function sum(a) { return a.reduce(function (s, t) { return s + fee(t) + Number(t.extra_pay || 0); }, 0); }
  function people(a) {
    var o = {}; a.forEach(function (t) { var k = t.assigned_to || ''; (o[k] = o[k] || { id: k, n: k ? boss(t.who && t.who.name) : '담당 미정', a: [] }).a.push(t); });
    return Object.keys(o).map(function (k) { return o[k]; }).sort(function (x, y) { return (x.id ? 0 : 1) - (y.id ? 0 : 1) || sum(y.a) - sum(x.a); });
  }

  var css = '#view-settle{word-break:keep-all;font-variant-numeric:tabular-nums}.st-n{display:flex;align-items:center;gap:8px;margin:0 0 14px}.st-n b{font-size:16px;font-weight:700;min-width:150px;text-align:center}.st-n .td-b{min-width:40px}' +
    '.st-t{padding:20px 18px}.st-t strong{display:block;font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1.3}.st-t span{font-size:13.5px;color:var(--text-soft)}' +
    '.st-p{border-top:1px solid var(--border)}.st-p summary{display:grid;grid-template-columns:minmax(0,1fr) auto 14px;gap:12px;align-items:center;min-height:62px;padding:8px 18px;cursor:pointer;list-style:none}.st-p summary::-webkit-details-marker{display:none}.st-p summary:hover,.st-w:hover{background:var(--surface-soft)}' +
    '.st-p summary::after{content:"";width:7px;height:7px;border-right:2px solid var(--text-soft);border-bottom:2px solid var(--text-soft);transform:rotate(45deg)}.st-p[open] summary::after{transform:rotate(225deg)}' +
    '.st-p b{font-size:15px;font-weight:700}.st-p b i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:9px}.st-p small{display:block;font-size:13px;color:var(--text-soft);margin-top:2px}.st-p em{font-style:normal;font-size:16px;font-weight:700}.st-p.no b{color:#B42318}html[data-theme="dark"] .st-p.no b{color:#ff9a8d}' +
    '.st-p ul{list-style:none;margin:0;padding:4px 18px 12px 38px}.st-p li{display:grid;grid-template-columns:108px 52px minmax(0,1fr) auto;gap:8px;padding:7px 0;font-size:13.5px;border-top:1px solid var(--border)}.st-p li span{color:var(--text-soft);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.st-w{display:grid;grid-template-columns:minmax(0,1fr) 56px 110px;gap:10px;align-items:center;width:100%;min-height:50px;padding:6px 18px;border:0;border-top:1px solid var(--border);background:none;color:var(--text);font:inherit;font-size:14px;text-align:left;cursor:pointer}.st-w span{color:var(--text-soft);text-align:right}.st-w b{text-align:right;font-weight:700}.st-w.on{background:rgba(37,99,235,.08);font-weight:700}' +
    '@media(max-width:768px){.st-p ul{padding-left:18px}.st-p li{grid-template-columns:96px 46px minmax(0,1fr) auto}.st-n{justify-content:center}.st-w{grid-template-columns:minmax(0,1fr) 44px 96px;padding:6px 14px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.append(st);

  var nav = ref.cloneNode(true); nav.classList.remove('active'); nav.setAttribute('data-view', 'settle'); nav.removeAttribute('id');
  nav.querySelectorAll('[id]').forEach(function (e) { e.remove(); });
  nav.querySelectorAll('.nl-full,.nl-short').forEach(function (e) { e.textContent = '정산'; });
  nav.querySelector('svg').innerHTML = '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 12h.01M17.5 12h.01"/>';
  ref.after(nav);
  var sec = document.createElement('section'); sec.id = 'view-settle'; sec.style.display = 'none'; base.after(sec);

  var wk = null, run = 0;
  function q(a, b) {
    return db.from('cleaning_tasks').select('id, scheduled_date, status, assigned_to, payout_amount, extra_pay, memo, notes, rooms(room_number), who:staff!cleaning_tasks_assigned_to_fkey(name)')
      .eq('tenant_id', TEN).gte('scheduled_date', a).lte('scheduled_date', b).neq('status', 'not_needed').neq('status', 'cancelled').order('scheduled_date');
  }
  function row(t) {
    var d = new Date(t.scheduled_date + 'T00:00:00'), note = [];
    if (typeof t.notes === 'string' && t.notes.indexOf('[추가청소]') === 0) note.push(t.notes.replace('[추가청소]', '').trim() || '추가 청소');
    if (Number(t.extra_pay)) note.push('추가보수 ' + won(t.extra_pay)); if (t.memo) note.push(t.memo);
    return '<li><div>' + md(t.scheduled_date) + ' (' + DOW[d.getDay()] + ')</div><div>' + esc((t.rooms && t.rooms.room_number) || '') + '호</div><span>' + esc(note.join(' · ')) + '</span><div>' + won(fee(t) + Number(t.extra_pay || 0)) + '</div></li>';
  }
  function head() {
    return '<div class="page-header"><div><h1 class="page-title">정산</h1></div></div><div class="st-n"><button type="button" class="td-b" data-st="' + add(wk, -7) + '" aria-label="이전 주">‹</button><b>' + range(wk) + '</b><button type="button" class="td-b" data-st="' + add(wk, 7) + '" aria-label="다음 주">›</button>' +
      (wk === monday() ? '' : '<button type="button" class="td-b" data-st="' + monday() + '">이번 주</button>') + '</div>';
  }
  async function load() {
    var me = ++run, now = monday(), from = add(now, -7 * (WEEKS - 1)); wk = wk || now;
    if (!sec.querySelector('.st-t')) sec.innerHTML = head() + '<div class="td-c"><div class="td-e" style="border:0">불러오는 중…</div></div>';
    var r; try { try { if (!(cachedStaff || []).length) await loadStaffData(); await autoCompletePastCleanings(); } catch (e) {} r = await Promise.all([q(wk, add(wk, 6)), q(from, add(now, 6))]); } catch (e) { r = [{ error: e }, {}]; }
    if (me !== run) return;
    if (r[0].error || r[1].error) { sec.innerHTML = head() + '<div class="td-c"><div class="td-e" style="border:0">정산 내용을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</div></div>'; return; }
    var a = r[0].data || [], left = a.filter(function (t) { return t.status !== 'completed'; }), by = {};
    (r[1].data || []).forEach(function (t) { var k = ymd_(weekStartMon_(new Date(t.scheduled_date + 'T00:00:00'))); (by[k] = by[k] || []).push(t); });
    var h = head() + '<div class="td-c"><div class="st-t"><span>청소 ' + a.length + '건</span><strong>' + won(sum(a)) + '</strong>' +
      (left.length ? '<span>끝난 청소 ' + (a.length - left.length) + '건 ' + won(sum(a) - sum(left)) + ' · 남은 청소 ' + left.length + '건 ' + won(sum(left)) + '</span>' : '') + '</div>';
    people(a).forEach(function (p) {
      var x = p.a.reduce(function (s, t) { return s + Number(t.extra_pay || 0); }, 0), c = p.id && window.cgColor_ ? window.cgColor_(p.id) : '#B42318';
      h += '<details class="st-p' + (p.id ? '' : ' no') + '"><summary><div><b><i style="background:' + c + '"></i>' + esc(p.n) + '</b><small>' + p.a.length + '건' + (x ? ' · 추가보수 ' + won(x) + ' 포함' : '') + '</small></div><em>' + won(sum(p.a)) + '</em></summary><ul>' + p.a.map(row).join('') + '</ul></details>';
    });
    h += '</div><div class="td-c"><div class="td-h">주별 내역<span>최근 ' + WEEKS + '주</span></div>';
    for (var i = 0; i < WEEKS; i++) { var k = add(now, -7 * i), l = by[k] || []; h += '<button type="button" class="st-w' + (k === wk ? ' on' : '') + '" data-st="' + k + '"><div>' + range(k) + (i ? '' : ' · 이번 주') + '</div><span>' + l.length + '건</span><b>' + won(sum(l)) + '</b></button>'; }
    sec.innerHTML = h + '</div>';
  }
  nav.addEventListener('click', function () {
    document.querySelectorAll('section[id^="view-"]').forEach(function (s) { s.style.display = s === sec ? 'block' : 'none'; });
    side.querySelectorAll('.nav-item').forEach(function (i) { i.classList.toggle('active', i === nav); });
    try { history.replaceState(null, '', '#settle'); } catch (e) {}
    wk = null; scrollTo(0, 0); load();
  });
  side.addEventListener('click', function (e) { var i = e.target.closest('.nav-item'); if (i && i !== nav) { sec.style.display = 'none'; nav.classList.remove('active'); } });
  sec.addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (b) { wk = b.getAttribute('data-st'); load(); scrollTo(0, 0); } });
})();
