/* 사장님 전용 팀 화면. 채널 담당자·프라이싱팀·청소팀이 개인톡으로 연락한다.
   - 접근은 서버가 막는다(is_owner). 이 파일에는 비밀값이 없다.
   - 손님 글은 모두 textContent 로 넣는다.
   - 보내기는 상담 탭과 같은 hostex-send 를 쓰고, 두 번 눌러야 나간다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { storageKey: 'sb-staybut-team' } });
  var app = document.getElementById('app'), host = document.getElementById('host');
  var CH = { airbnb: '에어비앤비', 'booking.com': '부킹닷컴', agoda: '아고다', expedia: '익스피디아' }, SEND = ['airbnb', 'booking.com', 'agoda'];
  var TEAM = { air: '에어비앤비 담당', book: '부킹닷컴 담당', agd: '아고다 담당', exp: '익스피디아·기타 담당', cms: '프라이싱팀', op: '청소팀', fin: '재무팀' };
  // 프로필 얼굴: [머리카락 색, 머리 모양, 안경, 모자]
  var HAIR = { bob: 'M12 25C10 11 17 6 24 6s14 5 12 19c0 3-3 5-5 5V20c-5 0-9-2-11-5-1 3-3 5-3 5v10c-2 0-5-2-5-5z', cut: 'M14 21C12 11 18 6 24 6s12 5 10 15c-1-3-2-5-4-6-4 1-9 1-12-1-2 2-3 4-4 7z', side: 'M14 22C11 10 19 5 26 6c7 1 10 7 8 16-1-3-2-5-3-7-6 1-10-1-13-4 0 4-2 7-4 11z', cap: 'M13 17C13 9 18 6 24 6s11 3 11 11l5 2c-9 1-18 0-27-2z' };
  var LOOK = { air: ['#3a221b', 'bob'], book: ['#1f1f24', 'cut'], agd: ['#5b3420', 'side'], exp: ['#44444c', 'cut'], cms: ['#26190f', 'side', 1], op: ['#ffd23f', 'cap'], fin: ['#1f1f24', 'bob', 1] };
  function face(k) {
    var N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'), d = el('span', 'face'), L = LOOK[k];
    function a(t, o) { var e = document.createElementNS(N, t); Object.keys(o).forEach(function (x) { e.setAttribute(x, o[x]); }); v.append(e); }
    v.setAttribute('viewBox', '0 0 48 48'); v.setAttribute('aria-hidden', 'true');
    a('path', { d: 'M6 50c0-11 8-15 18-15s18 4 18 15z', fill: '#fff' }); a('path', { d: 'M20 29h8v7c-2 3-6 3-8 0z', fill: '#eab592' }); a('ellipse', { cx: 24, cy: 22, rx: 10, ry: 11, fill: '#ffd0ae' });
    a('path', { d: HAIR[L[1]], fill: L[0] }); a('circle', { cx: 20, cy: 23, r: 1.3, fill: '#2a2024' }); a('circle', { cx: 28, cy: 23, r: 1.3, fill: '#2a2024' }); a('path', { d: 'M20.5 27.5c2 2 5 2 7 0', fill: 'none', stroke: '#a8483c', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    if (L[2]) a('path', { d: 'M16 23a4 3.6 0 1 0 8 0a4 3.6 0 1 0-8 0M24 23a4 3.6 0 1 0 8 0a4 3.6 0 1 0-8 0', fill: 'none', stroke: '#2a2024', 'stroke-width': 1.1 });
    d.append(v); return d;
  }
  var ROOM = { airbnb: 'air', 'booking.com': 'book', booking: 'book', agoda: 'agd' }, GUEST = ['air', 'book', 'agd', 'exp'];
  function roomOf(t) { return ROOM[t] || 'exp'; }
  var LN = { EN: '영어', JA: '일본어', ZH: '중국어', DE: '독일어', FR: '프랑스어', ES: '스페인어', IT: '이탈리아어', RU: '러시아어', ID: '인도네시아어', TH: '태국어', VI: '베트남어', PT: '포르투갈어', NL: '네덜란드어' };
  var ERRS = { blocked: '링크와 메신저 아이디는 보낼 수 없어요. 빼고 다시 보내 주세요.', too_fast: '너무 빨리 여러 번 보냈어요. 1분 뒤에 다시 해 주세요.', too_long: '2,000자 이하로 줄여 주세요.', locked: '보낼 권한이 없는 계정이에요.', no_address: '손님이 먼저 메시지를 보낸 아고다 예약만 답장할 수 있어요.', failed: '채널이 메시지를 받지 않았어요. 어드민 상담 탭에서 확인해 주세요.' };
  var cards = {}, pip = null, timer = null, seen = null, busy = false, body, form, inp, infoBtn, bellBox, allBtn, tabs3 = {}, pages = {}, frs = {}, side, line, lines = {}, rows = {}, cur = '', ttl, pill, sig = '', noPosts = false;

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(x, c, f) { var b = el('button', c, x); b.type = 'button'; b.addEventListener('click', f); return b; }
  function mem(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function md(d) { var p = String(d).slice(5, 10).split('-'); return +p[0] + '/' + +p[1]; }
  function ago(s) { var m = Math.floor((Date.now() - Date.parse(s)) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; }
  function uid() { return crypto.randomUUID(); }
  function ko(t) { return /[가-힣]/.test(t || ''); }
  function hasLink(t) { t = String(t || '').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+(?![\w\/-]|\.\w)/g, ' '); return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|io|me|co|org|ly|gl)\b|카카오톡|카톡|kakao|whatsapp|wechat|line\s*id|telegram)/i.test(t); }
  // 아래 세 규칙은 어드민 상담 탭과 같다
  var BYE = /^(?:[\s!.~^ㅎㅋㅠ😊🙏👍❤️♥︎:)]|감사합니당|감사합니다|감사|고맙습니다|고맙|고마워요|고마워|알겠습니다|알겠어요|알겠|넵|네|예|확인|좋아요|좋습니다|수고하세요|수고|안녕히|ok|okay|okey|thanks|thank you|thank|thx|ty|great|perfect|got it|noted|sure|cool|nice|wonderful|see you|bye|merci|danke|gracias|grazie|ありがとう|了解|わかりました|承知|谢谢|謝謝|好的|收到)+$/i;
  function bye(t) { t = String(t || '').trim(); return !!t && t.length <= 60 && !/[?？]/.test(t) && BYE.test(t.replace(/[,，、]/g, ' ')); }
  function wants(c) { return c.last_sender === 'guest' && !(c.done_at && Date.parse(c.done_at) >= Date.parse(c.last_guest_at)) && !bye(c.last_message) && Date.now() - Date.parse(c.last_guest_at) < 14 * 864e5; }

  async function tr(text, target) { var q = await db.functions.invoke('translate', { body: { text: text, target: target } }); if (q.error || !q.data || !q.data.ok || !q.data.text) throw new Error('tr'); return q.data; }

  /* ── 로그인 ── */
  function login(msg) {
    clearInterval(timer); app.textContent = '';
    var f = el('form', 'login'), e = el('input'), p = el('input'), b = el('button', 'pri', '로그인'), s = el('p', 'st bad', msg || '');
    e.type = 'email'; e.autocomplete = 'username'; e.placeholder = '이메일'; e.setAttribute('aria-label', '이메일'); e.required = true;
    p.type = 'password'; p.autocomplete = 'current-password'; p.placeholder = '비밀번호'; p.setAttribute('aria-label', '비밀번호'); p.required = true; s.setAttribute('role', 'alert');
    f.append(el('h1', '', '스테이벗 팀'), el('p', 's', '사장님 전용 화면이에요.'), e, p, b, s);
    f.addEventListener('submit', async function (v) {
      v.preventDefault(); b.disabled = true; s.textContent = '';
      var r = await db.auth.signInWithPassword({ email: e.value.trim(), password: p.value }); p.value = ''; b.disabled = false;
      if (r.error) { s.textContent = '이메일이나 비밀번호가 맞지 않아요.'; return; } boot();
    });
    app.append(f);
  }
  async function boot() {
    var g = await db.auth.getSession(); if (!g.data || !g.data.session) return login();
    // 비밀번호만으로는 못 들어온다. 서버(is_owner)도 2단계 인증을 통과한 로그인만 받는다.
    var v = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (v.error) return retry();
    if (v.data.currentLevel !== 'aal2') {
      if (v.data.nextLevel === 'aal2') { try { await window.mfaGate(db); } catch (e) { return retry(); } }
      else {
        // 어드민에서 쓰는 계정에는 2단계 인증을 켜지 않는다(켜면 같이 쓰는 사람까지 어드민이 안 열린다).
        var c = await db.rpc('is_console_staff');
        if (c.error) return retry();
        if (c.data === true) return refuse();
        window.mfaDone = boot; app.textContent = ''; app.append(el('p', 'empty', '이 화면은 2단계 인증을 켜야 쓸 수 있어요. 휴대폰에 인증 앱(Google Authenticator 등)을 준비해 주세요.'), btn('2단계 인증 켜기', 'pri', function () { window.mfaSetup(db); }), btn('로그아웃', '', out)); return; }
    }
    var o = await db.rpc('is_owner');
    if (o.error) return retry();
    if (o.data !== true) { var k = await db.rpc('is_console_staff'); if (k.data === true) return refuse(); app.textContent = ''; app.append(el('p', 'empty', '이 계정은 아직 연결되지 않았어요. 이 화면은 사장님 계정만 볼 수 있어요.'), btn('다시 확인', '', boot), btn('로그아웃', '', out)); return; }
    clearInterval(timer); frame(); timer = setInterval(tick, 20000);
    await Promise.all([load(), talk(), facts()]); bell();
    var g = new URLSearchParams(location.search).get('room'); if (g && lines[g]) { history.replaceState(null, '', location.pathname); go2(g); }
  }
  async function refuse() {
    await db.auth.signOut({ scope: 'local' }); login();
    app.prepend(el('p', 'empty', '이 계정은 어드민에서 쓰는 계정이라 여기서는 못 써요. 스테이벗 팀 전용으로 만든 계정으로 로그인해 주세요.'));
  }
  function retry() { app.textContent = ''; app.append(el('p', 'empty', '연결하지 못했어요. 인터넷을 확인하고 다시 열어 주세요.'), btn('다시 열기', '', boot)); }
  async function out() { await bellOff(); await db.auth.signOut({ scope: 'local' }); login(); }
  function tick() { load(); talk(); if (Date.now() - factAt > 3e5) facts(); }

  /* ── 틀 ── */
  // 팀마다 개인톡 하나씩. 왼쪽(휴대폰은 첫 화면)은 채팅 목록, 오른쪽은 대화.
  function frame() {
    app.textContent = ''; cards = {}; items = {}; lines = {}; rows = {}; seen = null; sig = ''; cur = '';
    var w = el('div', 'fr'), L = el('nav', 'list'), R = el('section', 'room');
    L.setAttribute('aria-label', '메뉴'); tabs3 = {}; pages = {}; frs = {};
    var bar = el('div', 'tb');
    [['fr', '친구'], ['ch', '채팅'], ['st', '설정']].forEach(function (x) {
      var p = pages[x[0]] = el('div', 'pg'), h = el('header', 'lt'), b = btn(x[1], '', function () { page(x[0]); }), n = el('span', 'n'); n.hidden = true; h.append(el('h1', '', x[1])); p.append(h); L.append(p); if (x[0] === 'ch') b.append(n); bar.append(b); tabs3[x[0]] = { b: b, n: n };
    });
    L.append(bar);
    allBtn = btn('', 'all', function () { var a = Object.keys(cards).filter(function (k) { return !cards[k].sent; }).sort(function (x, y) { return Date.parse(cards[x].at) - Date.parse(cards[y].at); })[0]; if (a) go2(cards[a].team); }); allBtn.hidden = true; pages.ch.append(allBtn);
    Object.keys(TEAM).forEach(function (k) {
      if (k === 'air' || k === 'cms') pages.fr.append(el('p', 'grp', k === 'air' ? '채널 담당자' : '우리 팀'));
      var f = btn('', 'rw ' + k, function () { go2(k); }), fx = el('span', 'tx'), fs = el('span', 'last'); fx.append(el('b', '', TEAM[k]), fs); f.append(face(k), fx); pages.fr.append(f); frs[k] = { b: f, s: fs };
      var b = btn('', 'rw ' + k, function () { go2(k); }), x = el('span', 'tx'), a = el('span', 'l1'), c = el('span', 'l2'), o = rows[k] = { b: b, last: el('span', 'last', '아직 연락이 없어요'), time: el('time'), n: el('span', 'n') }; o.n.hidden = true;
      a.append(el('b', '', TEAM[k]), o.time); c.append(o.last, o.n); x.append(a, c); b.append(face(k), x); pages.ch.append(b); lines[k] = el('div', 'line');
    });
    var P = pages.st, snd = btn('', 'set', function () { mem('ibsound', mem('ibsound') === 'off' ? 'on' : 'off'); sndT(); if (mem('ibsound') !== 'off') ding(); }), sndT = function () { var on = mem('ibsound') !== 'off'; snd.textContent = ''; snd.append(el('span', '', '새 연락 소리'), el('b', on ? 'on' : '', on ? '켜짐' : '꺼짐')); snd.setAttribute('aria-pressed', on ? 'true' : 'false'); }; sndT();
    P.append(el('p', 'grp', '알림'), snd, bellBox = el('div', 'bell'));
    P.append(el('p', 'grp', '화면'));
    if ('documentPictureInPicture' in window) { var m = btn('', 'set', mini), ml = el('span', '', '작은 창으로 띄우기'); ml.id = 'mini'; m.append(ml); P.append(m); }
    P.append(btn('로그아웃', 'set', out)); page('ch');
    var t = el('header', 'top'), bk = btn('', 'bk', back); bk.setAttribute('aria-label', '채팅 목록으로'); ttl = el('h2'); t.append(bk, ttl, infoBtn = btn('자료', 'small', function () { info(!app.fr.dataset.info); }));
    side = el('aside', 'side');
    body = el('main', 'body');
    pill = btn('', 'pill', function () { var k = first(cur); if (k) cards[k].node.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }); pill.hidden = true;
    form = el('form', 'ask'); inp = el('input'); inp.maxLength = 1000; inp.enterKeyHint = 'send';
    var s = el('button', '', '전송'); form.append(inp, s);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); var x = inp.value.trim(); if (!x || s.disabled) { inp.focus(); return; } s.disabled = true;
      var r = await db.from('team_requests').insert({ team: cur, body: x }); s.disabled = false;
      if (r.error) { inp.setCustomValidity('보내지 못했어요. 다시 해 주세요.'); inp.reportValidity(); inp.setCustomValidity(''); return; }
      inp.value = ''; await talk(); down();
    });
    R.append(t, pill, body, form); w.append(L, el('p', 'pick', '채팅을 누르면 여기에 열려요.'), R, side); app.append(w); w.dataset.open = ''; app.fr = w; open('');
  }
  function page(k) { Object.keys(pages).forEach(function (x) { pages[x].hidden = x !== k; tabs3[x].b.setAttribute('aria-current', x === k ? 'true' : 'false'); }); }
  function info(on) { app.fr.dataset.info = on ? '1' : ''; infoBtn.textContent = on ? '대화' : '자료'; infoBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function open(k) {
    cur = k; info(false); paint(); app.fr.dataset.open = k; Object.keys(rows).forEach(function (x) { [rows[x].b, frs[x].b].forEach(function (b) { b.setAttribute('aria-current', x === k ? 'true' : 'false'); }); });
    if (k) { line = lines[k]; body.className = 'body ' + k; body.replaceChildren(line); ttl.textContent = TEAM[k]; inp.value = ''; inp.placeholder = TEAM[k] + '에게 말하기' + (GUEST.indexOf(k) >= 0 ? ' (손님께 안 가요)' : ''); inp.setAttribute('aria-label', TEAM[k] + '에게 말하기'); }
    lay(); if (k) down();
  }
  function go2(k) { if (narrow() && !pip && !(history.state && history.state.c)) history.pushState({ c: 1 }, '');
    // 안 읽은 첫 말로 간다. 답할 손님이 있으면 가장 오래 기다린 손님.
    var rd = readAt(k), u, n; drop('u' + k);
    if ((u = first(k))) n = cards[u].node;
    else { n = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k && x.said && Date.parse(x.at) > rd; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); })[0];
      if (n) { u = el('p', 'day', '여기부터 새 연락'); u.team = k; u.at = new Date(Date.parse(n.at) - 1).toISOString(); put('u' + k, u); n = u; } }
    open(k); if (n) n.scrollIntoView({ block: 'start' }); if (!narrow()) inp.focus({ preventScroll: true }); }
  function back() { if (!pip && history.state && history.state.c) history.back(); else open(''); }
  window.addEventListener('popstate', function () { if (app.fr && app.fr.isConnected && narrow()) open(''); });
  function readAt(k) { var v = mem('ibread:' + k); return v ? Date.parse(v) : Date.now() - 864e5; }
  function waiting(t) { return Object.keys(cards).filter(function (k) { return !cards[k].sent && cards[k].team === t; }); }
  function first(t) { return waiting(t).sort(function (a, b) { return Date.parse(cards[a].at) - Date.parse(cards[b].at); })[0]; }
  function count() { if (!pill) return; var n = waiting(cur).length; pill.textContent = '답할 손님 ' + n + '명'; pill.hidden = !n; var N = badge(); document.title = (N ? '(' + N + ') ' : '') + '스테이벗 팀'; if (pip) pip.document.title = document.title; }
  // 목록의 빨간 숫자: 답할 손님 수 + 안 읽은 말
  function badge() {
    var all = 0; Object.keys(rows).forEach(function (k) {
      var A = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }), z = A.filter(function (x) { return x.txt; }).pop(), o = rows[k];
      if (z) { o.last.textContent = z.txt; o.time.textContent = dayOf(z.at) === dayOf(Date.now()) ? hm(z.at) : md(new Date(Date.parse(z.at) + 324e5).toISOString()); }
      if (k === cur && z && !document.hidden) mem('ibread:' + k, z.at);
      o.at = z ? Date.parse(z.at) : 0; if (k === 'exp') o.b.hidden = frs[k].b.hidden = !A.length; frs[k].s.textContent = mood(k); var rd = readAt(k), c = waiting(k).length; c += A.filter(function (x) { return x.said && Date.parse(x.at) > rd; }).length;
      o.n.textContent = c; o.n.hidden = !c; o.b.setAttribute('aria-label', TEAM[k] + ' 채팅 열기' + (c ? ', 새 연락 ' + c + '개' : '')); all += c;
    });
    var w = Object.keys(cards).filter(function (k) { return !cards[k].sent; }).length; allBtn.hidden = !w; allBtn.textContent = '답할 손님 ' + w + '명 · 오래 기다린 분부터 보기'; tabs3.ch.n.textContent = all; tabs3.ch.n.hidden = !all;
    // 카톡처럼 최근 연락이 온 방이 위로
    Object.keys(rows).sort(function (a, b) { return rows[b].at - rows[a].at; }).forEach(function (k, i) { var P = pages.ch, n = rows[k].b; if (P.children[i + 2] !== n) P.insertBefore(n, P.children[i + 2] || null); });
    return all;
  }
  function down() { body.scrollTop = body.scrollHeight; }
  function near() { return body.scrollHeight - body.scrollTop - body.clientHeight < 120; }
  function hm(t) { return new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); }
  function dayOf(t) { return new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }); }

  /* 시간 순서로 한 줄에 세운다. 글을 쓰는 중인 칸은 옮기지 않는다. */
  var items = {};
  function from(team, at) { var d = el('section', 'say ' + team), c = el('div', 'col'); d.append(face(team), c); c.append(el('p', 'who', TEAM[team])); d.col = c; d.team = team; d.at = at; return d; }
  function bub(x, c) { return el('div', 'b ' + (c || ''), x); }
  function wt(b, t, x) { var d = el('div', 'r'); d.append(b, el('time', '', (x ? x + '\n' : '') + hm(t))); return d; }
  function put(k, n) { if (items[k] && items[k] !== n) items[k].remove(); items[k] = n; }
  function drop(k) { if (items[k]) { items[k].remove(); delete items[k]; } }
  function lay() {
    Object.keys(lines).forEach(layRoom); count();
  }
  function layRoom(team) {
    var line = lines[team], A = Object.keys(items).map(function (k) { return items[k]; }).filter(function (n) { return n.team === team; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }), want = [], d = '';
    var act = app.ownerDocument.activeElement, hold = act && act.tagName === 'TEXTAREA' && line.contains(act);
    A.forEach(function (n) { var x = dayOf(n.at); if (x !== d) { d = x; want.push(line['d' + x] || (line['d' + x] = el('p', 'day', x))); } want.push(n); });
    if (!A.length) want.push(line.none || (line.none = el('p', 'day', GUEST.indexOf(team) >= 0 ? '손님 문의나 새 예약이 오면 여기로 연락할게요.' : '아직 연락이 없어요.')));
    if (hold) { want.forEach(function (n) { if (!n.isConnected) line.append(n); }); return; }
    Array.from(line.children).forEach(function (n) { if (want.indexOf(n) < 0) n.remove(); });
    want.forEach(function (n, i) { if (line.children[i] !== n) line.insertBefore(n, line.children[i] || null); });
  }

  /* ── 내가 한 말 · 팀 답 · 팀이 먼저 한 말 ── */
  async function talk() { if (!body) return;
    var R = await Promise.all([db.from('team_requests').select('id,team,body,reply,created_at,replied_at').order('created_at', { ascending: false }).limit(30), noPosts ? { data: [] } : db.from('team_posts').select('id,team,body,created_at').order('created_at', { ascending: false }).limit(30)]);
    var q = R[0].error ? null : R[0].data || [], p = R[1].error ? [] : R[1].data || []; if (!q) return; if (R[1].error) noPosts = true;
    var s = JSON.stringify([q, p]); if (s === sig) return; var was = near() || !sig, fresh = sig && (p.length && !items['p' + p[0].id] || q.some(function (x) { return x.reply && !items['a' + x.id]; })); var first1 = !sig; sig = s;
    q.forEach(function (x) { if (!TEAM[x.team]) return;
      if (!items['q' + x.id]) { var m = el('section', 'say me'), c = el('div', 'col'); m.at = x.created_at; m.team = x.team; m.txt = x.body; var y = wt(bub(x.body), x.created_at); m.one = el('b', 'one', '1'); m.one.title = '팀이 아직 안 읽었어요'; y.lastChild.prepend(m.one, '\n'); c.append(y); m.append(c); put('q' + x.id, m); }
      items['q' + x.id].one.hidden = !!x.reply;
      if (x.reply && !items['a' + x.id]) { var a = from(x.team, x.replied_at || x.created_at); a.txt = x.reply; a.said = 1; a.col.append(wt(bub(x.reply), a.at)); put('a' + x.id, a); }
    });
    p.forEach(function (x) { if (items['p' + x.id]) return; var a = from(x.team, x.created_at); if (!first1) a.classList.add('new'); a.txt = x.body; a.said = 1; a.col.append(wt(bub(x.body), x.created_at)); put('p' + x.id, a); });
    lay(); if (was) down(); if (fresh) ding();
  }

  /* ── 담당자가 갖고 있는 자료. 실제 예약·가격·청소 기록에서 읽기만 한다 ── */
  var F = null, factAt = 0;
  function kst(n) { return new Date(Date.now() + 324e5 + (n || 0) * 864e5).toISOString().slice(0, 10); }
  function wd(d) { return md(d) + ' (' + '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()] + ')'; }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function live(b) { return b.booking_status !== 'cancelled'; }
  function rn(b) { return b.rooms && b.rooms.room_number ? b.rooms.room_number + '호' : '객실 미정'; }
  function stay(b) { return md(b.checkin_date) + ' ~ ' + md(b.checkout_date) + ' · ' + b.nights + '박'; }
  function auto(k, team, at, txt) { var o = items[k]; if (o && o.full === txt) return false; var a = from(team, at); a.full = txt; a.txt = txt.replace(/\s+/g, ' '); a.said = 1; a.col.append(wt(bub(txt), at)); if (F.seen) a.classList.add('new'); put(k, a); return !o; }
  function shift(m, n) { var d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); }
  function paid(b) { return live(b) && b.source !== 'maintenance' && b.source !== 'comp'; }
  // 한 달 돈: 매출(체크인·손님 결제 기준) - 채널 수수료 - 끝난 청소비
  function money(m) {
    var A = F.b.filter(function (b) { return paid(b) && b.checkin_date.slice(0, 7) === m; }), g = 0, n = 0, c = 0, by = {};
    A.forEach(function (b) { var v = b.gross_amount || 0, k = CH[(b.channels || {}).code === 'booking' ? 'booking.com' : (b.channels || {}).code] || '직접예약'; g += v; n += b.net_amount == null ? v : b.net_amount; by[k] = (by[k] || 0) + v; });
    F.cl.forEach(function (x) { if (x.status === 'completed' && x.scheduled_date.slice(0, 7) === m) c += Number(x.payout_amount || 0) + Number(x.extra_pay || 0); });
    return { n: A.length, sale: g, fee: g - n, clean: c, left: n - c, by: by };
  }
  function fourteen() { var L = [], e = 0; for (var i = 0; i < 14; i++) { var d = kst(i), fr = F.rooms.filter(function (n) { return !F.b.some(function (b) { return live(b) && b.rooms && b.rooms.room_number === n && b.checkin_date <= d && b.checkout_date > d; }); }); e += fr.length; L.push([d, fr]); } var t = 14 * F.rooms.length; return { L: L, empty: e, pct: t ? Math.round((t - e) / t * 100) : 0 }; }
  // 친구 목록의 상태 메시지
  function mood(k) {
    var w = waiting(k).length; if (w) return '답할 손님 ' + w + '명'; if (!F) return '';
    var m = kst().slice(0, 7), mm = +m.slice(5) + '월 ';
    if (GUEST.indexOf(k) >= 0) return mm + '매출 ' + won(F.b.filter(function (b) { return paid(b) && b.checkin_date.slice(0, 7) === m && roomOf(b.channels && b.channels.code) === k; }).reduce(function (n, b) { return n + (b.gross_amount || 0); }, 0));
    if (k === 'cms') return '앞으로 14일 가동률 ' + fourteen().pct + '%';
    if (k === 'fin') return mm + '매출 ' + won(money(m).sale);
    var no = F.c.filter(function (x) { return x.status === 'pending' && !x.assigned_to; }).length; return no ? '일주일 안에 담당 없는 청소 ' + no + '건' : '일주일 청소 담당이 다 있어요';
  }
  async function facts() {
    factAt = Date.now(); var t = kst(), pm = shift(t.slice(0, 7), -1), week = Date.now() - 7 * 864e5, R = await Promise.all([
      db.from('bookings').select('id,checkin_date,checkout_date,nights,gross_amount,net_amount,payment_status,amount_estimated,booking_status,source,created_at,cancelled_at,channels(code),rooms(room_number)').gte('checkout_date', pm + '-01').order('checkin_date').limit(1000),
      db.from('pricing_log').select('logged_at,stay_from,room_number,guest_price_before,guest_price_after').eq('kind', 'change').eq('source', 'StayBUT 자동').eq('channel', '에어비앤비').gte('logged_at', new Date(week).toISOString()).order('stay_from').limit(500),
      db.from('cleaning_tasks').select('id,scheduled_date,status,assigned_to,payout_amount,extra_pay,rooms(room_number)').gte('scheduled_date', pm + '-01').lte('scheduled_date', kst(7)).order('scheduled_date').limit(1000),
      db.from('staff').select('id,name'), db.from('rooms').select('room_number').order('room_number')]);
    if (R.some(function (x) { return x.error; })) { if (!F) paint(); return; }
    var was = near(), fresh = false, old = F; F = { b: R[0].data, p: R[1].data, c: R[2].data.filter(function (x) { return x.scheduled_date >= t; }), cl: R[2].data, s: {}, rooms: R[4].data.map(function (x) { return x.room_number; }), seen: !!old }; R[3].data.forEach(function (x) { F.s[x.id] = x.name; });
    F.b.forEach(function (b) {
      if (b.source === 'maintenance' || b.source === 'comp') return; var k = roomOf(b.channels && b.channels.code);
      if (Date.parse(b.created_at) > week) fresh = auto('n' + b.id, k, b.created_at, '새 예약이 들어왔어요.\n' + rn(b) + ' · ' + stay(b) + '\n' + (b.gross_amount > 0 ? '손님 결제 ' + won(b.gross_amount) + (b.amount_estimated ? ' (추정)' : '') : '금액은 아직 확인 전이에요.')) || fresh;
      if (!live(b) && b.cancelled_at && Date.parse(b.cancelled_at) > week) {
        var taken = F.b.some(function (z) { return live(z) && z !== b && rn(z) === rn(b) && z.checkin_date < b.checkout_date && z.checkout_date > b.checkin_date; });
        fresh = auto('x' + b.id, k, b.cancelled_at, '예약이 취소됐어요.\n' + rn(b) + ' · ' + stay(b) + (b.checkout_date <= t ? '' : taken ? '\n그 날짜에 다른 예약이 들어와 있어요.' : '\n방이 다시 비었어요.')) || fresh;
      }
    });
    var G = {}; F.p.forEach(function (x) { (G[x.logged_at] = G[x.logged_at] || []).push(x); });
    Object.keys(G).forEach(function (at) { var A = G[at], up = A.filter(function (x) { return x.guest_price_after > x.guest_price_before; }).length;
      fresh = auto('g' + at, 'cms', at, '가격을 ' + A.length + '칸 ' + (up === 0 ? '내렸어요' : up === A.length ? '올렸어요' : '바꿨어요') + '.\n' + A.slice(0, 12).map(function (x) { return wd(x.stay_from) + ' ' + x.room_number + '호 ' + won(x.guest_price_before) + ' → ' + won(x.guest_price_after); }).join('\n') + (A.length > 12 ? '\n외 ' + (A.length - 12) + '칸' : '') + '\n\n에어비앤비 손님 결제 금액 기준이에요.') || fresh; });
    var N = {}; F.c.forEach(function (x) { if (x.status === 'pending' && !x.assigned_to && x.scheduled_date <= kst(4)) (N[x.scheduled_date] = N[x.scheduled_date] || []).push(rn(x)); });
    var D = Object.keys(N), at8 = t + 'T08:00:00+09:00'; if (Date.parse(at8) > Date.now()) at8 = t + 'T00:00:00+09:00';
    if (D.length) fresh = auto('k' + t, 'op', new Date(at8).toISOString(), '청소 담당이 없는 날이 있어요.\n' + D.map(function (d) { return wd(d) + ' ' + N[d].sort().join(', '); }).join('\n') + '\n\n어드민 청소 탭에서 정해 주세요.') || fresh; else drop('k' + t);
    function bill(h, m) { var x = money(m); return h + '\n\n매출 ' + won(x.sale) + ' (' + x.n + '건)\n채널 수수료 ' + won(x.fee) + '\n청소비 ' + won(x.clean) + '\n남은 돈 ' + won(x.left) + '\n\n월세나 공과금은 아직 안 뺀 금액이에요.'; }
    var cm = t.slice(0, 7), one = new Date(cm + '-01T09:00:00+09:00'), mon = new Date(Date.parse(t + 'T09:00:00+09:00') - (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7 * 864e5);
    if (+mon > Date.now()) mon = new Date(+mon - 7 * 864e5);
    if (+one <= Date.now()) fresh = auto('fm' + cm, 'fin', one.toISOString(), bill(+pm.slice(5) + '월 결산이에요.', pm)) || fresh;
    fresh = auto('fw' + mon.toISOString(), 'fin', mon.toISOString(), bill('이번 주 보고예요. ' + +cm.slice(5) + '월은 지금까지 이래요.', cm)) || fresh;
    lay(); paint(); if (was) down(); if (fresh && old) ding();
  }
  function sec(h, kids) { var d = el('section', 'fc'); d.append(el('h3', '', h)); kids.forEach(function (k) { d.append(k); }); return d; }
  function ln(a, b, c) { var d = el('p', 'fl ' + (c || '')); d.append(el('span', '', a), el('span', '', b)); return d; }
  function paint() {
    if (!side) return; side.textContent = ''; if (!cur) return; side.append(el('h2', '', TEAM[cur] + ' 자료'));
    if (!F) { side.append(el('p', 's', factAt ? '자료를 불러오지 못했어요. 5분 뒤에 다시 해 볼게요.' : '불러오는 중')); return; }
    var t = kst(), real = F.b.filter(function (b) { return b.source !== 'maintenance' && b.source !== 'comp'; });
    if (GUEST.indexOf(cur) >= 0) {
      var mine = real.filter(function (b) { return roomOf(b.channels && b.channels.code) === cur; }), m1 = t.slice(0, 7), y = +m1.slice(0, 4), mo = +m1.slice(5), m2 = mo === 12 ? y + 1 + '-01' : y + '-' + String(mo + 1).padStart(2, '0');
      [m1, m2].forEach(function (m) {
        var A = mine.filter(function (b) { return b.checkin_date.slice(0, 7) === m; }), ok = A.filter(live), sum = function (L) { return L.reduce(function (n, b) { return n + (b.gross_amount || 0); }, 0); }, v = sum(ok), all = sum(real.filter(function (b) { return live(b) && b.checkin_date.slice(0, 7) === m; }));
        side.append(sec(+m.slice(5) + '월 매출', [el('p', 'big', won(v)), ln('전체 매출에서', (all ? Math.round(v / all * 100) : 0) + '%'), ln('예약', ok.length + '건'), ln('취소', A.length - ok.length + '건')]));
      });
      side.append(el('p', 's', '체크인 날짜와 손님 결제 금액 기준이에요.'));
      var nx = mine.filter(function (b) { return live(b) && b.checkin_date >= t; }).slice(0, 10);
      side.append(sec('다가오는 예약', nx.length ? nx.map(function (b) { return ln(wd(b.checkin_date) + ' ' + rn(b) + ' ' + b.nights + '박', b.gross_amount > 0 ? won(b.gross_amount) : '확인 전'); }) : [el('p', 's', '아직 없어요.')]));
    } else if (cur === 'cms') {
      var Z = fourteen(); side.append(sec('앞으로 14일 가동률', [el('p', 'big', Z.pct + '%'), ln('빈방', Z.empty + '칸')]), sec('날짜별 빈방', Z.L.map(function (x) { return ln(wd(x[0]), x[1].length ? x[1].join(', ') : '다 찼어요', x[1].length ? 'hot' : ''); })));
    } else if (cur === 'fin') {
      [0, 1, -1].forEach(function (i) {
        var m = shift(t.slice(0, 7), i), x = money(m), K = [el('p', 'big', won(x.sale)), ln('예약', x.n + '건'), ln('채널 수수료', '-' + won(x.fee))]; if (i < 1) K.push(ln('끝난 청소비', '-' + won(x.clean)));
        K.push(ln(i < 1 ? '남은 돈' : '수수료 뺀 돈', won(x.left), 'sum')); Object.keys(x.by).sort(function (a, b) { return x.by[b] - x.by[a]; }).forEach(function (c) { if (x.by[c]) K.push(ln(c, won(x.by[c]), 'sub')); });
        side.append(sec(+m.slice(5) + '월 매출' + (i === 1 ? ' (들어온 예약까지)' : ''), K));
      });
      side.append(el('p', 's', '체크인 날짜와 손님 결제 금액 기준이에요. 월세, 공과금, 비품 같은 비용은 아직 안 들어 있어요.'));
    } else {
      side.append(sec('앞으로 7일 청소', F.c.length ? F.c.map(function (x) { var none = !x.assigned_to && x.status === 'pending'; return ln(wd(x.scheduled_date) + ' ' + rn(x), x.status === 'completed' ? '청소 끝' : none ? '담당 없음' : F.s[x.assigned_to] || '담당 있음', none ? 'hot' : ''); }) : [el('p', 's', '잡힌 청소가 없어요.')]));
    }
  }

  /* ── 휴대폰 알림. 손님 글은 알림에 싣지 않는다 ── */
  var VAPID = 'BOzFkEreG4snJMYuMHlrz-SB0TJ1WiS0kPh2I7k3WZAkigfA7iO9aef9G-uC02gudKx5WGt2-p75xy9j3ybKrMI';
  function canPush() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function reg() { return navigator.serviceWorker.register('/team-sw.js', { scope: '/team.html' }); }
  async function saveSub(sub) { var j = sub.toJSON(), q = await db.from('team_push').insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }); return !q.error || q.error.code === '23505'; }
  async function bell(msg) {
    if (!bellBox) return; var sub = null; bellBox.textContent = '';
    if (!canPush()) { bellBox.append(el('p', 's', /iPhone|iPad/.test(navigator.userAgent) ? '아이폰은 공유 버튼에서 홈 화면에 추가한 뒤, 그 아이콘으로 열면 알림을 켤 수 있어요.' : '이 브라우저는 알림을 받을 수 없어요.')); return; }
    try { if (Notification.permission === 'granted') { sub = await (await reg()).pushManager.getSubscription(); if (sub && !await saveSub(sub)) sub = null; } } catch (e) { sub = null; }
    bellBox.textContent = '';
    if (Notification.permission === 'denied') bellBox.append(el('p', 's', '알림이 막혀 있어요. 휴대폰이나 브라우저 설정에서 이 사이트의 알림을 허용해 주세요.'));
    else if (sub) bellBox.append(el('p', 's', '이 기기로 알림을 받고 있어요.'), btn('알림 끄기', 'link', async function () { await bellOff(); bell(); }));
    else bellBox.append(btn('이 기기로 알림 받기', 'pri', bellOn));
    if (msg) bellBox.append(el('p', 'st bad', msg));
  }
  async function bellOn(e) {
    e.currentTarget.disabled = true;
    try {
      if (await Notification.requestPermission() !== 'granted') return bell('알림을 허용해야 받을 수 있어요.');
      var g = await reg(), pad = VAPID.replace(/-/g, '+').replace(/_/g, '/'), key = Uint8Array.from(atob(pad + '='.repeat((4 - pad.length % 4) % 4)), function (c) { return c.charCodeAt(0); });
      if (!g.active) await new Promise(function (z) { var w = g.installing || g.waiting; if (!w) return z(); w.addEventListener('statechange', function () { if (w.state === 'activated') z(); }); setTimeout(z, 5000); });
      var sub = await g.pushManager.getSubscription() || await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      if (!await saveSub(sub)) { await sub.unsubscribe(); return bell('알림을 저장하지 못했어요. 다시 해 주세요.'); }
      bell();
    } catch (x) { bell('알림을 켜지 못했어요. 다시 해 주세요.'); }
  }
  async function bellOff() {
    try { if (!canPush()) return; var g = await navigator.serviceWorker.getRegistration('/team.html'), sub = g && await g.pushManager.getSubscription(); if (!sub) return; await db.from('team_push').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } catch (e) {}
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { var k = e.data && e.data.room; if (k && lines[k] && app.fr && app.fr.isConnected) { tick(); go2(k); } });

  /* ── 작은 창: 다른 프로그램 위에 계속 떠 있다. 원래 탭은 열어 둬야 한다 ── */
  async function mini() {
    if (pip) { pip.close(); return; }
    try { pip = await documentPictureInPicture.requestWindow({ width: 380, height: 580 }); } catch (e) { return; }
    var l = pip.document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('team.css?v=6', location.href).href;
    var m = pip.document.createElement('meta'); m.name = 'referrer'; m.content = 'no-referrer'; pip.document.documentElement.lang = 'ko'; pip.document.title = '스테이벗 팀'; pip.document.head.append(l, m);
    pip.document.body.append(app); app.querySelector('#mini').textContent = '작은 창 닫기'; host.append(el('p', 'empty', '작은 창으로 보고 있어요. 이 탭은 닫지 마세요.'));
    pip.setInterval(tick, 20000);
    pip.addEventListener('pagehide', function () { host.textContent = ''; host.append(app); var b = app.querySelector('#mini'); if (b) b.textContent = '작은 창으로 띄우기'; pip = null; });
  }
  function ding() { if (mem('ibsound') === 'off') return;
    try { var A = window.AudioContext || window.webkitAudioContext, a = ding.a || (ding.a = new A()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .4); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .4); } catch (e) {}
  }

  /* ── 손님 문의: 채널 담당자 방으로 간다 ── */
  async function load() {
    if (busy) return; busy = true;
    try {
      var r = await db.from('hostex_conversations').select('id,channel_type,room_number,checkin_date,checkout_date,last_message,last_sender,last_guest_at,done_at').eq('last_sender', 'guest').order('last_guest_at', { ascending: true }).limit(300);
      if (r.error) { if (!Object.keys(cards).length && !items.err) { var z = el('p', 'note', '손님 대화를 불러오지 못했어요. 20초 뒤에 다시 해 볼게요.'); z.team = cur || 'air'; z.at = new Date().toISOString(); put('err', z); lay(); } return; } drop('err');
      var L = (r.data || []).filter(wants), keep = {}, fresh = false, was = near() || seen === null;
      L.forEach(function (c) { var k = c.id; keep[k] = 1; var o = cards[k]; if (o && o.at === c.last_guest_at) return; if (o && !o.sent && (o.lock || o.ta && o.ta.dataset.mine)) { more(o, c); fresh = true; return; } fresh = true; cards[k] = card(c); if (seen !== null) cards[k].node.classList.add('new'); put('c' + k, cards[k].node); });
      Object.keys(cards).forEach(function (k) { var o = cards[k]; if (!keep[k] && !o.lock && !o.sent) { if (o.ta && o.ta.dataset.mine) { o.say('다른 곳에서 이미 답했거나 처리한 대화예요.', 'bad'); o.sent = true; o.off(); } else { drop('c' + k); delete cards[k]; } } });
      lay(); count(); if (was && fresh) down();
      if (seen !== null && fresh) ding(); seen = 1;
    } finally { busy = false; }
  }
  function narrow() { return (app.ownerDocument.defaultView || window).innerWidth < 820; }
  function fit(ta) { if (window.CSS && CSS.supports('field-sizing', 'content')) return; ta.style.height = 'auto'; if (ta.scrollHeight) ta.style.height = ta.scrollHeight + 3 + 'px'; }
  function more(o, c) { o.at = o.node.at = c.last_guest_at; msgs(o, c); if (!o.lock) o.say('손님이 메시지를 더 보냈어요. 보내기 전에 확인해 주세요.', 'bad'); o.reset(); }

  async function msgs(o, c) {
    var r = await db.from('hostex_messages').select('id,sender,body,has_attachment,created_at').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(o.all ? 60 : 12);
    if (r.error) { o.box.textContent = ''; o.box.append(el('div', 'msg', c.last_message)); return; }
    var A = (r.data || []).filter(function (m) { return m.sender === 'guest' || m.sender === 'host'; }), S = [];
    if (o.all) S = A; else for (var i = 0; i < A.length && A[i].sender === 'guest'; i++) S.push(A[i]);
    S = S.slice().reverse(); o.box.textContent = '';
    for (var j = 0; j < S.length; j++) {
      var m = S[j], d = el('div', 'msg' + (m.sender === 'host' ? ' me' : ''), m.body || (m.has_attachment ? '[사진·첨부파일]' : '')); o.box.append(d);
      if (m.sender === 'guest' && m.body && !ko(m.body) && /[^\s\d\p{P}\p{S}]/u.test(m.body)) {
        var k = mem('ibtr:' + m.id); if (k) { d.append(el('small', '', k)); o.node.txt = o.node.txt.split(': ')[0] + ': ' + k; }
        else (function (m, d) { tr(m.body, 'KO').then(function (x) { mem('ibtr:' + m.id, x.text); d.append(el('small', '', x.text)); o.node.txt = o.node.txt.split(': ')[0] + ': ' + x.text; count(); if (o.stick) down(); if (x.detected) mem('iblang:' + c.id, x.detected); }).catch(function () {}); })(m, d);
      }
    }
    var g = A.filter(function (m) { return m.sender === 'guest' && m.body; })[0]; if (g && ko(g.body)) mem('iblang:' + c.id, 'KO');
    o.foreign = !!(g && !ko(g.body));
  }

  function card(c) {
    var o = { at: c.last_guest_at, team: roomOf(c.channel_type), node: from(roomOf(c.channel_type), c.last_guest_at), all: false }, can = SEND.indexOf(c.channel_type) >= 0, sure = false, out = null, rid = null, orig = null;
    var ch = CH[c.channel_type] || c.channel_type || '', room = c.room_number ? c.room_number + '호' : '객실 미정', nights = c.checkin_date ? Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5) : 0;
    o.node.txt = room + ' 손님: ' + (c.last_message || ''); var top = el('div', 'b ask1'); top.append(el('b', '', room + (roomOf(c.channel_type) === 'exp' ? ' ' + ch : '') + ' 손님이 물어봤어요'), el('p', 's', nights ? md(c.checkin_date) + ' ~ ' + md(c.checkout_date) + ' · ' + nights + '박' : '')); o.stick = near() || seen === null;
    var ex = btn('이전 대화 보기', 'link', function () { o.all = !o.all; ex.textContent = o.all ? '최근 것만 보기' : '이전 대화 보기'; msgs(o, c); });
    o.box = el('div'); var q = el('p', 's', '답장을 준비하는 중'), ta = o.ta = el('textarea'), basis = el('p', 's'), pv = el('div', 'pv'), a = el('div', 'a'), st = el('p', 'st'); pv.hidden = true; st.setAttribute('role', 'status'); ta.maxLength = 2000; ta.setAttribute('aria-label', '답장'); ta.placeholder = '답장을 쓰세요';
    o.say = function (x, k) { st.className = 'st ' + (k || ''); st.textContent = x || ''; };
    var send = btn('보내기', 'pri', go), redo = btn('다시 써줘', '', async function () { redo.disabled = true; var r = await db.from('team_requests').insert({ team: o.team, conversation_id: c.id, body: '답장 초안을 다시 써 주세요' }); o.say(r.error ? '요청하지 못했어요. 다시 해 주세요.' : '담당자가 다음에 일할 때 새로 써요. 급하면 직접 고쳐서 보내세요.', r.error ? 'bad' : ''); if (r.error) redo.disabled = false; else talk(); }),
      fix = btn('고치기', '', function () { edit(true); ta.focus(); }), done = btn('답장 안 함', '', async function () { done.disabled = true; var r = await db.from('hostex_conversations').update({ done_at: new Date().toISOString() }).eq('id', c.id); if (r.error) { done.disabled = false; o.say('저장하지 못했어요. 다시 해 주세요.', 'bad'); return; } drop('c' + c.id); delete cards[c.id]; lay(); count(); });
    o.reset = function () { sure = false; out = null; orig = null; pv.hidden = true; send.textContent = '보내기'; };
    o.off = function () { ta.disabled = send.disabled = redo.disabled = done.disabled = true; };
    ta.addEventListener('input', function () { ta.dataset.mine = '1'; fit(ta); o.reset(); o.say(''); });
    async function go() {
      var t = ta.value.trim(); if (o.lock) return;
      if (!t) { o.say('보낼 내용을 적어 주세요.', 'bad'); ta.focus(); return; }
      if (hasLink(t)) { o.say(ERRS.blocked, 'bad'); return; }
      if (!sure) {
        out = t; var lg = mem('iblang:' + c.id) || (o.foreign ? 'EN' : 'KO');
        if (lg.slice(0, 2) !== 'KO' && ko(t)) {
          send.disabled = true; send.textContent = '번역 중';
          try { out = (await tr(t, lg)).text; } catch (e) { out = null; }
          send.disabled = false; send.textContent = '보내기';
          if (ta.value.trim() !== t) return;
          if (!out) { o.say('번역하지 못했어요. 잠시 뒤에 다시 해 주세요.', 'bad'); return; }
          if (hasLink(out)) { o.say(ERRS.blocked, 'bad'); return; }
          pv.textContent = (LN[lg.slice(0, 2)] || lg) + '로 이렇게 가요\n\n' + out; pv.hidden = false;
        }
        orig = t; sure = true; send.textContent = '정말 보내기'; o.say('손님께 바로 가요. 보낸 뒤에는 취소할 수 없어요.'); a.scrollIntoView({ block: 'nearest' }); return;
      }
      o.lock = true; o.off(); send.textContent = '보내는 중'; o.say('');
      // 그사이 다른 사람이 답했는지 마지막으로 확인 (두 번 답장 방지)
      var chk = await db.from('hostex_conversations').select('last_sender,last_guest_at').eq('id', c.id).maybeSingle();
      if (chk.error || !chk.data) return fail('연결을 확인하지 못해 보내지 않았어요. 다시 눌러 주세요.');
      if (chk.data.last_sender !== 'guest') { o.sent = true; o.lock = false; send.textContent = '보내기'; o.say('다른 곳에서 이미 답장해서 보내지 않았어요.', 'bad'); return; }
      if (chk.data.last_guest_at !== o.at) { c.last_guest_at = chk.data.last_guest_at; fail(''); more(o, c); return; }
      rid = rid || uid(); var x = null;
      try { var q2 = await db.functions.invoke('hostex-send', { body: { id: rid, conversation_id: c.id, message: out } }); x = q2.data; if (q2.error) x = q2.error.context && q2.error.context.json ? await q2.error.context.json().catch(function () { return null; }) : null; } catch (e) {}
      if (x && x.status === 'queued') { o.say('아고다로 보내는 중이에요. 1분쯤 걸려요.'); return watch(); }
      if (x && x.status === 'sent') return ok();
      if (!x || x.status === 'unknown') { o.sent = true; send.textContent = '보내기'; o.say('나갔는지 확인하지 못했어요. 다시 보내기 전에 어드민 상담 탭에서 확인해 주세요.', 'bad'); return; }
      rid = null; fail(ERRS[x.error] || ERRS[x.status] || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.');
    }
    function fail(m) { o.lock = false; ta.disabled = send.disabled = redo.disabled = done.disabled = false; o.reset(); o.say(m, 'bad'); }
    function ok() { o.sent = true; pv.hidden = true; 
      var m = el('section', 'say me'), k = el('div', 'col'); m.at = new Date().toISOString(); m.team = o.team; m.txt = out; k.append(wt(bub(out), m.at, room + ' 손님께')); m.append(k); put('s' + rid, m);
      cp.hidden = a.hidden = true; count(); lay(); down(); }
    async function watch() {
      for (var i = 0; i < 60; i++) {
        await new Promise(function (z) { setTimeout(z, 5000); });
        var r = await db.from('hostex_outbox').select('status,error').eq('id', rid).maybeSingle(); if (r.error || !r.data || r.data.status === 'queued' || r.data.status === 'sending') continue;
        if (r.data.status === 'sent') return ok(); rid = null;
        if (r.data.status === 'failed') return fail('아고다로 보내지 못했어요. 다시 해 주세요.'); break;
      }
      o.sent = true; send.textContent = '보내기'; o.say('나갔는지 아직 확인되지 않았어요. 다시 보내지 말고 어드민 상담 탭에서 확인해 주세요.', 'bad');
    }
    function edit(on) { cp.classList.toggle('edit', on); fix.hidden = on; if (on) fit(ta); }
    o.box.className = 'box'; q.className = 'q'; basis.className = 'why'; var cp = el('div', 'b cp'), vw = el('p', 'vw');
    top.append(o.box, ex); a.append(send, fix, redo, done); o.node.col.append(wt(top, c.last_guest_at), cp, a); cp.append(q);
    if (can) cp.append(vw, ta, basis, pv, st); else { q.textContent = '이 채널은 여기서 답장할 수 없어요. 호스텍스에서 보내 주세요.'; a.textContent = ''; a.append(done); cp.append(st); }
    (async function () {
      await msgs(o, c); if (!can) return;
      var w = await db.from('team_drafts').select('for_guest_at,draft,basis').eq('conversation_id', c.id).maybeSingle(), d = null, b = '';
      if (!w.error && w.data && Date.parse(w.data.for_guest_at) === Date.parse(c.last_guest_at)) { d = w.data.draft; b = w.data.basis || ''; }
      else {
        var f = await db.rpc('owner_faq_draft', { p_conv: c.id }), y = f.data;
        if (!f.error && y) { d = y.draft; b = (y.cats || []).length ? '저장된 답변에서 가져옴: ' + y.cats.join(', ') : ''; if ((y.asks || []).length) { b += (b ? '\n' : '') + '직접 확인할 것: ' + y.asks.join(', '); if (d) b += '. 초안에는 이 내용이 없어요.'; } }
      }
      q.textContent = d ? '이렇게 답할까요?' : '저장된 답변이 없어요. 직접 쓰거나 담당자에게 맡기세요.'; if (!d) redo.textContent = '초안 써줘';
      basis.textContent = b; if (d && !ta.dataset.mine) { ta.value = d; vw.textContent = d; }
      if (!ta.dataset.mine) edit(!d); if (o.stick) down();
    })();
    return o;
  }

  // 휴대폰 자판이 올라오면 보이는 높이에 맞춘다 (보내기 버튼이 자판에 가리지 않게)
  var vv = window.visualViewport; if (vv) { var vh = function () { document.documentElement.style.setProperty('--vh', vv.height + 'px'); if (narrow() && vv.scale === 1) { window.scrollTo(0, 0); if (body && app.ownerDocument.activeElement === inp) down(); } }; vv.addEventListener('resize', vh); vh(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && body) tick(); });
  boot();
})();
