/* [2026-12-17] StayBUT 요금 관리. 판단과 잠금은 전부 서버(cms_board, cms_save)가 한다. 가격 바꾸기도 서버(cms-apply)가 한도를 확인하고 보낸다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { storageKey: 'sb-staybut-cms', experimental: { passkey: true } } });
  var $ = function (i) { return document.getElementById(i); }, main = $('main'), sheet = $('sheet'), D = null, X = null, RP = null, MM = null, SEC = 'auto', phone = matchMedia('(max-width:760px)');
  var CH = { 'booking.com': '부킹닷컴', airbnb: '에어비앤비', agoda: '아고다', expedia: '익스피디아' }, WD = '일월화수목금토';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.append(arguments[i]); return p; }
  function wd(d) { return new Date(d + 'T00:00:00Z').getUTCDay(); }
  function md(d) { return +d.slice(5, 7) + '/' + +d.slice(8); }
  function day(d) { return md(d) + ' ' + WD[wd(d)]; }
  function man(n) { return n == null ? '-' : (Math.round(n / 1000) / 10).toFixed(1) + '만'; }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function wk(d) { var w = wd(d); return w === 6 ? 'we' : w === 0 ? 'su' : ''; }

  /* ── 잠금 ── */
  var box = $('lock-p');
  function lock(t, m, f) { document.querySelector('.lbox').classList.remove('in'); document.body.classList.add('locked'); if (sheet.open) sheet.close(); main.textContent = ''; D = null; $('lock-t').textContent = t; $('lock-m').textContent = m; box.textContent = ''; if (f) box.append(f); }
  // 번호가 맞으면 바로 화면을 바꾼다. 요금을 불러오는 3~4초 동안 번호 칸이 남아 있으면 또 누르게 된다.
  var opened = 0;
  function opening() { opened = Date.now(); lock('확인됐습니다', '요금과 판매를 불러오고 있습니다. 몇 초만 기다려 주세요.', el('div', 'opg')); document.querySelector('.lbox').classList.add('in'); FR = true; return load(); }
  function login(msg) {
    var f = el('form', 'lgf'), a = el('label', '', '이메일'), c = el('label', '', '비밀번호'), e = el('input'), p = el('input'), m = el('p', 'msg' + (msg ? ' up' : ''), msg || ''), b = el('button', 'btn main', '로그인'), fb = el('button', 'btn', '얼굴이나 지문으로 열기'), busy = false;
    e.type = 'email'; e.autocomplete = 'username'; p.type = 'password'; p.autocomplete = 'current-password'; fb.type = 'button'; m.setAttribute('role', 'status'); a.append(e); c.append(p); add(f, a, c, m, b, el('p', 'or', '또는'), fb);
    lock('CMS 로그인', '어드민과 따로 로그인합니다.', f);
    f.addEventListener('submit', async function (v) {
      v.preventDefault(); if (busy) return; if (!e.value.trim() || !p.value) { m.className = 'msg up'; m.textContent = '이메일과 비밀번호를 적어주세요.'; return; }
      busy = b.disabled = true; b.textContent = '잠시만요'; var r; try { r = await db.auth.signInWithPassword({ email: e.value.trim(), password: p.value }); } catch (x) { r = { error: x }; } p.value = '';
      if (!r.error) return ask(); busy = b.disabled = false; b.textContent = '로그인'; m.className = 'msg up'; m.textContent = r.error.status === 400 ? '이메일이나 비밀번호가 다릅니다.' : '로그인하지 못했습니다. 잠시 뒤 다시 눌러주세요.';
    });
    fb.addEventListener('click', async function () { if (busy) return; busy = fb.disabled = true; m.className = 'msg'; m.textContent = '얼굴이나 지문을 확인해 주세요.'; var x = await face(); busy = fb.disabled = false; if (!x) return opening(); m.className = 'msg up'; m.textContent = '확인되지 않았습니다. 이메일로 로그인해 주세요.'; });
  }
  async function ask() {
    var s = await db.auth.getSession(); if (!s.data || !s.data.session) return login();
    var p; try { p = await db.rpc('cms_pin_state'); } catch (e) { p = { error: e }; }
    if (p.error) return /cms_locked/.test(p.error.message || '') ? (await db.auth.signOut({ scope: 'local' }), login('이 계정으로는 들어올 수 없습니다. 성수 계정으로 로그인해 주세요.')) : lock('불러오지 못했습니다', '인터넷 연결을 확인하고 이 화면을 새로고침해 주세요.');
    if (p.data !== 'ok') return make(p.data === 'locked');
    var f = el('form'), l = pinIn('간편비밀번호 6자리'), m = el('p', 'msg'), b = el('button', 'btn main wide', '열기'), busy = false; m.setAttribute('role', 'status');
    var fb = el('button', 'btn wide', '얼굴이나 지문으로 열기'), fg = el('button', 'lnk', '다시 정하기'), fp = el('p', 'hp', '번호를 잊으셨나요? '); fb.type = fg.type = 'button'; fp.append(fg);
    fg.addEventListener('click', function () { make(false); });
    fb.addEventListener('click', async function () { if (busy) return; busy = fb.disabled = true; m.className = 'msg'; m.textContent = '얼굴이나 지문을 확인해 주세요.'; var e = await face(); busy = fb.disabled = false; if (!e) return opening(); m.className = 'msg up'; m.textContent = '확인되지 않았습니다. 번호 6자리로 열어주세요.'; l.i.focus(); });
    lock('간편비밀번호를 눌러주세요', 'CMS에 들어올 때마다 확인합니다.', add(f, l, m, b, el('p', 'or', '또는'), fb, fp));
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); if (busy) return; var v = l.i.value; if (v.length !== 6) { m.className = 'msg up'; m.textContent = '숫자 6자리를 적어주세요.'; l.i.focus(); return; }
      busy = b.disabled = true; l.i.value = ''; var r; try { r = await db.rpc('cms_pin_use', { p_pin: v }); } catch (x) { r = { error: x }; } busy = b.disabled = false;
      var k = r.data && r.data.r; if (k === 'ok') return opening();
      if (k === 'pin_locked' || k === 'pin_none') return make(k === 'pin_locked');
      m.className = 'msg up'; m.textContent = k === 'pin_wrong' ? '번호가 다릅니다. ' + r.data.left + '번 더 틀리면 잠깁니다.' : k === 'locked' ? '로그인이 풀렸습니다. 새로고침해서 다시 로그인해 주세요.' : '인터넷 연결을 확인하고 다시 눌러주세요.'; l.i.focus();
    });
    l.i.addEventListener('input', function () { if (l.i.value.length === 6) f.requestSubmit(); }); l.i.focus();
  }
  function make(lk) { lock(lk ? '5번 틀려 잠겼습니다' : '간편비밀번호를 정해주세요', (lk ? '새 번호를 정하면 풀립니다.' : '앞으로 CMS를 열 때 누를 숫자 6자리입니다.') + ' 이때만 얼굴이나 지문을 확인합니다. PC에서 안 되면 휴대폰에서 정하세요. 정한 뒤 PC에서는 번호만 누르면 열립니다.', pinForm(load)); }
  // 새로 들어올 때는 늘 로그인 화면부터. 새로고침만 그대로 연다.
  async function enter() {
    var nv = performance.getEntriesByType('navigation')[0]; if (!nv || nv.type !== 'reload') return ask();
    var a; try { a = await db.rpc('cms_access'); } catch (e) { a = { error: e }; }
    if (!a.error && a.data && a.data.view) return load();
    ask();
  }
  /* 간편비밀번호를 정하거나 기기를 승인할 때만 얼굴이나 지문을 확인한다. 서버도 5분 안의 확인만 받는다 */
  async function face() {
    var r; try { r = await db.auth.signInWithPasskey(); } catch (e) { r = { error: e }; } if (r.error) return '확인되지 않아 바꾸지 않았습니다. 다시 눌러주세요.';
    try { r = await db.rpc('cms_fresh'); } catch (e) { r = { error: e }; } return r.data === true ? '' : '승인된 기기가 아니어서 바꾸지 않았습니다. 이미 쓰던 기기에서 해주세요.';
  }
  /* 간편비밀번호 6자리. 맞는지는 서버(cms_pin_use)만 안다. 5번 틀리면 잠기고 얼굴 확인 뒤 다시 정한다 */
  function pinIn(t) {
    var l = el('label', 'pf', t), i = el('input', 'pin'), w = el('span', 'pinb'), n = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'), k; i.inputMode = 'numeric'; i.autocomplete = 'off'; i.maxLength = 6;
    for (k = 0; k < 6; k++) w.append(el('i'));
    function dots() { var c = n.get.call(i).length; for (var j = 0; j < 6; j++) w.children[j].className = j < c ? 'f' : j === c && document.activeElement === i ? 'c' : ''; }
    Object.defineProperty(i, 'value', { get: function () { return n.get.call(i); }, set: function (v) { n.set.call(i, v); dots(); } });
    i.addEventListener('input', function () { i.value = i.value.replace(/[^\d]/g, ''); }); i.addEventListener('focus', dots); i.addEventListener('blur', dots); w.append(i); l.append(w); l.i = i; return l;
  }
  function pinForm(done) {
    var w = el('div', 'pinf'), a = pinIn('새 간편비밀번호 6자리'), c = pinIn('한 번 더 입력'), m = el('p', 'msg'), b = el('button', 'btn main wide', '얼굴 확인하고 정하기'); b.type = 'button'; m.setAttribute('role', 'status');
    b.addEventListener('click', async function () {
      var v = a.i.value, e = v.length !== 6 ? '숫자 6자리를 적어주세요.' : /^(\d)\1{5}$/.test(v) || '01234567890'.indexOf(v) >= 0 || '09876543210'.indexOf(v) >= 0 ? '111111이나 123456처럼 쉬운 번호는 쓸 수 없습니다.' : v !== c.i.value ? '두 번호가 다릅니다. 다시 적어주세요.' : '';
      m.className = e ? 'msg up' : 'msg'; m.textContent = e || '얼굴이나 지문을 확인해 주세요.'; if (e) return;
      b.disabled = true; var f = await face(), z = null; if (!f) { try { z = await db.rpc('cms_pin_set', { p_pin: v }); } catch (x) { z = { error: x }; } if (z.error) f = '정하지 못했습니다. 다시 눌러주세요.'; }
      b.disabled = false; if (f) { m.className = 'msg up'; m.textContent = f; return; } a.i.value = c.i.value = ''; done();
    });
    return add(w, a, c, m, b);
  }
  /* 바꿀 때 쓰는 확인. 1시간 안에 번호를 눌렀으면 바로 지나가고, 아니면 slot 에 번호 칸을 띄운다 */
  async function may(slot) {
    var a; try { a = await db.rpc('cms_access'); } catch (e) { a = { error: e }; }
    if (!a.error && a.data && a.data.open) return true;
    if (a.error || !a.data.view) { ask(); return false; }
    return new Promise(function (ok) {
      var l = pinIn('간편비밀번호 6자리'), m = el('p', 'msg', '누르면 1시간 동안 다시 묻지 않습니다.'); m.setAttribute('role', 'status'); slot.textContent = ''; add(slot, l, m); l.i.focus();
      l.i.addEventListener('input', async function () {
        if (l.i.value.length !== 6) return; var v = l.i.value, r; l.i.value = ''; l.i.disabled = true; try { r = await db.rpc('cms_pin_use', { p_pin: v }); } catch (e) { r = { error: e }; } l.i.disabled = false;
        var k = r.data && r.data.r; if (k === 'ok') { slot.textContent = ''; return ok(true); }
        if (k === 'pin_locked' || k === 'pin_none') { make(k === 'pin_locked'); return ok(false); }
        if (k === 'locked') { ask(); return ok(false); }
        m.className = 'msg up'; m.textContent = k === 'pin_wrong' ? '번호가 다릅니다. ' + r.data.left + '번 더 틀리면 잠깁니다.' : '인터넷 연결을 확인하고 다시 눌러주세요.'; l.i.focus();
      });
    });
  }
  async function load() {
    var r; try { r = await db.rpc('cms_board'); } catch (e) { r = { error: e }; }
    if (r.error) {
      if (/cms_locked|JWT/.test(r.error.message || '')) return ask();
      if (D) return;
      lock('불러오지 못했습니다', '인터넷 연결을 확인하고 이 화면을 새로고침해 주세요.', false); return;
    }
    if (document.querySelector('.lbox').classList.contains('in')) await new Promise(function (z) { setTimeout(z, Math.max(0, 1100 - (Date.now() - opened))); });
    D = r.data; D.got = Date.now(); document.body.classList.remove('locked'); draw();
    db.rpc('cms_report').then(function (x) { if (!D) return; if (x && !x.error) RP = x.data; else RP = RP || { err: 1 }; side(); if (view() === '#home') draw(); }, function () { RP = RP || { err: 1 }; if (D && view() === '#home') draw(); });
    db.rpc('cms_extra').then(function (x) { if (x && !x.error && D) { X = x.data; if (view() !== '#home' && !dirty()) draw(); } }, function () {});
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && D && !dirty()) load(); });
  setInterval(function () { if (!document.hidden && D && !dirty()) load(); }, 300000);
  function dirty() { return location.hash === '#set' || location.hash === '#log' || sheet.open; }

  /* ── 화면 ── */
  function days() { var o = {}; D.rows.forEach(function (r) { (o[r.stay_date] = o[r.stay_date] || []).push(r); }); return Object.keys(o).sort().map(function (d) { return { d: d, r: o[d] }; }); }
  function stale() {
    var t = D.run && D.run.at ? Date.parse(D.run.at) : 0, h = (Date.now() - t) / 3600000;
    return h > 3 ? el('p', 'warn', t ? '판매 가격을 ' + Math.floor(h) + '시간째 읽지 못했습니다. 아래 가격은 그때 기준입니다.' : '아직 판매 가격을 읽지 못했습니다.') : null;
  }
  function fixed(r) { return (D.done || []).some(function (x) { return x.ok && x.stay_date === r.stay_date && x.room_number === r.room_number; }); }
  function cell(r) {
    if (r.state === 'sold') return el('td', 's', '판매됨');
    if (r.state === 'closed') return el('td', 's', '닫힘');
    if (r.state === 'noprice') return el('td', 's', '?');
    var td = el('td', 'e'), mv = r.action === 'down' || r.action === 'up', b = el('button', mv ? r.action : '', mv ? man(r.guest_new) : man(r.guest_now));
    b.type = 'button'; if (mv) b.append(add(el('small'), el('span', 'w', '지금 '), el('span', '', man(r.guest_now)))); else if (fixed(r)) b.append(el('small', 'ok', '수정됨')); else if (r.action === 'floor') b.append(el('small', '', '최저가'));
    b.setAttribute('aria-label', day(r.stay_date) + ' ' + r.room_number + '호 ' + b.textContent + ' 자세히'); b.addEventListener('click', function () { open(r); }); td.append(b); return td;
  }
  var SN = { low: '비수기', mid: '보통 시기', high: '성수기' }, KN = { wd: '평일', we: '주말', hol: '연휴' }, left_ = 0;
  function kind(d) { var k = D.kinds && D.kinds[d]; return k ? SN[k.s] + ' ' + KN[k.k] : ''; }
  /* 객실은 왼쪽에 고정하고 날짜를 옆으로 넘긴다. PC 는 14일, 휴대폰은 5일이 한눈에 들어온다 */
  function table(ds) {
    var t = el('table', 'g'), h = el('thead'), b = el('tbody'), tr = el('tr'), w = el('div', 'sc'); t.style.setProperty('--n', ds.length);
    add(tr, el('th', 'first'));
    ds.forEach(function (x) { var k = D.kinds && D.kinds[x.d], th = el('th', k && k.h ? 'su' : wk(x.d), WD[wd(x.d)]); th.scope = 'col'; th.dataset.d = x.d; th.append(el('b', '', md(x.d)), el('small', '', k && k.h || '')); tr.append(th); });
    ds[0].r.forEach(function (r, i) { var q = el('tr'), th = el('th', '', r.room_number); th.scope = 'row'; q.append(th); ds.forEach(function (x) { var c = cell(x.r[i]); c.dataset.d = x.d; q.append(c); }); b.append(q); });
    var ft = el('tr', 'sold'), fh = el('th', '', '판매'); fh.scope = 'row'; ft.append(fh); ds.forEach(function (x) { var r = x.r[0], td = el('td', 'n'); td.dataset.d = x.d; td.append(add(el('i'), el('em')), r.sold + '/' + r.total); td.firstChild.firstChild.style.width = Math.round(r.sold / r.total * 100) + '%'; ft.append(td); }); b.append(ft);
    h.append(tr); w.append(add(t, h, b)); w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', '날짜별 요금표'); w.addEventListener('scroll', function () { left_ = w.scrollLeft; }); return w;
  }
  function tick() { var t = document.createElement('span'); t.className = 'tick'; t.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16"/><path d="M9.5 16.5l4.6 4.6 8.6-9.4"/></svg>'; return t; }
  /* 오늘 바꾼 근거: 지금 진도율과 바꿀 때 남긴 메모의 첫 문장 */
  function why(d) {
    var r = D.rows.filter(function (x) { return x.stay_date === d; })[0], n = ((D.notes || {})[d] || '').split(/\.\s/)[0].slice(0, 60), g = r && r.lead <= 30;
    return (r ? r.total + '실 중 ' + r.sold + '실 판매' + (g ? ' (' + Math.round(r.pace) + '%, 평소 이맘때 ' + Math.round(r.usual) + '%)' : '') : '') + (n ? (r ? ' · ' : '') + n : '');
  }
  function morning() {
    var m = X && X.morning; if (!m) return null;
    var c = m.changes || [], mo = m.month || {}, pct = mo.target ? Math.round(mo.secured / mo.target * 100) : null;
    var dn = c.filter(function (x) { return x[3] < x[2]; }).length, up = c.filter(function (x) { return x[3] > x[2]; }).length;
    var s = add(el('section', 'am'), add(el('div', 'am-h'), el('h2', '', '오늘 아침 가격 정리'), el('span', '', md(m.today) + ' · 지난 24시간 · 판매 가격 ' + (m.read_at ? hm(m.read_at) + ' 기준' : '확인 전'))),
      kpis([
        { l: '내린 칸', v: dn + '칸', s: dn ? '덜 팔리는 날짜' : '내린 가격 없음', c: dn ? 'dn' : '' },
        { l: '올린 칸', v: up + '칸', s: up ? '잘 팔리는 날짜' : '올린 가격 없음', c: up ? 'upc' : '' },
        { l: +String(mo.ym).slice(5) + '월 매출 (확정)', v: Math.round((mo.secured || 0) / 1e4).toLocaleString('ko-KR') + '만', s: (mo.target ? '목표 ' + Math.round(mo.target / 1e4).toLocaleString('ko-KR') + '만의 ' + pct + '%' : '목표 미정') + ' · 남은 빈 방 ' + mo.empty + '박', c: pct != null && pct >= 100 ? 'good' : '' }
      ]));
    if (c.length) {
      var t = el('table', 'am-l'), o = c.slice().sort(function (p, q) { return p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : 1; });
      function row(x) {
        var pc = x[2] ? Math.round((x[3] / x[2] - 1) * 100) : 0, by = x[6] && x[6] !== 'StayBUT 자동' ? x[6] : x[5] === 'StayBUT 자동' ? '자동' : 'CMS';
        t.append(add(el('tr'), el('td', 'd', day(x[0])), el('td', '', x[1] + '호'), add(el('td', 'p'), el('s', '', man(x[2])), ' → ', el('b', '', man(x[3]))),
          el('td', pc < 0 ? 'down' : 'up', (pc > 0 ? '+' : '') + pc + '%'), el('td', 'by', by)));
      }
      o.slice(0, 8).forEach(row); s.append(t);
      if (o.length > 8) { var mb = el('button', 'more', '나머지 ' + (o.length - 8) + '칸 보기'); mb.type = 'button'; mb.addEventListener('click', function () { o.slice(8).forEach(row); mb.remove(); }); s.append(mb); }
    } else s.append(el('p', 'am-e', '지난 24시간 동안 바꾼 가격이 없습니다. 진도가 평소와 비슷하다는 뜻입니다.'));
    if (m.other) s.append(el('p', 'am-w', 'CMS가 아닌 곳에서 지난 24시간 동안 ' + m.other + '칸의 가격이 바뀌었습니다. 다른 자동 작업이 돌고 있는지 확인해 주세요.'));
    return s;
  }
  function md(d) { return +String(d).slice(5, 7) + '/' + +String(d).slice(8, 10); }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function results() {
    var r = X && X.results; if (!r) return null;
    var nm = ['8만원 미만', '8만원대', '9만원대', '10~11만원', '12~14만원', '15만원 이상'], w = add(el('section', 'rs'), el('h2', '', '가격대별 판매 결과'),
      el('p', 'hint', md(r.since) + '부터 지난 날짜를 모읍니다. 마지막으로 내놓은 손님 결제액(4채널 중 가장 낮은 값)과 결국 팔렸는지입니다.'));
    if (!r.total) { w.append(el('p', 'lead', '아직 지난 날짜가 쌓이지 않았습니다. 내일부터 하루씩 채워집니다.')); return w; }
    var t = el('table', 'tw'), h = el('tr'); ['손님 결제액', '내놓은 칸', '팔린 칸', '판매율'].forEach(function (x) { h.append(el('th', '', x)); }); t.append(h);
    r.bands.forEach(function (b) { var q = el('tr'); q.append(el('th', '', nm[b.b]), el('td', '', b.cells + '칸'), el('td', '', b.sold + '칸'), el('td', '', Math.round(b.sold / b.cells * 100) + '%')); t.append(q); });
    w.append(add(el('div', 'doc'), t), el('p', 'hint', '전체 ' + r.total + '칸 중 ' + r.sold + '칸 판매' + (r.changed && r.changed.cells ? ' · CMS로 가격을 바꾼 ' + r.changed.cells + '칸 중 ' + r.changed.sold + '칸 판매' : '')));
    return w;
  }
  /* 요금표: 결정 카드(왼쪽) + 2주 달력(오른쪽) + 객실별 흐름(아래). 휴대폰은 결정 카드가 먼저, 나머지는 펼쳐 본다 */
  var SK = 'staybut.cms.skip';
  function skips() { var t = D.rows[0] ? D.rows[0].snap || '' : '', o = {}; try { o = JSON.parse(localStorage.getItem(SK) || '{}'); } catch (e) {} var k = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); return o.day === k ? o.d || [] : []; }
  function skip(d) { var k = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), l = skips(); if (d && l.indexOf(d) < 0) l.push(d); try { localStorage.setItem(SK, JSON.stringify({ day: k, d: d ? l : [] })); } catch (e) {} }
  function mark(d) {
    document.querySelectorAll('.pv [data-d]').forEach(function (e) { e.classList.toggle('hl', e.dataset.d === d); });
    document.querySelectorAll('.pv-card').forEach(function (e) { e.classList.toggle('on', e.dataset.d === d); });
    var h = document.querySelector('.pv-cal th[data-d="' + d + '"]'), w = h && h.closest('.sc'); if (w) { var x = h.offsetLeft - 64 - (w.clientWidth - 64) / 2 + h.offsetWidth / 2; w.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); }
  }
  function price() {
    var ds = days(), m = X && X.morning, ch = m ? m.changes || [] : [];
    var rc = ch.length ? ch.map(function (x) { return { d: x[0], rn: x[1], a: x[2], b: x[3], w: x[6] && x[6] !== 'StayBUT 자동' ? x[6] : x[5] === 'StayBUT 자동' ? '자동' : 'CMS' }; })
      : (D.done || []).filter(function (r) { return r.ok; }).map(function (r) { return { d: r.stay_date, rn: r.room_number, a: r.guest_before, b: r.guest_now, w: '' }; });
    rc.sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : p.rn < q.rn ? -1 : 1; });
    var dn = rc.filter(function (x) { return x.b < x.a; }).length, up = rc.filter(function (x) { return x.b > x.a; }).length;
    // 머리: 제목 + 오늘 바뀐 건수
    var sm = el('div', 'sp-sum');
    add(sm, add(el('div'), el('span', '', '오늘 바뀐 가격'), el('b', '', rc.length + '건')), add(el('div', 'dn'), el('span', '', '내림'), el('b', '', dn + '건')), add(el('div', 'up'), el('span', '', '올림'), el('b', '', up + '건')));
    add(main, add(el('div', 'sp-top'), add(el('div'), el('h1', '', '요금표'), el('p', 'note', '손님 결제 금액 · 칸을 누르면 바로 고칩니다.' + (D.auto ? ' 자동 수정: ' + nextRun() : ''))), sm), stale());
    if (m && m.other) main.append(el('p', 'am-w', 'CMS가 아닌 곳에서 지난 24시간 동안 ' + m.other + '칸의 가격이 바뀌었습니다. 다른 자동 작업이 돌고 있는지 확인해 주세요.'));
    // 표: 날짜가 옆으로 쭉 이어진다
    var w = table(ds), nv = el('div', 'go');
    [['‹', -1, '이전 날짜'], ['›', 1, '다음 날짜']].forEach(function (x) { var g = el('button', 'btn', x[0]); g.type = 'button'; g.setAttribute('aria-label', x[2]); g.addEventListener('click', function () { w.scrollBy({ left: x[1] * (w.clientWidth - 64) / 2, behavior: 'smooth' }); }); nv.append(g); });
    var k = el('div', 'key'); [['k1', '판매됨'], ['k2', '빈방'], ['k3', '내리기 추천'], ['k4', '올리기 추천']].forEach(function (x) { var q = el('span'); q.append(el('i', x[0]), x[1]); k.append(q); });
    add(main, add(el('section', 'sp-tbl'), add(el('div', 'pv-h'), add(el('div'), el('h2', '', md(ds[0].d) + ' ~ ' + md(ds[ds.length - 1].d)), el('p', 'note', '옆으로 밀면 다음 날짜가 이어집니다.')), nv), w, k));
    w.scrollLeft = left_;
    // 오늘 바뀐 금액
    var sec = el('section', 'sp-chg'); sec.append(el('h2', '', '오늘 바뀐 금액'));
    if (!rc.length) sec.append(el('p', 'pv-empty', '지난 24시간 동안 바뀐 가격이 없습니다.'));
    else {
      var t = el('table', 'sp-t'), h = el('tr'); ['날짜', '객실', '이전', '바뀐 금액', '변동', '바꾼 사람'].forEach(function (x) { h.append(el('th', '', x)); }); t.append(h);
      rc.forEach(function (x) { var pc = x.a ? Math.round((x.b / x.a - 1) * 100) : 0; t.append(add(el('tr'), el('td', '', day(x.d)), el('td', '', x.rn + '호'), el('td', 'was', won(x.a)), el('td', 'now', won(x.b)), el('td', pc < 0 ? 'down' : 'up', (pc > 0 ? '+' : '') + pc + '%'), el('td', 'by', x.w || '-'))); });
      sec.append(add(el('div', 'sp-tw'), t));
    }
    main.append(sec);
  }
  /* 객실마다 30일 가격 흐름. 팔린 날은 옅은 띠, 빈방 가격은 면 그래프, 최저가는 점선 */
  function trend(ds) {
    var box = el('div', 'pv-trs'), W = 600, H = 120, T = 14, B = 22, NS = 'http://www.w3.org/2000/svg', gid = 0;
    function sv(t, a) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); return e; }
    RM.forEach(function (rn) {
      var rs = ds.map(function (x) { return x.r.filter(function (r) { return r.room_number === rn; })[0]; }), n = rs.length; if (!n) return;
      var vs = rs.map(function (r) { return r && r.state === 'open' && r.guest_now ? r.guest_now : null; }), fs = rs.map(function (r) { return r ? floor(r) : null; });
      var all = vs.concat(fs).filter(function (v) { return v > 0; }); if (!all.length) return;
      var lo = Math.min.apply(null, all) * .9, hi = Math.max.apply(null, all) * 1.06, step = W / n, X = function (i) { return (i + .5) * step; }, Y = function (v) { return T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B); };
      var g = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), id = 'pvg' + rn + (gid++);
      var df = sv('defs', {}), lg = sv('linearGradient', { id: id, x1: 0, x2: 0, y1: 0, y2: 1 }); lg.append(sv('stop', { offset: 0, 'stop-color': '#2563eb', 'stop-opacity': .22 }), sv('stop', { offset: 1, 'stop-color': '#2563eb', 'stop-opacity': 0 })); df.append(lg); g.append(df);
      // 팔린 날 띠 + 주말 표시
      rs.forEach(function (r, i) { if (r && r.state === 'sold') g.append(sv('rect', { x: i * step + .5, y: T - 6, width: step - 1, height: H - T - B + 6, fill: '#fde7d6', rx: 2 })); });
      rs.forEach(function (r, i) { var w = wd(ds[i].d); if (w === 5 || w === 6) g.append(sv('rect', { x: i * step + 1, y: H - B + 6, width: step - 2, height: 3, rx: 1.5, fill: '#cbd2dc' })); });
      // 최저가 점선
      var pf = ''; fs.forEach(function (v, i) { if (v) pf += (pf ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + Y(v).toFixed(1) + 'L' + ((i + 1) * step).toFixed(1) + ' ' + Y(v).toFixed(1); });
      g.append(sv('path', { d: pf, fill: 'none', stroke: '#9aa3af', 'stroke-width': 1.2, 'stroke-dasharray': '3 4', 'vector-effect': 'non-scaling-stroke' }));
      // 빈방 가격: 계단식 선과 아래 면
      var segs = [], cur = null; vs.forEach(function (v, i) { if (v) { if (!cur) { cur = []; segs.push(cur); } cur.push([i, v]); } else cur = null; });
      segs.forEach(function (sg) {
        var d = ''; sg.forEach(function (q, k) { var x0 = q[0] * step, x1 = x0 + step, y = Y(q[1]).toFixed(1); d += (k ? 'L' + x0.toFixed(1) + ' ' + y : 'M' + x0.toFixed(1) + ' ' + y) + 'L' + x1.toFixed(1) + ' ' + y; });
        var x0 = sg[0][0] * step, x1 = (sg[sg.length - 1][0] + 1) * step;
        g.append(sv('path', { d: d + 'L' + x1.toFixed(1) + ' ' + (H - B) + 'L' + x0.toFixed(1) + ' ' + (H - B) + 'Z', fill: 'url(#' + id + ')' }), sv('path', { d: d, fill: 'none', stroke: '#2563eb', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }));
      });
      g.append(sv('line', { x1: 0, x2: W, y1: H - B, y2: H - B, stroke: '#e5e8ec', 'vector-effect': 'non-scaling-stroke' }));
      var wrap = el('div', 'pv-cv'), lastX = -1, lastV = null, lastX0 = null; wrap.append(g);
      vs.forEach(function (v, i) {
        if (!v || v === lastV) return; if (i - lastX < 4 && lastX >= 0) return; lastX = i; lastV = v;
        var pv0 = lastX0, t = el('span', 'pv-lb' + (pv0 && v < pv0 ? ' dn' : pv0 && v > pv0 ? ' up' : ''), man(v)); lastX0 = v;
        t.style.left = Math.min(92, i / n * 100) + '%'; t.style.top = (Y(v) / H * 100) + '%'; wrap.append(t);
      });
      var fv = fs.filter(Boolean), fl0 = fv[fv.length - 1]; if (fl0) { var ft = el('span', 'pv-fl', '최저 ' + man(fl0)); ft.style.top = (Y(fl0) / H * 100) + '%'; wrap.append(ft); }
      var sold = rs.filter(function (r) { return r && r.state === 'sold'; }).length, now = vs.filter(Boolean)[0], lw = Math.min.apply(null, vs.filter(Boolean).concat([Infinity])), f = el('div', 'pv-tr1');
      var occ = el('i', 'pv-occ'); occ.append(el('em')); occ.firstChild.style.width = Math.round(sold / n * 100) + '%';
      add(f, add(el('div', 'pv-trh'), add(el('div'), el('b', '', rn + '호'), el('span', '', n + '일 중 ' + sold + '일 판매')), add(el('div', 'pv-trv'), el('strong', '', now ? man(now) : '만실'), el('small', '', now ? '가장 가까운 빈방' + (lw < now ? ' · 최저 ' + man(lw) : '') : '앞으로 30일'))), occ, wrap,
        add(el('div', 'pv-ax'), el('span', '', md(ds[0].d)), el('span', '', md(ds[Math.floor(n / 3)].d)), el('span', '', md(ds[Math.floor(n * 2 / 3)].d)), el('span', '', md(ds[n - 1].d))));
      box.append(f);
    });
    var lgd = add(el('div', 'pv-lgd'), add(el('span'), el('i', 'a')), '빈방 가격', add(el('span'), el('i', 'b')), '팔린 날', add(el('span'), el('i', 'c')), '최저가', add(el('span'), el('i', 'd')), '금·토');
    return add(el('div'), lgd, box);
  }
  /* 결정 카드의 '내리기/올리기': 그 날짜의 추천 객실을 한 번에. 한도 확인은 서버(cms-apply)가 객실마다 한다 */
  function whoField() { var wl = el('label', 'pf who', '바꾸는 사람'), wi = el('input'); wi.maxLength = 12; wi.autocomplete = 'off'; wi.placeholder = '예: 사장님, 팀장님'; try { wi.value = localStorage.getItem('staybut.cms.by') || ''; } catch (e) {} wl.append(wi); wl.i = wi; return wl; }
  function batch(rs) {
    var d = rs[0].stay_date, sure = false, busy = false; head(day(d) + ' · ' + rs.length + '개 객실');
    add(sheet, el('p', 'why', why(d) + '.'));
    var t = el('table'), h = el('tr'), out = []; ['객실', '지금', '바꿀 금액', ''].forEach(function (x) { h.append(el('th', '', x)); }); t.append(h);
    rs.forEach(function (r) { var z = el('td', 'st'); out.push(z); t.append(add(el('tr'), el('td', '', r.room_number + '호'), el('td', '', won(r.guest_now)), el('td', r.action, won(r.guest_new)), z)); });
    var wl = whoField(), m = el('p', 'msg'), ps = el('div', 'pinf'), b = el('button', 'btn main wide', '가격 반영'), no = el('button', 'btn wide', '취소'); b.type = no.type = 'button'; no.hidden = true; m.setAttribute('role', 'status');
    no.addEventListener('click', function () { sure = false; no.hidden = true; b.textContent = '가격 반영'; m.textContent = ''; });
    b.addEventListener('click', async function () {
      if (busy) return; var who = wl.i.value.trim();
      if (!who) { m.className = 'msg up'; m.textContent = '바꾸는 사람 이름을 적어주세요. 가격 기록에 남습니다.'; wl.i.focus(); return; }
      try { localStorage.setItem('staybut.cms.by', who); } catch (e) {}
      if (!sure) { sure = true; no.hidden = false; b.textContent = '바꾸기'; m.className = 'msg'; m.textContent = rs.length + '개 객실 가격을 바꿉니다. 네 채널에 바로 반영됩니다.'; return; }
      busy = true; b.disabled = true; no.hidden = true; wl.i.disabled = true; if (!(await may(ps))) { busy = false; b.disabled = false; return; }
      b.textContent = '보내는 중입니다'; m.className = 'msg'; m.textContent = '객실마다 채널에 들어갔는지 확인합니다. 1~2분쯤 걸립니다.'; var good = 0;
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i], q, x; out[i].textContent = '보내는 중'; out[i].className = 'st';
        try { q = await db.functions.invoke('cms-apply', { body: { date: r.stay_date, room: r.room_number, guest: r.guest_new, guest_now: r.guest_now, by: who } }); x = q.data; if (q.error) x = q.error.context && q.error.context.json ? await q.error.context.json() : null; } catch (e) { x = null; }
        if (x && x.sent && !x.sent.length) x = { error: 'refused' };
        if (x && x.ok) { good++; out[i].textContent = '완료'; out[i].className = 'st good'; }
        else { out[i].textContent = !x ? '결과 모름' : x.error ? (ERR[x.error] ? '안 됨' : '실패') : '확인 중'; out[i].className = 'st up'; out[i].title = x && x.error && ERR[x.error] || ''; }
        if (x && x.error === 'refused') break;
      }
      busy = false; b.hidden = true; H = {};
      m.className = good === rs.length ? 'msg good' : 'msg up'; m.textContent = ''; if (good === rs.length) m.append(tick());
      m.append(good === rs.length ? rs.length + '개 객실 모두 바꿨습니다. 4채널에 새 가격이 들어간 것을 확인했습니다.' : rs.length + '개 중 ' + good + '개를 바꿨습니다. 안 된 객실은 표에서 눌러 따로 확인해 주세요.');
      var z = await db.rpc('cms_board'); if (!z.error) { D = z.data; draw(); }
    });
    add(sheet, t, wl, m, ps, b, no); sheet.showModal();
  }
  /* 진도율: 날짜마다 지금 찬 비율과 평소 이맘때 비율을 나란히. 맨 위에 시스템이 어떻게 돌아가는지 설명 */
  function state(r) {
    var g = Math.round(r.pace - r.usual);
    if (r.sold === r.total) return ['full', '만실'];
    if (g >= 15) return ['fast', '평소보다 ' + g + '%p 빠름'];
    if (g <= -20) return ['slow', '평소보다 ' + -g + '%p 느림'];
    return ['', g === 0 ? '평소와 같음' : '평소와 비슷 (' + (g > 0 ? '+' : '') + g + '%p)'];
  }
  function act(rs) {
    var dn = rs.filter(function (r) { return r.action === 'down'; }).length, up = rs.filter(function (r) { return r.action === 'up'; }).length;
    return dn ? ['down', dn + '실 내리기'] : up ? ['up', up + '실 올리기'] : null;
  }
  var TG = { wd: '일반 평일', br: '연휴 직전 평일', we: '금·토', hol: '연휴 전날·연휴' }, TGW = { wd: '연휴와 상관없는 일~목 밤', br: '3일 안에 공휴일이 있는 월~목 밤 (징검다리)', we: '금·토 밤', hol: '다음 날이 공휴일이거나 연휴 중인 밤' };
  /* 근거: 같은 유형의 지난 날짜들이 같은 시점에 얼마나 찼고 결국 얼마나 팔렸나 */
  function ev(d) { return D.ev && D.ev.dates && D.ev.dates[d]; }
  function evLine(r, e) {
    if (!e || !e.n) return '';
    var g = Math.round(r.pace - e.at);
    return '지난 ' + TG[e.tg] + ' ' + e.n + '번: 이 시점 평균 ' + e.at + '%, 결국 ' + e.fin + '% 판매' + (r.sold < r.total ? ' → 지금은 ' + (g === 0 ? '같음' : Math.abs(g) + '%p ' + (g > 0 ? '빠름' : '느림')) : '');
  }
  function proof(x) {
    var r = x.r[0], e = ev(x.d), k = D.kinds && D.kinds[x.d], n = D.ev ? D.ev.rooms : r.total; head(day(x.d) + ' 근거');
    if (!e) { sheet.append(el('p', 'why', '비교할 지난 자료가 없습니다.')); sheet.showModal(); return; }
    var g = Math.round(r.pace - e.at), gu = Math.round(r.pace - r.usual);
    add(sheet, el('p', 'why', (k && k.h ? k.h + ' · ' : '') + kind(x.d) + ' · ' + (r.lead ? r.lead + '일 남음' : '오늘')),
      add(el('div', 'ev3'),
        add(el('div'), el('span', '', '지금'), el('b', '', r.sold + '/' + r.total + '실'), el('small', '', Math.round(r.pace) + '%')),
        add(el('div'), el('span', '', '최근 6주 평소'), el('b', '', Math.round(r.usual) + '%'), el('small', '', gu === 0 ? '같음' : (gu > 0 ? '+' : '') + gu + '%p')),
        add(el('div'), el('span', '', '지난 ' + TG[e.tg]), el('b', '', e.at + '%'), el('small', '', g === 0 ? '같음' : (g > 0 ? '+' : '') + g + '%p'))),
      el('h3', '', '이 날의 유형: ' + TG[e.tg]), el('p', 'hint', TGW[e.tg] + '. 6월부터 이런 날이 ' + e.n + '번 있었고, 숙박 ' + r.lead + '일 전에 평균 ' + e.at + '%가 차 있다가 결국 ' + e.fin + '%가 팔렸습니다.'));
    var t = el('table'), h = el('tr'); ['가까운 지난 날짜', r.lead + '일 전', '결국'].forEach(function (c) { h.append(el('th', '', c)); }); t.append(h);
    (e.near || []).forEach(function (z) { t.append(add(el('tr'), el('td', '', day(z.d)), el('td', '', z.at + '/' + n + '실'), el('td', z.fin >= n ? '' : 'down', z.fin + '/' + n + '실'))); });
    var c = e.n < 15 ? '지난 자료가 ' + e.n + '번뿐이라 참고만 하세요. 날짜가 쌓일수록 정확해집니다.' : '';
    var v = r.sold >= r.total ? '이미 다 팔렸습니다.' : g <= -20 ? '같은 유형의 지난 날짜보다 확실히 느립니다. 내리기를 검토할 만한 근거가 있습니다.' : g >= 15 ? '같은 유형의 지난 날짜보다 빠릅니다. 올리기를 검토할 만한 근거가 있습니다.' : '같은 유형의 지난 날짜와 비슷하게 차고 있습니다. 지금 가격을 바꿀 근거는 약합니다.';
    add(sheet, t, el('h3', '', '판단'), el('p', 'why', v + (c ? ' ' + c : '')));
    sheet.showModal();
  }
  function kpis(list) {
    var k = el('div', 'kpis' + (list[0] && list[0].slim ? ' slim' : ''));
    list.forEach(function (x) { add(k, add(el('div', 'kpi ' + (x.c || '')), add(el('span', '', x.l), x.bang ? el('i', 'bang', '!') : null), el('b', '', x.v), x.s ? el('small', '', x.s) : null)); });
    return k;
  }
  function nextRun() {
    var n = new Date(Date.now() + 9 * 3600000), h = n.getUTCHours() + n.getUTCMinutes() / 60;
    return h < 9 ? '오늘 오전 9시' : h < 21 ? '오늘 오후 9시' : '내일 오전 9시';
  }
  function pace() {
    var ds = days().filter(function (x) { return x.r[0].lead <= 30; }), B = D.basis || {}, ex = ds.filter(function (x) { return x.r[0].sold < x.r[0].total && x.r[0].lead > 0; })[0];
    add(main, el('h1', '', '진도율'), el('p', 'lead', '날짜마다 방이 얼마나 찼는지, 평소 이맘때와 비교해 봅니다. 이 차이로 가격을 올릴지 내릴지 정합니다.'), stale());

    /* 요약 */
    var cnt = { slow: 0, fast: 0, full: 0 }; ds.forEach(function (x) { var k = state(x.r[0])[0]; if (k) cnt[k]++; });
    var open = ds.filter(function (x) { return x.r[0].lead > 0; }), ap = 0, au = 0; open.forEach(function (x) { ap += x.r[0].pace; au += x.r[0].usual; });
    ap = open.length ? Math.round(ap / open.length) : 0; au = open.length ? Math.round(au / open.length) : 0;
    var slow = ds.filter(function (x) { return state(x.r[0])[0] === 'slow'; }).map(function (x) { return md(x.d); }), dn = (D.done || []).filter(function (r) { return r.ok; }).length;
    main.append(kpis([
      { l: '앞으로 30일 평균', v: ap + '%', s: '평소 ' + au + '% · ' + (ap - au >= 0 ? '+' : '') + (ap - au) + '%p', c: ap - au >= 0 ? 'good' : '' },
      { l: '평소보다 느린 날', v: cnt.slow + '일', s: slow.length ? slow.slice(0, 4).join(', ') + (slow.length > 4 ? ' 외' : '') : '없음', c: cnt.slow ? 'slow' : '', bang: cnt.slow > 0 },
      { l: '만실 · 빠른 날', v: cnt.full + '일 · ' + cnt.fast + '일', s: '앞으로 30일 중' },
      { l: '다음 자동 수정', v: D.auto ? nextRun().replace('오늘 ', '').replace('내일 ', '내일 ') : '꺼짐', s: (D.auto ? '켜짐' : '추천만 함') + ' · 오늘 ' + dn + '칸 바꿈', c: D.auto ? 'on' : 'off' }]));


    /* 보는 법 */
    var lg = el('div', 'key pk'); add(lg, add(el('span'), el('i', 'p1'), '지금 찬 비율'), add(el('span'), el('i', 'p2'), '평소 이맘때'), add(el('span'), el('i', 'p3'), '느림 (20%p 이상)'), add(el('span'), el('i', 'p4'), '빠름 (15%p 이상)'));
    var vb = null;
    if (D.ev && D.ev.types) {
      var vt = el('table', 'vt'), vh = el('tr'); ['날짜 유형', '지난 날짜', '7일 전', '3일 전', '결국', '1박 평균'].forEach(function (c) { vh.append(el('th', '', c)); }); vt.append(vh);
      ['wd', 'br', 'we', 'hol'].forEach(function (k) { var y = D.ev.types[k]; if (!y) return; vt.append(add(el('tr'), add(el('td'), el('b', '', TG[k]), el('small', '', TGW[k])), el('td', '', y.n + '일'), el('td', '', y.a7 + '%'), el('td', '', y.a3 + '%'), el('td', '', y.fin + '%'), el('td', '', man(y.adr)))); });
      var wb = D.ev.types.wd, bb = D.ev.types.br;
      vb = add(el('div', 'later'), el('h2', '', '검증: 날짜 유형별 실제 결과'), el('p', 'hint', md(D.ev.from) + '부터 지난 날짜를 유형별로 묶어, 숙박 며칠 전에 몇 %가 차 있었고 결국 몇 %가 팔렸는지 실제 예약으로 계산했습니다. 매일 다시 계산합니다.'), add(el('div', 'vtw'), vt),
        wb && bb ? el('p', 'vq', '"연휴 직전 평일(징검다리)은 안 팔린다"는 생각은 지금까지 자료로는 맞지 않았습니다. 지난 ' + bb.n + '번은 7일 전 ' + bb.a7 + '%, 결국 ' + bb.fin + '%로 일반 평일(' + wb.a7 + '%, ' + wb.fin + '%)보다 ' + (bb.fin >= wb.fin ? '오히려 잘 팔렸습니다' : '덜 팔렸습니다') + '. 다만 여름·가을 연휴뿐이고 크리스마스·연말은 처음이라 아직 확정할 수 없습니다.') : null);
    }
    add(main, el('h2', '', '날짜별 진도율'), el('p', 'hint', '날짜를 누르면 같은 유형의 지난 날짜와 비교한 근거가 나옵니다.'), lg);

    var w = el('div', 'wrap pl panel');
    ds.forEach(function (x) {
      var r = x.r[0], s = state(r), a = act(x.r), b = el('div', 'bar ' + s[0]), i = el('i'), u = el('u'), k = D.kinds && D.kinds[x.d];
      i.style.width = r.pace + '%'; u.style.left = r.usual + '%'; b.append(i, u); b.setAttribute('role', 'img'); b.setAttribute('aria-label', '지금 ' + Math.round(r.pace) + '%, 평소 ' + Math.round(r.usual) + '%');
      var row = el('button', 'pace ' + s[0]); row.type = 'button'; row.addEventListener('click', function () { proof(x); });
      add(w, add(row,
        add(el('div', 'pd'), el('b', k && k.h ? 'up' : wk(x.d) === 'su' ? 'up' : wk(x.d) === 'we' ? 'down' : '', day(x.d)), el('small', '', (k && k.h ? k.h + ' · ' : '') + kind(x.d) + ' · ' + (r.lead ? r.lead + '일 남음' : '오늘'))),
        add(el('div', 'pb'), b, el('small', '', '지금 ' + Math.round(r.pace) + '% · 평소 ' + Math.round(r.usual) + '%'), ev(x.d) ? el('small', 'evl', evLine(r, ev(x.d))) : null),
        add(el('div', 'ps'), el('b', '', r.sold + '/' + r.total + '실'), el('em', s[0], s[1]), a ? el('span', 'tag ' + a[0], a[1] + ' 추천') : null)));
    });
    main.append(w); if (vb) main.append(vb);
  }
  /* ── 기록: 월 달력과 가격 변경 이력(예전 프라이싱 탭). 손님가는 아고다(또는 공통)에 넣은 값 × 0.9 ── */
  var RM = ['101', '102', '201', '202', '301'], H = {}, M = null, DT = { weekday: '평일', weekend: '금·토', sunday: '일', holiday: '연휴' };
  function mv(m, n) { var d = new Date(m + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); }
  function next(d) { return new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10); }
  function fits(l, d, sun) {
    var t = l[5] || 'all', w = wd(d); if (t === 'all' || t === 'holiday') return true;
    return w > 4 ? t === 'weekend' : w === 0 ? (t === 'sunday' || (!sun && t === 'weekday')) : t === 'weekday';
  }
  function flow(h, d, n) {
    var a = h.logs.filter(function (l) { return l[2] <= d && l[3] >= d && (!l[4] || l[4] === '전체' || l[4] === n); }), sun = a.some(function (l) { return l[5] === 'sunday'; });
    a = a.filter(function (l) { return fits(l, d, sun); });
    var f = [], c = 0;
    a.forEach(function (l) {
      if (!l[8] || (l[6] && l[6].indexOf('아고다') < 0)) return;
      if (!f.length && l[9] === 'change' && l[7]) f.push({ g: Math.round(l[7] * 0.9), on: '' });
      var g = Math.round(l[8] * 0.9), z = f[f.length - 1]; if (z && z.g === g) return;
      if (z && l[9] === 'change') c++;
      f.push({ g: g, on: l[1], unk: /미상|소급/.test(l[10] || '') });
    });
    return { rows: a.filter(function (l) { return l[9] === 'change'; }), f: f, c: c };
  }
  function log() {
    M = M || D.today.slice(0, 8) + '01'; var m = M;
    add(main, el('h1', '', '기록'), el('p', 'lead', '날짜별로 얼마에 팔렸고 가격을 언제 바꿨는지 봅니다. 날짜를 누르면 자세히 나옵니다.'));
    var nav = el('div', 'mon'), p = el('button', 'btn', '‹'), n = el('button', 'btn', '›'); p.type = n.type = 'button'; p.setAttribute('aria-label', '이전 달'); n.setAttribute('aria-label', '다음 달');
    p.disabled = m <= '2026-07-01'; n.disabled = m >= mv(D.today.slice(0, 8) + '01', 12);
    p.addEventListener('click', function () { M = mv(m, -1); draw(); }); n.addEventListener('click', function () { M = mv(m, 1); draw(); });
    var box = el('div'); add(main, add(nav, p, el('b', '', m.slice(0, 4) + '년 ' + +m.slice(5, 7) + '월'), n), box); reco(); var rs = results(); if (rs) main.append(rs);
    if (H[m]) return hist(box, H[m]);
    box.append(el('p', 'empty', '불러오는 중입니다.'));
    Promise.resolve(db.rpc('cms_history', { p_month: m })).catch(function (e) { return { error: e }; }).then(function (r) {
      if (r.error && /cms_locked|JWT/.test(r.error.message || '')) return ask();
      if (!r.error) H[m] = r.data; if (!box.isConnected) return;
      box.textContent = ''; if (r.error) box.append(el('p', 'empty', '기록을 불러오지 못했습니다. 새로고침해 주세요.')); else hist(box, r.data);
    });
  }
  function hist(box, h) {
    var sold = {}, now = {}, sum = 0, cnt = 0, paid = 0, ds = [], left = 0; h.sold.forEach(function (x) { if (!sold[x.d + x.rn]) { cnt++; if (x.amt) { paid++; sum += x.amt; } } sold[x.d + x.rn] = x; }); h.now.forEach(function (x) { now[x.d + x.rn] = x.g; });
    for (var d = h.from; d <= h.to; d = next(d)) ds.push(d);
    var info = {}; ds.forEach(function (d) { RM.forEach(function (n) { var i = info[d + n] = flow(h, d, n); i.s = sold[d + n]; i.g = now[d + n] || (i.f.length ? i.f[i.f.length - 1].g : null); if (d >= h.today && !i.s) left++; }); });
    var c = el('div', 'sum'); [['팔린 방', cnt + '박'], ['가동률', Math.round(cnt / ds.length / 5 * 100) + '%'], ['1박 평균 판매가', paid ? man(sum / paid) : '-'], ['남은 빈방', left + '박']].forEach(function (x) { c.append(add(el('div'), el('span', '', x[0]), el('b', '', x[1]))); });
    box.append(c);
    function go(d) { detail(h, d, info); }
    function slot(d, n, t) { var i = info[d + n], e = el(t, i.s ? 's' : ''); e.append(man(i.s ? i.s.amt || null : i.g)); if (i.c) e.append(el('i', 'dot')); return e; }
    if (phone.matches) {
      var t = el('table', 'g h'), hr = el('tr'), tb = el('tbody'); hr.append(el('th', 'first')); RM.forEach(function (n) { var x = el('th'); x.scope = 'col'; x.append(el('b', '', n)); hr.append(x); });
      ds.forEach(function (d) { var q = el('tr'), x = el('th', wk(d)), b = el('button', '', md(d) + ' ' + WD[wd(d)]); x.scope = 'row'; b.type = 'button'; b.setAttribute('aria-label', day(d) + ' 자세히'); x.append(b); q.append(x); RM.forEach(function (n) { q.append(slot(d, n, 'td')); }); if (d === h.today) q.className = 'now'; q.addEventListener('click', function () { go(d); }); tb.append(q); });
      var cut = new Date(Date.parse(h.today) - 2 * 864e5).toISOString().slice(0, 10), old = h.from < cut && h.to >= h.today ? ds.filter(function (d) { return d < cut; }).length : 0;
      if (old) { var ob = el('button', 'more', '지난 ' + old + '일 보기'); ob.type = 'button'; for (var z = 0; z < old; z++) tb.children[z].hidden = true; ob.addEventListener('click', function () { [].forEach.call(tb.children, function (x) { x.hidden = false; }); ob.remove(); }); box.append(ob); }
      box.append(add(t, add(el('thead'), hr), tb));
    } else {
      var g = el('div', 'cal'); '월화수목금토일'.split('').forEach(function (w) { g.append(el('div', 'cw', w)); }); for (var k = (wd(h.from) + 6) % 7; k > 0; k--) g.append(el('div'));
      ds.forEach(function (d) {
        var b = el('button', 'cd' + (d === h.today ? ' now' : '')), q = RM.filter(function (n) { return info[d + n].s; }).length; b.type = 'button';
        b.append(add(el('span', 'ct'), el('b', wk(d) === 'su' ? 'up' : wk(d) === 'we' ? 'down' : '', String(+d.slice(8))), el('small', '', q + '/5')));
        RM.forEach(function (n) { var e = slot(d, n, 'span'); e.classList.add('cr'); e.prepend(el('small', '', n)); b.append(e); });
        b.addEventListener('click', function () { go(d); }); g.append(b);
      });
      box.append(g);
    }
    var key = el('div', 'key'), k1 = el('span'), k2 = el('span'), k3 = el('span'); k1.append(el('i', 'k1'), '판매된 금액(1박)'); k2.append(el('i', 'k2'), '빈방 가격'); k3.append(el('i', 'dot'), '가격을 바꾼 적 있음'); box.append(add(key, k1, k2, k3));
    var by = {}, chg = h.logs.filter(function (l) { return l[9] === 'change'; }); chg.forEach(function (l) { (by[l[1]] = by[l[1]] || []).push(l); });
    box.append(el('h2', 't', '가격 변경 이력 ' + chg.length.toLocaleString('ko-KR') + '건'), el('p', 'note', +h.from.slice(5, 7) + '월 숙박일의 가격을 바꾼 기록입니다. 금액은 채널에 넣은 값이라 손님이 내는 금액보다 높습니다.'));
    if (!chg.length) box.append(el('p', 'empty', '이 달은 가격을 바꾼 기록이 없습니다.'));
    Object.keys(by).sort().reverse().forEach(function (d) {
      var l = by[d], dn = l.filter(function (x) { return x[7] && x[8] < x[7]; }).length, up = l.filter(function (x) { return x[7] && x[8] > x[7]; }).length, e = el('details', 'hd'), su = el('summary');
      add(su, el('b', '', day(d)), el('span', '', [dn ? '내림 ' + dn : '', up ? '올림 ' + up : ''].filter(Boolean).join(' · ')), el('em', '', l.length + '건')); e.append(su);
      e.addEventListener('toggle', function () { if (e.open && e.children.length === 1) e.append(lines(h, l)); }); box.append(e);
    });
  }
  // 누가 바꿨나: 사람이 CMS에서 바꾼 건 그때 적은 이름, 나머지는 어디서 바뀌었는지
  function who(x) { var b = x[12], s = x[10] || ''; return b && b !== 'StayBUT 자동' ? b : s === 'StayBUT 자동' ? '자동' : s === 'StayBUT CMS' ? 'CMS (이름 없음)' : /Cowork/.test(s) ? 'Cowork' : s ? s.replace(/\(.*\)/, '').trim() || '기타' : '기타'; }
  function lines(h, l) {
    var w = el('div', 'hl'), g = {}, o = [], t = el('table'), r = el('tr'), nt = [];
    l.forEach(function (x) {
      var k = [x[2], x[3], x[4], x[5], x[7], x[8], x[1], who(x)].join('|'); if (!g[k]) { g[k] = { x: x, c: [] }; o.push(g[k]); }
      (x[6] ? x[6].split('·') : ['네 채널']).forEach(function (c) { if (g[k].c.indexOf(c) < 0) g[k].c.push(c); }); var n = h.notes[x[11]]; if (n && nt.indexOf(n) < 0) nt.push(n);
    });
    o.sort(function (p, q) { var a = p.x, b = q.x; return a[2] !== b[2] ? (a[2] < b[2] ? -1 : 1) : (a[4] || '') !== (b[4] || '') ? ((a[4] || '') < (b[4] || '') ? -1 : 1) : a[0] - b[0]; });
    ['숙박일', '객실', '채널', '가격', '', '바꾼 사람'].forEach(function (x) { r.append(el('th', '', x)); }); t.append(r);
    function put(q) { var x = q.x, pc = x[7] && x[8] ? Math.round((x[8] / x[7] - 1) * 1000) / 10 : null; t.append(add(el('tr'), el('td', '', (x[2] === x[3] ? md(x[2]) : md(x[2]) + '~' + md(x[3])) + (DT[x[5]] && x[2] !== x[3] ? ' ' + DT[x[5]] : '')), el('td', '', x[4] || '전체'), el('td', '', q.c.length > 3 ? '네 채널' : q.c.join(', ')), el('td', '', x[8] ? (x[7] ? man(x[7]) + ' → ' : '') + man(x[8]) : '-'), el('td', pc < 0 ? 'down' : pc > 0 ? 'up' : '', pc == null ? '' : (pc > 0 ? '+' : '') + pc + '%'), el('td', 'by' + (/자동|Cowork/.test(who(x)) ? ' sys' : ''), who(x)))); }
    o.slice(0, 30).forEach(put); w.append(t);
    if (o.length > 30) { var b = el('button', 'more', '나머지 ' + (o.length - 30) + '줄 보기'); b.type = 'button'; b.addEventListener('click', function () { o.slice(30).forEach(put); b.remove(); }); w.append(b); }
    if (nt.length) { var d = el('details', 'memo'); d.append(el('summary', '', '메모 ' + nt.length + '개 보기')); nt.forEach(function (n) { d.append(el('p', 'hn', n)); }); w.append(d); }
    return w;
  }
  function head(t) { sheet.textContent = ''; var x = el('button', 'x', '닫기'); x.type = 'button'; x.addEventListener('click', function () { sheet.close(); }); add(sheet, x, el('h2', '', t)); }
  function detail(h, d, info) {
    head(day(d)); var all = {};
    RM.forEach(function (n) {
      var i = info[d + n], s = i.s; i.rows.forEach(function (l) { all[l[0]] = l; });
      var q = el('div', 'dr'); q.append(add(el('p'), el('b', '', n + '호'), el('span', '', s ? '판매 ' + man(s.amt || null) + ' · ' + (s.ch || '') + (s.n > 1 ? ' · ' + s.n + '박' : '') : d < h.today ? '안 팔림' : '빈방 ' + man(i.g))));
      if (s && s.on) q.append(el('p', 'why2', md(s.on) + ' 예약 · 숙박 ' + Math.max(0, Math.round((Date.parse(s.ci) - Date.parse(s.on)) / 864e5)) + '일 전'));
      if (i.f.length) q.append(el('p', 'why2', '가격 ' + i.f.map(function (f) { return man(f.g) + (f.on ? ' (' + md(f.on) + (f.unk ? ' 확인' : '') + ')' : ''); }).join(' → ')));
      sheet.append(q);
    });
    var l = Object.keys(all).map(function (k) { return all[k]; }).sort(function (a, b) { return a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : b[0] - a[0]; });
    sheet.append(el('p', 'why2', "가격은 손님이 내는 금액(아고다 기준), 날짜는 바꾼 날입니다. '확인'은 실제로 바꾼 날을 모르는 값입니다."));
    if (l.length) { var e = el('details', 'hd'); e.append(add(el('summary'), el('b', '', '채널별 기록'), el('span'), el('em', '', l.length + '건'))); e.addEventListener('toggle', function () { if (e.open && e.children.length === 1) e.append(lines(h, l)); }); sheet.append(e); }
    sheet.showModal();
  }
  function reco() {
    add(main, el('h2', 't', '추천 기록'), el('p', 'note', '하루 두 번, 오전 9시와 오후 5시에 추천을 저장하고 실제로 팔렸는지 맞춰 봅니다. 지금까지 ' + D.log_days + '일 쌓였습니다.'));
    if (!D.log.length) { main.append(el('p', 'note', '아직 수정 추천이 나온 적이 없습니다. 추천이 나오면 여기에 결과와 함께 쌓입니다.')); return; }
    var w = el('div', 'rows wrap');
    D.log.forEach(function (r) {
      var res = r.result === 'sold' ? '판매됨' + (r.amt ? ' ' + man(r.amt) : '') : r.result === 'empty' ? '안 팔림' : '판매 중';
      add(w, add(el('div', 'row'), el('b', '', day(r.stay_date) + ' · ' + r.room_number),
        el('span', '', md(r.reco_date) + (r.slot === 17 ? ' 오후' : ' 오전') + ' 추천 ' + man(r.guest_now) + ' → ' + man(r.guest_new) + (r.guest_last ? ' · 마지막 가격 ' + man(r.guest_last) : '')), el('em', '', res)));
    });
    main.append(w);
  }
  function set() {
    var skip = D.skip.slice().sort(), sea = Object.assign({}, D.seasons), F = { low: D.floors_low, mid: D.floors, high: D.floors_high }, inp = { low: {}, mid: {}, high: {} }, K = ['low', 'mid', 'high'];
    add(main, el('h1', '', '설정'), el('p', 'lead', '여기서 정한 범위 안에서만 가격을 추천하고 바꿉니다.'), el('h2', '', '자동 가격 수정'));
    var au = el('div', 'auto ' + (D.auto ? 'on' : 'off')), ab = el('button', 'tg'), as = el('div', 'pinf'), am = el('p', 'msg'), sure = false; ab.type = 'button'; ab.setAttribute('role', 'switch'); ab.setAttribute('aria-checked', D.auto ? 'true' : 'false'); ab.setAttribute('aria-label', '자동 가격 수정'); ab.append(el('span', 'tg-t', 'ON'), el('span', 'tg-f', 'OFF'), el('i')); am.setAttribute('role', 'status');
    ab.addEventListener('click', async function () {
      if (!D.auto && !sure) { sure = true; ab.classList.add('ask'); am.className = 'msg'; am.textContent = '켜면 판매 가격이 자동으로 변경됩니다. 한 번 더 누르면 켜집니다.'; return; }
      ab.disabled = true; am.textContent = ''; if (!(await may(as))) return; var r; try { r = await db.rpc('cms_auto_set', { p_on: !D.auto }); } catch (e) { r = { error: e }; } ab.disabled = false;
      if (r.error) { am.className = 'msg up'; am.textContent = '바꾸지 못했습니다. 다시 눌러주세요.'; return; } D.auto = !D.auto; draw();
    });
    add(main, add(au, add(el('div', 'auto-h'), el('b', '', D.auto ? '켜져 있습니다' : '꺼져 있습니다'), ab), add(el('p'), el('span', '', D.auto ? '판매 가격이 자동으로 변경됩니다. 매일 오전 9시, 오후 9시에 진도율을 보고 바꿉니다. 컴퓨터가 꺼져 있어도 서버에서 돌고, 바꾼 내용과 근거는 기록에 남습니다.' : '지금은 추천만 하고 판매 가격은 바뀌지 않습니다.'))), as, am);
    var ft = el('table', 'fl'), fh = el('tr'); fh.append(el('th', '', '객실')); K.forEach(function (k) { fh.append(el('th', '', SN[k])); }); ft.append(fh);
    Object.keys(D.floors).sort().forEach(function (n) {
      var q = el('tr'), th = el('th', '', n + '호'); th.scope = 'row'; q.append(th);
      K.forEach(function (k) { var i = el('input'); i.inputMode = 'numeric'; i.setAttribute('aria-label', n + '호 ' + SN[k] + ' 최저가'); i.value = (+F[k][n]).toLocaleString('ko-KR'); inp[k][n] = i; q.append(add(el('td'), i)); }); ft.append(q);
    });
    var mo = el('div', 'mo'); for (var j = 1; j <= 12; j++) (function (j) {
      var x = el('button'); x.type = 'button'; function p() { x.textContent = ''; x.className = sea[j]; add(x, el('b', '', j + '월'), el('span', '', SN[sea[j]])); } x.addEventListener('click', function () { sea[j] = K[(K.indexOf(sea[j]) + 1) % 3]; p(); }); p(); mo.append(x);
    })(j);
    var c = el('div', 'chips'), m = el('span'), b = el('button', 'btn main', '저장'), bs = el('div', 'pinf'); m.setAttribute('role', 'status');
    function chips() {
      c.textContent = ''; skip.forEach(function (d) { var x = el('button', '', d.slice(0, 4) + '. ' + day(d) + '  ×'); x.type = 'button'; x.setAttribute('aria-label', d + ' 빼기'); x.addEventListener('click', function () { skip = skip.filter(function (y) { return y !== d; }); chips(); }); c.append(x); });
      var n = el('input'); n.type = 'date'; n.setAttribute('aria-label', '날짜 추가'); n.min = D.today; var a = el('button', '', '날짜 추가'); a.type = 'button'; a.addEventListener('click', function () { if (n.value && skip.indexOf(n.value) < 0) { skip.push(n.value); skip.sort(); chips(); } }); c.append(n, a);
    }
    chips(); b.type = 'button';
    b.addEventListener('click', async function () {
      var o = { low: {}, mid: {}, high: {} }, bad = false; K.forEach(function (k) { Object.keys(inp[k]).forEach(function (n) { var v = +inp[k][n].value.replace(/[^\d]/g, ''); o[k][n] = v; if (v < 70000 || v > 2000000) bad = true; }); });
      if (bad) { m.className = 'up'; m.textContent = '최저가는 7만 원 이상으로 적어주세요.'; return; }
      b.disabled = true; m.className = ''; m.textContent = ''; if (!(await may(bs))) return; m.textContent = '저장하는 중입니다.';
      var r; try { r = await db.rpc('cms_save_all', { p_low: o.low, p_mid: o.mid, p_high: o.high, p_skip: skip, p_seasons: sea }); } catch (e) { r = { error: e }; } b.disabled = false;
      if (r.error && /cms_locked/.test(r.error.message || '')) return ask();
      m.className = r.error ? 'up' : ''; m.textContent = r.error ? '저장하지 못했습니다. 다시 눌러주세요.' : '저장했습니다.';
      if (!r.error) { var q = await db.rpc('cms_board'); if (!q.error) D = q.data; }
    });
    var ul = el('ul', 'rules'); ['빈 방은 남은 날짜에 따라 내리고, 체크인이 가까울수록 더 크게 내립니다. 최저가 아래로는 내려가지 않습니다.', '평소보다 빨리 차면 올립니다.', '직접 고친 가격은 자동으로 바꾸지 않습니다.', '취소로 오늘·내일 방이 다시 열리면 2분 안에 바로 내립니다.', '자세한 할인 폭은 설정의 운영 규칙에 있습니다.'].forEach(function (x) { ul.append(el('li', '', x)); });
    var hl = el('p', 'note', (D.holidays || []).map(function (h) { return md(h.d) + ' ' + h.n; }).join(' · '));
    var dv = el('div', 'rows'), pb = el('div'), pg = el('button', 'btn', '간편비밀번호 바꾸기'); pg.type = 'button'; pb.append(pg);
    pg.addEventListener('click', function () { pb.textContent = ''; pb.append(pinForm(function () { pb.textContent = ''; pb.append(pg, el('p', 'note', '간편비밀번호를 정했습니다.')); })); });
    add(main, el('h2', '', '객실별 최저가'), el('p', 'hint', '손님 결제액(원) 기준입니다. 4채널 중 손님 결제액이 가장 낮은 채널도 이 금액 아래로는 내려가지 않습니다. 시기별로 따로 정할 수 있습니다.'), ft, el('h2', '', '성수기와 비수기'), el('p', 'hint', '달을 누르면 비수기, 보통 시기, 성수기로 바뀝니다.'), mo, el('h2', '', '직접 정할 날'), el('p', 'hint', '이 날짜는 추천도 자동 수정도 하지 않습니다.'), c, bs, add(el('div', 'save'), b, m), el('h2', '', '가격 규칙'), ul, el('h2', '', '미리 반영한 공휴일'), hl, el('h2', '', '간편비밀번호'), el('p', 'hint', '처음 열 때와 가격이나 설정을 바꿀 때 누르는 숫자 6자리입니다. 5번 틀리면 잠깁니다.'), pb, el('h2', '', '번호를 정할 수 있는 기기'), el('p', 'hint', '간편비밀번호는 승인한 기기에서만 새로 정할 수 있습니다. 승인할 때 얼굴이나 지문을 확인합니다.'), dv); devs(dv);
  }
  async function devs(box, note) {
    var r; try { r = await db.rpc('cms_devices'); } catch (e) { r = { error: e }; } if (!box.isConnected) return; box.textContent = '';
    if (r.error) { box.append(el('p', 'note', '기기를 불러오지 못했습니다. 새로고침해 주세요.')); return; }
    var n = r.data.filter(function (x) { return x.ok; }).length, m = el('p', 'note', note || ''); m.setAttribute('role', 'status');
    r.data.forEach(function (x) {
      var at = new Date(x.at), q = el('div', 'row dev'), b = el('button', 'btn' + (x.ok ? '' : ' main'), x.ok ? '승인 취소' : '승인'), sure = false; b.type = 'button'; b.hidden = x.ok && n < 2;
      b.addEventListener('click', async function () {
        if (!sure) { sure = true; b.textContent = x.ok ? '정말 취소' : '내 기기 맞음'; m.textContent = x.ok ? '취소하면 이 기기로는 번호를 새로 정할 수 없습니다.' : '본인이나 팀장님이 등록한 기기인지 확인하고 한 번 더 눌러주세요.'; return; }
        b.disabled = true; var f = await face(), z = f ? null : await db.rpc('cms_device_set', { p_id: x.id, p_ok: !x.ok });
        devs(box, f || (z.error ? '바꾸지 못했습니다. 다시 눌러주세요.' : x.ok ? '승인을 취소했습니다.' : '승인했습니다.'));
      });
      box.append(add(q, el('b', '', x.name || '이름 없는 기기'), el('span', '', (at.getMonth() + 1) + '/' + at.getDate() + ' 등록 · ' + (x.ok ? '승인됨' : '승인 대기')), b));
    });
    box.append(m);
  }
  var ERR = { locked: '확인 시간이 지났습니다. 닫고 다시 해주세요. 가격은 그대로입니다.', refused: '채널 연동이 가격 수정을 받지 않았습니다. 연동 설정에서 쓰기 권한을 확인해 주세요. 가격은 그대로입니다.', changed: '그 사이 가격이 바뀌었습니다. 닫았다가 다시 열어주세요.', floor: '최저가보다 낮습니다.', step: '한 번에 30%까지만 바꿀 수 있습니다.', same: '지금과 같은 가격입니다.', no_price: '판매 가격을 읽지 못했습니다. 잠시 뒤 다시 해주세요.', not_open: '판매가 닫힌 날입니다.' };
  function floor(r) { var k = D.kinds && D.kinds[r.stay_date], f = k && k.s === 'low' ? D.floors_low : k && k.s === 'high' ? D.floors_high : D.floors; return +f[r.room_number]; }
  function open(r) {
    var mv = r.action === 'down' || r.action === 'up', fl = floor(r), now = r.guest_now, sure = false, busy = false;
    head(day(r.stay_date) + ' · ' + r.room_number + '호');
    add(sheet, el('p', 'why', r.reason + '. ' + r.total + '실 중 ' + r.sold + '실 판매' + (r.lead <= 30 ? ', 평소 이맘때 ' + Math.round(r.usual) + '%.' : '.')), add(el('p', 'big'), el('span', '', won(now)), el('small', '', '지금 손님이 내는 금액')));
    var wl = el('label', 'pf who', '바꾸는 사람'), wi = el('input'); wi.maxLength = 12; wi.autocomplete = 'off'; wi.placeholder = '예: 사장님, 팀장님'; try { wi.value = localStorage.getItem('staybut.cms.by') || ''; } catch (e) {} wl.append(wi);
    var lb = el('label', 'pf', '바꿀 금액'), i = el('input'), m = el('p', 'msg'), b = el('button', 'btn main wide', '가격 반영'), t = el('table'), no = el('button', 'btn wide', '취소'), ps = el('div', 'pinf');
    i.inputMode = 'numeric'; i.autocomplete = 'off'; i.value = (mv ? r.guest_new : now).toLocaleString('ko-KR'); lb.append(i); b.type = no.type = 'button'; no.hidden = true; m.setAttribute('role', 'status');
    var ch = el('div', 'chips'); [-10, -5, 5, 10].forEach(function (p) { var c = el('button', '', (p > 0 ? '+' : '') + p + '%'); c.type = 'button'; c.addEventListener('click', function () { if (busy) return; i.value = Math.max(70000, Math.round(now * (1 + p / 100) / 100) * 100).toLocaleString('ko-KR'); calc(); }); ch.append(c); });
    function val() { return +i.value.replace(/[^\d]/g, ''); }
    function calc() {
      sure = false; no.hidden = true; b.textContent = '가격 반영'; var v = val(), e = v < 70000 ? '7만 원보다 낮게는 바꿀 수 없습니다.' : Math.abs(v / now - 1) > 0.3 ? ERR.step : '';
      m.className = e ? 'msg up' : 'msg'; m.textContent = e || (v < fl ? '최저가 ' + won(fl) + '보다 낮습니다. 직접 고치는 것이라 그대로 반영할 수 있습니다.' : ''); b.disabled = !!e || v === now; t.textContent = '';
      var h = el('tr'); ['채널에 넣는 값', '지금', '바뀐 뒤'].forEach(function (n) { h.append(el('th', '', n)); }); t.append(h);
      (r.prices || []).forEach(function (p) { var n = v === now || e ? p.now : Math.ceil(p.now * v / now / 100 - 1e-6) * 100; t.append(add(el('tr'), el('td', '', CH[p.ch] || p.ch), el('td', '', won(p.now)), el('td', n < p.now ? 'down' : n > p.now ? 'up' : '', won(n)))); });
    }
    i.addEventListener('input', calc); i.addEventListener('blur', function () { if (val()) i.value = val().toLocaleString('ko-KR'); }); no.addEventListener('click', calc);
    b.addEventListener('click', async function () {
      if (busy) return; var v = val(), who = wi.value.trim();
      if (!who) { m.className = 'msg up'; m.textContent = '바꾸는 사람 이름을 적어주세요. 가격 기록에 남습니다.'; wi.focus(); return; }
      try { localStorage.setItem('staybut.cms.by', who); } catch (e) {}
      if (!sure) { sure = true; no.hidden = false; b.textContent = '바꾸기'; m.className = 'msg'; m.textContent = won(now) + '에서 ' + won(v) + '으로 바꿉니다.' + (v < fl ? ' 최저가 ' + won(fl) + '보다 낮은 값입니다.' : '') + ' 네 채널에 바로 반영됩니다.'; return; }
      busy = true; b.disabled = i.disabled = true; no.hidden = true; if (!(await may(ps))) return;
      b.textContent = '보내는 중입니다'; m.textContent = '채널에 들어갔는지 확인까지 20초쯤 걸립니다.';
      var q, x; try { q = await db.functions.invoke('cms-apply', { body: { date: r.stay_date, room: r.room_number, guest: v, guest_now: now, by: who } }); x = q.data; if (q.error) x = q.error.context && q.error.context.json ? await q.error.context.json() : null; } catch (e) { x = null; }
      if (x && x.sent && !x.sent.length) x = { error: 'refused' };
      busy = false; b.hidden = true; ch.hidden = true; H = {};
      if (x && x.ok) { m.className = 'msg good'; m.textContent = ''; m.append(tick(), '바꿨습니다. 4채널에 새 가격이 들어간 것을 확인했습니다.'); }
      else { m.className = 'msg up'; m.textContent = !x ? '결과를 받지 못했습니다. 잠시 뒤 가격을 다시 확인해 주세요.' : x.error ? ERR[x.error] || '바꾸지 못했습니다. 잠시 뒤 다시 해주세요.' : x.failed && x.failed.length ? x.failed.map(function (c) { return CH[c] || c; }).join(', ') + '에는 들어가지 않았습니다. 잠시 뒤 다시 확인해 주세요.' : '접수됐지만 아직 새 가격이 보이지 않습니다. 몇 분 뒤 다시 확인해 주세요.'; }
      if (x && x.logged === false) m.append(' 이력 저장은 되지 않았습니다.');
      if (x && !x.error) { var z = await db.rpc('cms_board'); if (!z.error) { D = z.data; draw(); } }
    });
    calc(); add(sheet, lb, ch, wl, t, m, ps, b, no); sheet.showModal(); if (document.activeElement === i) i.blur();
  }
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  /* 운영 규칙: 서버(cms_doc)에 저장된 문서를 그린다. 공개 저장소에 내용이 남지 않도록 코드에 넣지 않는다 */
  function howBox() {
    var ds = days().filter(function (x) { return x.r[0].lead <= 30; }), B = D.basis || {}, ex = ds.filter(function (x) { return x.r[0].sold < x.r[0].total && x.r[0].lead > 0; })[0];
    var how = el('section', 'how open');
    var st = el('ol', 'steps');
    [['판매 가격 읽기', '예약은 매분, 채널별 판매 가격은 매시간 10분에 읽어옵니다.'],
     ['평소 이맘때 계산', '최근 6주 예약' + (B.recent ? ' ' + B.recent + '건' : '') + '으로 "숙박 며칠 전에 보통 몇 % 차 있었나"를 판단할 때마다 새로 계산합니다. 다음 날이 쉬는 날(금·토·공휴일 전날)과 평일은 손님이 예약하는 시기가 달라 따로 계산합니다.'],
     ['지금과 비교', '날짜마다 지금 찬 비율(팔린 방 ÷ 5실)과 평소 비율의 차이를 봅니다. 그 차이가 진도율 탭의 막대입니다.'],
     ['가격 정하기', '빈 방은 남은 날짜와 평일·주말에 따라 내리고, 평소보다 빨리 차면 올립니다. 이렇게 정해진 규칙으로 올리기·내리기·그대로를 정합니다. 최저가 아래로는 절대 내리지 않습니다.'],
     ['가격 반영', D.auto ? '판매 가격이 자동으로 변경됩니다. 매일 오전 9시, 오후 9시에 네 채널 가격을 같은 비율로 바꿉니다.' : '지금은 자동 수정이 꺼져 있어 추천만 합니다. 요금표에서 직접 바꾸거나 설정에서 자동 수정을 켜면 됩니다.'],
     ['기록과 확인', '바꾼 가격과 이유는 요금표·기록에 남고, 그 방이 실제로 팔렸는지 맞춰 봅니다. 바꾼 날짜는 하루 이상 지켜봅니다.']]
    .forEach(function (x) { add(st, add(el('li'), el('b', '', x[0]), el('span', '', x[1]))); });
    var exp = null;
    if (ex) {
      var r = ex.r[0], s0 = state(r), a0 = act(ex.r), g = Math.round(r.pace - r.usual);
      exp = add(el('div', 'eg'), el('b', '', '예시 · ' + day(ex.d) + ' (' + kind(ex.d) + ')'),
        el('p', '', r.lead + '일 남았습니다. 최근 6주 동안 ' + (D.kinds && D.kinds[ex.d] && D.kinds[ex.d].k !== 'wd' ? '쉬는 날 전날' : '평일') + '은 ' + r.lead + '일 전에 보통 ' + Math.round(r.usual) + '%가 차 있었습니다.'),
        el('p', '', '지금은 5실 중 ' + r.sold + '실, ' + Math.round(r.pace) + '%입니다. 평소보다 ' + (g >= 0 ? g + '%p 빠르고' : -g + '%p 느리고') + ', 그래서 ' + (a0 ? a0[1] + '를 추천합니다.' : '그대로 둡니다. (' + (ex.r.filter(function (x) { return x.state === 'open'; })[0] || {}).reason + ')')));
    }
    return add(how, el('h2', '', '이 시스템은 이렇게 돌아갑니다'), st, exp, el('p', 'src', '자료: 예약 ' + (B.total || '-') + '건 (' + (B.from ? md(B.from) : '-') + '부터, 다가올 예약 ' + (B.future || 0) + '건 포함). 손님 이름·연락처는 쓰지 않고 날짜·객실·금액만 씁니다.'));
  }
  function rule() {
    add(main, el('h1', '', '운영 규칙'), el('p', 'lead', '가격을 정하는 전제와 자동 수정이 따르는 규칙입니다. 자동 수정은 이 규칙 그대로 돌아갑니다.'));
    main.append(kpis([
      { slim: 1, l: '하한선 (손님 결제액)', v: man(+D.floors_low['101']), s: '비수기 기준 · 301호 ' + man(+D.floors_low['301']) },
      { l: '자동 수정', v: '오전 9시 · 오후 9시', s: D.auto ? '켜짐 · 서버에서 자동' : '꺼짐 · 추천만 함', c: D.auto ? 'on' : 'off' },
      { l: '한 번에 움직이는 폭', v: '−15% ~ +10%', s: '한 번에 최대 12칸' },
      { l: '바꾼 뒤 지켜보기', v: '1~2일', s: '바꾼 칸은 잠시 대기' }]));
    main.append(howBox());
    var b = D.doc && D.doc.body; if (!b) { main.append(el('p', 'hint', '아직 저장된 규칙이 없습니다.')); return; }
    var box = el('article', 'doc'), ls = b.split('\n'), i = 0;
    function cells(l) { return l.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); }
    while (i < ls.length) {
      var l = ls[i];
      if (!l.trim()) { i++; continue; }
      if (/^# /.test(l)) { i++; continue; }
      var m = l.match(/^(#{2,3}) (.*)/); if (m) { box.append(el(m[1].length === 2 ? 'h2' : 'h3', '', m[2])); i++; continue; }
      if (/^\|/.test(l)) {
        var t = el('table'), first = true;
        while (i < ls.length && /^\|/.test(ls[i])) { if (!/^\|[\s\-|]+\|$/.test(ls[i])) { var tr = el('tr'); cells(ls[i]).forEach(function (c) { tr.append(el(first ? 'th' : 'td', '', c)); }); t.append(tr); first = false; } i++; }
        box.append(add(el('div', 'tw'), t)); continue;
      }
      if (/^- /.test(l)) { var u = el('ul'); while (i < ls.length && /^- /.test(ls[i])) { u.append(el('li', '', ls[i].slice(2))); i++; } box.append(u); continue; }
      var ps = []; while (i < ls.length && ls[i].trim() && !/^(#|\||- )/.test(ls[i])) { ps.push(ls[i]); i++; } box.append(el('p', '', ps.join(' ')));
    }
    var toc = el('nav', 'toc'); toc.setAttribute('aria-label', '목차'); toc.append(el('b', '', '목차'));
    box.querySelectorAll('h2').forEach(function (h, j) { h.id = 'r' + j; var a = el('a', '', h.textContent); a.href = '#rule'; a.addEventListener('click', function (e) { e.preventDefault(); h.scrollIntoView({ behavior: 'smooth' }); }); toc.append(a); });
    main.append(add(el('div', 'docw'), toc, box));
    if (D.doc.at) main.append(el('p', 'src', '마지막 수정 ' + new Date(D.doc.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })));
  }
  /* ── 대시보드: 서버(cms_report)가 준 달별 합계만 그린다. 손님 정보는 없다 ── */
  var FR = true, CC = { booking: '#6ba0ff', airbnb: '#ff7f66', agoda: '#b79bff', expedia: '#ffc25c', direct: '#9fb0c2' }, CN = { booking: '부킹닷컴', airbnb: '에어비앤비', agoda: '아고다', expedia: '익스피디아', direct: '직접 예약' };
  var IC = { won: '<path d="M4 7l4 11 4-11 4 11 4-11M3 12h18"/>', pie: '<path d="M12 4a8 8 0 1 0 8 8h-8z"/><path d="M15 3.5A8 8 0 0 1 20.5 9H15z"/>', bed: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>', tag: '<path d="M4 12V5h7l9 9-7 7z"/><circle cx="8" cy="9" r="1.2"/>' };
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function mon_(k) { return +k.slice(5) + '월'; }
  function slows() { return days().filter(function (x) { return x.r[0].lead <= 30 && state(x.r[0])[0] === 'slow'; }); }
  function bar(r, s) { var b = el('div', 'bar ' + s[0]), i = el('i'), u = el('u'); i.style.width = r.pace + '%'; u.style.left = r.usual + '%'; b.append(i, u); b.setAttribute('role', 'img'); b.setAttribute('aria-label', '지금 ' + Math.round(r.pace) + '%, 평소 ' + Math.round(r.usual) + '%'); return b; }
  function home() {
    var now = new Date(D.got || Date.now()), hh = now.getHours();
    var hd = add(el('div', 'dhd'), add(el('div', 'hd-t'), el('h1', '', '대시보드'), el('p', 'note', '스테이벗 성수 · ' + day(D.today) + ' ' + (hh < 12 ? '오전 ' : '오후 ') + (hh % 12 || 12) + '시 ' + String(now.getMinutes()).padStart(2, '0') + '분 기준')));
    main.append(hd); var st = stale(); if (st) main.append(st);
    if (!RP || RP.err || !RP.months.length) { main.append(el('p', 'empty', !RP ? '불러오는 중입니다.' : RP.err ? '숫자를 불러오지 못했습니다. 새로고침해 주세요.' : '아직 쌓인 예약이 없습니다.')); return; }
    var L = RP.months, ix = L.findIndex(function (x) { return x.mm === (MM || RP.month); }); if (ix < 0) ix = L.length - 1;
    var M = L[ix], P = L[ix - 1], fut = M.mm > RP.month, cmp = !fut && P && /-01$/.test(P.from), oc = Math.round(M.sold / M.cap * 100);
    var per = el('div', 'per'); [['‹', -1, '이전 달'], ['›', 1, '다음 달']].forEach(function (x, j) { var b = el('button', 'btn ic', x[0]); b.type = 'button'; b.setAttribute('aria-label', x[2]); b.disabled = !L[ix + x[1]]; b.addEventListener('click', function () { MM = L[ix + x[1]].mm; draw(); }); if (j) per.append(el('b', '', M.mm.slice(0, 4) + '년 ' + mon_(M.mm))); per.append(b); });
    var pr = el('button', 'btn main rpt', '보고서로 저장'); pr.type = 'button'; pr.addEventListener('click', function () { window.print(); }); add(hd, per, pr);
    function vs(v, u) { var t = el('span', '', mon_(P.mm) + '보다 '); t.append(el('b', v >= 0 ? 'good' : 'bad', (v >= 0 ? '+' : '') + v + u)); return t; }
    function bt(a, b, c) { var t = el('span', '', a); t.append(el('b', '', b), c || ''); return t; }
    var k4 = el('div', 'k4 k3');
    [['won', fut ? '지금까지 잡힌 매출' : '매출', num(M.gross), '원', M.target ? bt('목표 ' + num(M.target / 1e4) + '만원의 ', Math.round(M.gross / M.target * 100) + '%') : cmp ? vs(Math.round((M.gross / P.gross - 1) * 100), '%') : bt('예약 ', M.count + '건')],
     ['pie', '수수료 뺀 금액', num(M.net), '원', bt('채널 수수료 ', num(M.gross - M.net) + '원')],
     ['tag', '1박 평균', M.nights ? num(M.gross / M.nights) : '-', '원', cmp && M.nights && P.nights ? vs(Math.round((M.gross / M.nights / (P.gross / P.nights) - 1) * 100), '%') : bt('예약 ', M.count + '건')]
    ].forEach(function (x) { var t = el('div', 't'); t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[x[0]] + '</svg>'; t.append(x[1]); var v = el('strong', '', String(x[2])); v.append(el('small', '', x[3])); k4.append(add(el('div', 'kc'), t, v, add(el('p'), x[4]))); });
    // 월별 매출
    var mx = Math.max.apply(null, L.map(function (x) { return x.gross; })) || 1, bs = el('div', 'bars'), h2 = el('h2', '', '월별 매출'), key = el('span', 'rt'); h2.append(el('small', '', '만원, 체크인 기준')); add(key, add(el('small'), el('i'), '매출'), add(el('small'), el('i', 'p'), '예약된 금액')); h2.append(key); var bst = L.filter(function (x) { return x.mm <= RP.month; }).sort(function (a, b) { return b.gross - a.gross; })[0]; if (bst) h2.append(el('span', 'pk', '가장 높은 달 ' + mon_(bst.mm)));
    L.forEach(function (x, i) { var b = el('button', (x.mm > RP.month ? 'p' : '') + (x === M ? ' on' : '')), g = el('i'); b.type = 'button'; b.setAttribute('aria-label', mon_(x.mm) + ' ' + num(x.gross) + '원 보기'); g.style.height = 'calc(var(--bh)*' + (x.gross / mx).toFixed(3) + ')'; g.style.animationDelay = i * 45 + 'ms'; b.append(el('b', '', num(x.gross / 1e4)), g, el('span', '', mon_(x.mm))); b.addEventListener('click', function () { MM = x.mm; draw(); }); bs.append(b); });
    var c1 = add(el('section', 'bx'), h2, bs); if (!/-01$/.test(L[0].from)) c1.append(el('p', 'fn', mon_(L[0].mm) + '은 ' + md(L[0].from) + '부터의 기록입니다.'));
    // 가동률 고리와 채널별 매출
    var cs = RP.channels.filter(function (x) { return x[0] === M.mm && x[2] > 0; }), C = 2 * Math.PI * 42, NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), dl = el('div', 'dl'), w = el('div', 'w'); sv.setAttribute('viewBox', '0 0 100 100'); sv.setAttribute('aria-hidden', 'true');
    ['bg', 'v'].forEach(function (k) { var q = document.createElementNS(NS, 'circle'); q.setAttribute('class', k); q.setAttribute('cx', 50); q.setAttribute('cy', 50); q.setAttribute('r', 42); if (k === 'v') { q.setAttribute('stroke', '#ff4a30'); q.setAttribute('stroke-linecap', 'round'); q.setAttribute('stroke-dasharray', oc / 100 * C + ' 400'); } sv.append(q); });
    cs.forEach(function (x) { var dt = el('i', 'ch'); dt.style.background = CC[x[1]] || CC.direct; add(dl, add(el('div'), add(el('span'), dt, CN[x[1]] || '기타'), el('b', '', num(x[2]) + '원'), el('em', '', Math.round(x[2] / M.gross * 100) + '%'))); });
    add(w, sv, add(el('div', 'm'), el('b', '', oc + '%'), M.cap + '박 중 ' + M.sold + '박'));
    var c2 = add(el('section', 'bx'), el('h2', '', '가동률'), add(el('div', 'dnt'), w, dl));
    // 객실별 매출
    var rs = RP.rooms.filter(function (x) { return x[0] === M.mm; }), rx = Math.max.apply(null, rs.map(function (x) { return x[2]; }).concat([1])), tb = el('table', 'rt1'), tr = el('tr'); ['객실', '', '매출', '박수', '1박 평균'].forEach(function (x) { tr.append(el('th', '', x)); }); tb.append(tr);
    RM.forEach(function (n) { var x = rs.filter(function (y) { return y[1] === n; })[0] || [0, n, 0, 0], hb = el('div', 'hb'), i = el('i'); i.style.width = x[2] / rx * 100 + '%'; hb.append(i); tb.append(add(el('tr'), el('td', '', n), add(el('td'), hb), el('td', '', num(x[2]) + '원'), el('td', '', x[3] + '박'), el('td', '', x[3] ? num(x[2] / x[3]) + '원' : '-'))); });
    // 느리게 차는 날
    var sl = slows(), h3 = el('h2', '', '느리게 차는 날'), ls = el('div', 'ls'); h3.append(el('small', '', '앞으로 30일 중 ' + sl.length + '일'));
    sl.slice(0, 5).forEach(function (x) { var r = x.r[0], s = state(r), b = el('button', 'l2'); b.type = 'button'; add(b, el('span', '', day(x.d)), bar(r, s), el('em', 'down', s[1].replace('평소보다 ', ''))); b.addEventListener('click', function () { proof(x); }); ls.append(b); });
    if (!sl.length) ls.append(el('p', 'note', '평소보다 느린 날이 없습니다.')); else if (sl.length > 5) { var mr = el('button', 'more', '진도율에서 모두 보기'); mr.type = 'button'; mr.addEventListener('click', function () { location.hash = '#pace'; }); ls.append(mr); }
    add(main, k4, add(el('div', 'r2'), c1, c2), add(el('div', 'r3'), add(el('section', 'bx'), el('h2', '', '객실별 매출'), tb), add(el('section', 'bx'), h3, ls)));
    if (FR) { main.classList.add('play'); setTimeout(function () { main.classList.remove('play'); }, 1300); } FR = false;
  }
  /* ── 왼쪽 메뉴 ── */
  var SS = [['auto', '자동 수정'], ['floor', '객실별 최저가'], ['season', '성수기와 비수기'], ['skip', '직접 정할 날'], ['hol', '공휴일'], ['rule', '운영 규칙'], ['dev', '기기와 번호']], SH = { '자동 가격 수정': 'auto', '가격 규칙': 'auto', '객실별 최저가': 'floor', '성수기와 비수기': 'season', '직접 정할 날': 'skip', '미리 반영한 공휴일': 'hol', '간편비밀번호': 'dev', '번호를 정할 수 있는 기기': 'dev' };
  function view() { return V[location.hash] ? location.hash : '#home'; }
  function subs(box) {
    var h = view(); box.textContent = ''; if (h !== '#set' && h !== '#rule') return;
    SS.forEach(function (x) { var on = h === '#rule' ? x[0] === 'rule' : x[0] === SEC, b = el('button', on ? 'on' : '', x[1]); b.type = 'button'; if (on) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { if (x[0] === 'rule') { location.hash = '#rule'; return; } SEC = x[0]; if (view() === '#set') { pick(); scrollTo(0, 0); } else location.hash = '#set'; }); box.append(b); });
  }
  function menu() { subs($('sub')); var m = document.querySelector('.sn'); if (m) { subs(m); var o = m.querySelector('.on'); if (o) m.scrollLeft = o.offsetLeft - 40; } }
  function side() {
    if (!D) return; var n = slows().length, g = $('goal'), t = null; $('slow').textContent = n; $('slow').hidden = !n; $('slow').title = '평소보다 느린 날 ' + n + '일';
    if (RP && RP.months) { var nx = RP.months.filter(function (x) { return x.mm > RP.month; })[0]; t = RP.months.filter(function (x) { return x.mm === RP.month; })[0]; if (+D.today.slice(8) >= 25 && nx && nx.target) t = nx; }
    g.hidden = !(t && t.target); if (g.hidden) return; var p = Math.round(t.gross / t.target * 100), i = el('i'); i.style.width = Math.min(100, p) + '%'; g.textContent = mon_(t.mm) + ' 목표 ' + num(t.target / 1e4) + '만원'; add(g, el('b', '', num(t.gross / 1e4) + '만원 · ' + p + '%'), add(el('div', 'pg'), i));
  }
  /* 설정: 고른 칸만 보인다. 저장 버튼은 최저가·시기·직접 정할 날이 같이 쓴다 */
  function cards() {
    var cur = null, sv = main.querySelector('.save'), ps = sv.previousElementSibling, ft = el('div', 'blk-f');
    Array.prototype.slice.call(main.children).forEach(function (n) { if (n.tagName === 'H2') { cur = el('section', 'blk'); cur.dataset.s = SH[n.textContent] || 'auto'; main.insertBefore(cur, n); } if (cur) cur.append(n); });
    ft.append(ps, sv); main.append(ft); main.insertBefore(el('div', 'sn'), main.querySelector('.blk')); pick();
  }
  function pick() { main.querySelectorAll('.blk').forEach(function (b) { b.hidden = b.dataset.s !== SEC; }); main.querySelector('.blk-f').hidden = ['floor', 'season', 'skip'].indexOf(SEC) < 0; menu(); }
  var V = { '#home': home, '#price': price, '#pace': pace, '#rule': function () { rule(); main.insertBefore(el('div', 'sn'), main.children[2] || null); }, '#log': log, '#set': function () { if (SEC === 'rule') SEC = 'auto'; set(); cards(); } };
  function draw() {
    if (!D) return; var h = view(), nh = h === '#rule' ? '#set' : h; main.textContent = ''; main.className = 'glass v-' + h.slice(1);
    document.querySelectorAll('.nav a').forEach(function (a) { if (a.getAttribute('href') === nh) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    V[h](); menu(); side();
  }
  (function () { var a = $('app'), b = $('fold'), k = 'staybut.cms.fold'; function p(f) { a.classList.toggle('min', f); b.textContent = f ? '›' : '‹'; b.setAttribute('aria-label', f ? '메뉴 펼치기' : '메뉴 접기'); } try { p(localStorage.getItem(k) === '1'); } catch (e) {} b.addEventListener('click', function () { var f = !a.classList.contains('min'); p(f); try { localStorage.setItem(k, f ? '1' : ''); } catch (e) {} }); })();
  addEventListener('hashchange', function () { FR = true; draw(); scrollTo(0, 0); if (D && main.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) main.animate([{ transform: 'translateY(8px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' }); }); phone.addEventListener('change', function () { if (location.hash !== '#set') draw(); });
  var tc = document.querySelector('meta[name=theme-color]'); if (document.documentElement.dataset.theme === 'dark') tc.content = '#121418';
  $('out').addEventListener('click', async function () { await db.auth.signOut({ scope: 'local' }); login(); });
  // 메뉴 위 검색: 날짜(1/9)나 메뉴 이름을 적고 Enter
  $('find').addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !D) return; var v = this.value.trim(), m = v.match(/^(\d{1,2})\s*[\/.월]\s*(\d{1,2})/), k = [['#home', '대시보드 매출 가동률'], ['#price', '요금표 가격 요금'], ['#pace', '진도율 느린 날'], ['#log', '기록'], ['#set', '설정 최저가 성수기 공휴일 자동 수정']].filter(function (x) { return v && x[1].indexOf(v) >= 0; })[0];
    if (m) { var d = days().filter(function (x) { return +x.d.slice(5, 7) === +m[1] && +x.d.slice(8) === +m[2]; })[0]; if (d) { this.value = ''; return proof(d); } } if (k) { this.value = ''; location.hash = k[0]; return; } this.setCustomValidity('날짜는 1/9처럼 적어주세요. 6주 안의 날짜만 찾습니다.'); this.reportValidity(); this.setCustomValidity(''); });
  addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.key === 'k' && D) { e.preventDefault(); $('app').classList.remove('min'); $('find').focus(); } });
  enter();
})();
