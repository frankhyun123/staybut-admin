/* [2026-12-17] StayBUT 요금 관리. 판단과 잠금은 전부 서버(cms_board, cms_save)가 한다. 이 파일은 보여주기만 하고 호스택스 가격은 바꾸지 않는다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { experimental: { passkey: true } } });
  var $ = function (i) { return document.getElementById(i); }, main = $('main'), sheet = $('sheet'), D = null, phone = matchMedia('(max-width:760px)');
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
  function lock(t, m, b) { document.body.classList.add('locked'); if (sheet.open) sheet.close(); main.textContent = ''; D = null; $('lock-t').textContent = t; $('lock-m').textContent = m; $('lock-b').hidden = !b; $('lock-b').disabled = false; }
  function ask() { lock('얼굴이나 지문으로 열어주세요', '가격을 다루는 화면이라 들어올 때 한 번 더 확인합니다. 한 번 확인하면 12시간 동안 열려 있습니다.', true); }
  async function enter() {
    var a; try { a = await db.rpc('cms_access'); } catch (e) { a = { error: e }; }
    if (a.error || !a.data) return ask();
    if (a.data.open) return load();
    var s = await db.auth.getSession();
    if (s.data && s.data.session && !a.data.owner) return lock('이 계정으로는 들어올 수 없습니다', 'StayBUT CMS는 성수 계정만 쓸 수 있습니다.', false);
    ask();
  }
  $('lock-b').addEventListener('click', async function () {
    this.disabled = true; var r; try { r = await db.auth.signInWithPasskey(); } catch (e) { r = { error: e }; }
    this.disabled = false;
    if (r.error) { $('lock-m').textContent = '확인되지 않았습니다. 다시 눌러주세요. 얼굴이나 지문이 안 되면 기기 잠금번호로 할 수 있습니다.'; return; }
    lock('여는 중입니다', '잠시만 기다려 주세요.', false); enter();
  });
  async function load() {
    var r; try { r = await db.rpc('cms_board'); } catch (e) { r = { error: e }; }
    if (r.error) {
      if (/cms_locked|JWT/.test(r.error.message || '')) return ask();
      if (D) return;
      lock('불러오지 못했습니다', '인터넷 연결을 확인하고 이 화면을 새로고침해 주세요.', false); return;
    }
    D = r.data; document.body.classList.remove('locked'); draw();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && D && !dirty()) load(); });
  setInterval(function () { if (!document.hidden && D && !dirty()) load(); }, 300000);
  function dirty() { return location.hash === '#set' || sheet.open; }

  /* ── 화면 ── */
  function days() { var o = {}; D.rows.forEach(function (r) { (o[r.stay_date] = o[r.stay_date] || []).push(r); }); return Object.keys(o).sort().map(function (d) { return { d: d, r: o[d] }; }); }
  function stale() {
    var t = D.run && D.run.at ? Date.parse(D.run.at) : 0, h = (Date.now() - t) / 3600000;
    return h > 3 ? el('p', 'warn', t ? '호스택스 가격을 ' + Math.floor(h) + '시간째 읽지 못했습니다. 아래 가격은 그때 기준입니다.' : '아직 호스택스 가격을 읽지 못했습니다.') : null;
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
  function table(ds) {
    var t = el('table', 'g'), h = el('thead'), b = el('tbody'), tr = el('tr'), rooms = ds[0].r.map(function (r) { return r.room_number; });
    add(tr, el('th', 'first'));
    if (phone.matches) {
      rooms.forEach(function (n) { var th = el('th'); th.scope = 'col'; th.append(el('b', '', n)); tr.append(th); });
      ds.forEach(function (x) { var q = el('tr'), th = el('th', wk(x.d), md(x.d)); th.scope = 'row'; th.append(el('small', '', WD[wd(x.d)])); q.append(th); x.r.forEach(function (r) { q.append(cell(r)); }); b.append(q); });
    } else {
      ds.forEach(function (x) { var th = el('th', wk(x.d), WD[wd(x.d)]); th.scope = 'col'; th.append(el('b', '', md(x.d))); tr.append(th); });
      rooms.forEach(function (n, i) { var q = el('tr'), th = el('th', '', n); th.scope = 'row'; q.append(th); ds.forEach(function (x) { q.append(cell(x.r[i])); }); b.append(q); });
    }
    h.append(tr); return add(t, h, b);
  }
  function price() {
    var ds = days(), mv = D.rows.filter(function (r) { return r.action === 'down' || r.action === 'up'; }), free = D.rows.filter(function (r) { return r.state === 'open'; });
    var done = D.done || [], ok = done.filter(function (r) { return r.ok; }), wait = done.length - ok.length;
    add(main, el('h1', '', ok.length ? '가격 수정 ' + ok.length + '건 완료' : mv.length ? '수정할 가격 ' + mv.length + '건' : '오늘 가격 수정 0건'),
      el('p', 'lead', (mv.length ? (ok.length ? '추가로 수정할 가격이 ' + mv.length + '건 있습니다.' : '아래 표에서 색이 있는 칸입니다.') : (ok.length ? '오늘 더 수정할 가격은 없습니다.' : '수정할 가격이 없습니다.')) + (wait ? ' ' + wait + '건은 호스택스 반영을 확인하고 있습니다.' : '')), stale());
    if (ok.length) {
      var dl = el('div', 'done'), lim = phone.matches ? 4 : 6;
      ok.forEach(function (r, i) { var q = el('div'); q.hidden = i >= lim; add(q, el('b', '', day(r.stay_date) + ' · ' + r.room_number + '호'), el('s', '', man(r.guest_before)), el('span', '', '→'), el('strong', '', man(r.guest_now))); dl.append(q); });
      main.append(dl);
      if (ok.length > lim) { var mb = el('button', 'more', '전체 ' + ok.length + '건 보기'); mb.type = 'button'; mb.addEventListener('click', function () { [].forEach.call(dl.children, function (x) { x.hidden = false; }); mb.remove(); }); main.append(mb); }
    }
    add(main, el('h2', 't', '앞으로 14일 · 빈방 ' + free.length + '개'), el('p', 'note', '손님이 1박에 내는 금액이고, 네 채널 중 가장 싼 곳 기준입니다.'));
    var w = el('div', 'wrap'); w.append(table(ds)); main.append(w);
    var k = el('div', 'key'); [['k1', '판매됨'], ['k2', '빈방 · 그대로 두기'], ['k3', '내리기 추천'], ['k4', '올리기 추천']].forEach(function (x) { var s = el('span'); s.append(el('i', x[0]), x[1]); k.append(s); }); main.append(k);
    if (mv.length) {
      main.append(el('h2', '', '수정할 가격')); var l = el('div', 'rows');
      mv.forEach(function (r) { var b = el('button', 'row'); b.type = 'button'; add(b, el('b', '', day(r.stay_date) + ' · ' + r.room_number), el('span', '', r.reason), el('em', r.action, man(r.guest_now) + ' → ' + man(r.guest_new))); b.addEventListener('click', function () { open(r); }); l.append(b); });
      main.append(l);
    }
    var g = {}; free.filter(function (r) { return mv.indexOf(r) < 0; }).forEach(function (r) { var key = r.stay_date + '|' + r.reason; (g[key] = g[key] || []).push(r); });
    if (Object.keys(g).length) {
      main.append(el('h2', '', '그대로 두는 이유')); var u = el('div', 'rows');
      Object.keys(g).forEach(function (key) { var r = g[key][0]; add(u, add(el('div', 'row'), el('b', '', day(r.stay_date)), el('span', '', r.reason), el('em', '', g[key].map(function (x) { return x.room_number; }).join(' · ')))); });
      main.append(u);
    }
  }
  function pace() {
    add(main, el('h1', '', '진도율'), el('p', 'lead', '막대는 지금 찬 비율, 세로선은 평소 이맘때 비율입니다. 평소는 최근 90일 예약으로 매일 다시 계산하고 금·토와 일~목을 따로 봅니다.'), stale());
    var w = el('div', 'wrap');
    days().forEach(function (x) {
      var r = x.r[0], gap = Math.round(r.pace - r.usual), b = el('div', 'bar'), i = el('i'), u = el('u'); i.style.width = r.pace + '%'; u.style.left = r.usual + '%'; b.append(i, u);
      b.setAttribute('role', 'img'); b.setAttribute('aria-label', '지금 ' + r.pace + '%, 평소 ' + r.usual + '%');
      add(w, add(el('div', 'pace'), el('b', wk(x.d) === 'su' ? 'up' : wk(x.d) === 'we' ? 'down' : '', day(x.d)), b,
        el('em', gap <= -20 ? 'slow' : '', r.sold === r.total ? '만실' : r.sold + '/' + r.total + '실 · ' + (gap === 0 ? '평소와 같음' : '평소보다 ' + (gap > 0 ? '+' : '') + gap + '%p'))));
    });
    main.append(w);
  }
  function log() {
    add(main, el('h1', '', '추천 기록'), el('p', 'lead', '하루 두 번, 오전 9시와 오후 5시에 추천을 저장하고 실제로 팔렸는지 맞춰 봅니다. 지금까지 ' + D.log_days + '일 쌓였습니다.'));
    if (!D.log.length) { main.append(el('p', 'empty', '아직 수정 추천이 나온 적이 없습니다. 추천이 나오면 여기에 결과와 함께 쌓입니다.')); return; }
    var w = el('div', 'rows wrap');
    D.log.forEach(function (r) {
      var res = r.result === 'sold' ? '판매됨' + (r.amt ? ' ' + man(r.amt) : '') : r.result === 'empty' ? '안 팔림' : '판매 중';
      add(w, add(el('div', 'row'), el('b', '', day(r.stay_date) + ' · ' + r.room_number),
        el('span', '', md(r.reco_date) + (r.slot === 17 ? ' 오후' : ' 오전') + ' 추천 ' + man(r.guest_now) + ' → ' + man(r.guest_new) + (r.guest_last ? ' · 마지막 가격 ' + man(r.guest_last) : '')), el('em', '', res)));
    });
    main.append(w);
  }
  function set() {
    var skip = D.skip.slice().sort(), inp = {};
    add(main, el('h1', '', '설정'), el('p', 'lead', '여기서 정한 값 안에서만 추천합니다.'), el('h2', '', '객실별 최저가'), el('p', 'hint', '손님이 1박에 내는 금액(원)입니다. 이 아래로는 추천하지 않습니다.'));
    var f = el('div', 'f'); Object.keys(D.floors).sort().forEach(function (n) { var l = el('label', '', n + '호'), i = el('input'); i.inputMode = 'numeric'; i.value = (+D.floors[n]).toLocaleString('ko-KR'); inp[n] = i; l.append(i); f.append(l); });
    var c = el('div', 'chips'), m = el('span'), b = el('button', 'btn main', '저장'); m.setAttribute('role', 'status');
    function chips() {
      c.textContent = ''; skip.forEach(function (d) { var x = el('button', '', d.slice(0, 4) + '. ' + day(d) + '  ×'); x.type = 'button'; x.setAttribute('aria-label', d + ' 빼기'); x.addEventListener('click', function () { skip = skip.filter(function (y) { return y !== d; }); chips(); }); c.append(x); });
      var n = el('input'); n.type = 'date'; n.setAttribute('aria-label', '날짜 추가'); n.min = D.today; var a = el('button', '', '날짜 추가'); a.type = 'button'; a.addEventListener('click', function () { if (n.value && skip.indexOf(n.value) < 0) { skip.push(n.value); skip.sort(); chips(); } }); c.append(n, a);
    }
    chips(); b.type = 'button';
    b.addEventListener('click', async function () {
      var o = {}, bad = false; Object.keys(inp).forEach(function (n) { var v = inp[n].value.replace(/[^\d]/g, ''); o[n] = +v; if (+v < 80000 || +v > 2000000) bad = true; });
      if (bad) { m.className = 'up'; m.textContent = '최저가는 8만 원 이상으로 적어주세요.'; return; }
      b.disabled = true; var r; try { r = await db.rpc('cms_save', { p_floors: o, p_skip: skip }); } catch (e) { r = { error: e }; } b.disabled = false;
      if (r.error && /cms_locked/.test(r.error.message || '')) return ask();
      m.className = r.error ? 'up' : ''; m.textContent = r.error ? '저장하지 못했습니다. 다시 눌러주세요.' : '저장했습니다.';
      if (!r.error) { D.floors = o; D.skip = skip.slice(); var q = await db.rpc('cms_board'); if (!q.error) D = q.data; }
    });
    var ul = el('ul', 'rules'); ['평소보다 20%p 넘게 느리면 5%, 30%p 넘으면 10%, 45%p 넘으면 15% 내리기를 추천합니다.', '내리기는 숙박 7일 전부터 추천합니다. 금·토는 2일 전부터만 추천합니다.', '평소보다 15%p 이상 빨리 차면 5% 올리기를 추천합니다.', '어제나 오늘 내린 가격은 하루 지켜봅니다.'].forEach(function (x) { ul.append(el('li', '', x)); });
    add(main, f, el('h2', '', '추천하지 않을 날'), el('p', 'hint', '연휴처럼 직접 정할 날짜입니다.'), c, add(el('div', 'save'), b, m), el('h2', '', '추천 규칙'), ul);
  }
  function open(r) {
    sheet.textContent = ''; var x = el('button', 'x', '닫기'), mv = r.action === 'down' || r.action === 'up', big = el('p', 'big'); x.type = 'button'; x.addEventListener('click', function () { sheet.close(); });
    if (mv) big.append(el('s', '', won(r.guest_now)), el('span', r.action, won(r.guest_new))); else big.textContent = won(r.guest_now);
    var t = el('table'), h = el('tr'); ['채널', '지금'].concat(mv ? ['추천'] : []).forEach(function (n) { h.append(el('th', '', n)); }); t.append(h);
    (r.prices || []).forEach(function (p) { var q = add(el('tr'), el('td', '', CH[p.ch] || p.ch), el('td', '', won(p.now))); if (mv) q.append(el('td', p.new !== p.now ? r.action : '', won(p.new))); t.append(q); });
    add(sheet, x, el('h2', '', day(r.stay_date) + ' · ' + r.room_number + '호'), el('p', 'why', r.reason + '. ' + r.total + '실 중 ' + r.sold + '실 판매, 평소 이맘때 ' + Math.round(r.usual) + '%.'), big, el('h3', '', '호스택스에 넣는 값'), t);
    if (mv) { var p = el('p', 'why', '지금은 추천만 합니다. 바꾸려면 호스택스에서 위 값을 넣어주세요.'); p.style.marginTop = '20px'; sheet.append(p); }
    sheet.showModal();
  }
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  var V = { '#price': price, '#pace': pace, '#log': log, '#set': set };
  function draw() {
    if (!D) return; var h = V[location.hash] ? location.hash : '#price'; main.textContent = '';
    document.querySelectorAll('.nav a').forEach(function (a) { if (a.getAttribute('href') === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    V[h]();
  }
  addEventListener('hashchange', function () { draw(); scrollTo(0, 0); }); phone.addEventListener('change', function () { if (location.hash !== '#set') draw(); });
  var tc = document.querySelector('meta[name=theme-color]'); if (document.documentElement.dataset.theme === 'dark') tc.content = '#121418';
  enter();
})();
