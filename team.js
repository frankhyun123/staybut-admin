/* 사장님 전용 팀 화면. 응대팀: 답장이 필요한 손님 대화 + 답장 초안.
   - 접근은 서버가 막는다(is_owner). 이 파일에는 비밀값이 없다.
   - 손님 글은 모두 textContent 로 넣는다.
   - 보내기는 상담 탭과 같은 hostex-send 를 쓰고, 두 번 눌러야 나간다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { storageKey: 'sb-staybut-team' } });
  var app = document.getElementById('app'), host = document.getElementById('host');
  var CH = { airbnb: '에어비앤비', 'booking.com': '부킹닷컴', agoda: '아고다', expedia: '익스피디아' }, SEND = ['airbnb', 'booking.com', 'agoda'];
  var TEAM = { cs: '응대팀', cms: '프라이싱팀', op: '운영팀' }, FACE = { cs: '응대', cms: '가격', op: '운영' };
  var LN = { EN: '영어', JA: '일본어', ZH: '중국어', DE: '독일어', FR: '프랑스어', ES: '스페인어', IT: '이탈리아어', RU: '러시아어', ID: '인도네시아어', TH: '태국어', VI: '베트남어', PT: '포르투갈어', NL: '네덜란드어' };
  var ERRS = { blocked: '링크와 메신저 아이디는 보낼 수 없어요. 빼고 다시 보내 주세요.', too_fast: '너무 빨리 여러 번 보냈어요. 1분 뒤에 다시 해 주세요.', too_long: '2,000자 이하로 줄여 주세요.', locked: '보낼 권한이 없는 계정이에요.', no_address: '손님이 먼저 메시지를 보낸 아고다 예약만 답장할 수 있어요.', failed: '채널이 메시지를 받지 않았어요. 어드민 상담 탭에서 확인해 주세요.' };
  var cards = {}, pip = null, timer = null, seen = null, busy = false, body, form, inp, line, lines = {}, rows = {}, cur = '', ttl, pill, sig = '', noPosts = false;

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
    clearInterval(timer); frame(); load(); talk(); timer = setInterval(tick, 20000);
  }
  async function refuse() {
    await db.auth.signOut({ scope: 'local' }); login();
    app.prepend(el('p', 'empty', '이 계정은 어드민에서 쓰는 계정이라 여기서는 못 써요. 스테이벗 팀 전용으로 만든 계정으로 로그인해 주세요.'));
  }
  function retry() { app.textContent = ''; app.append(el('p', 'empty', '연결하지 못했어요. 인터넷을 확인하고 다시 열어 주세요.'), btn('다시 열기', '', boot)); }
  async function out() { await db.auth.signOut({ scope: 'local' }); login(); }
  function tick() { load(); talk(); }

  /* ── 틀 ── */
  // 팀마다 개인톡 하나씩. 왼쪽(휴대폰은 첫 화면)은 채팅 목록, 오른쪽은 대화.
  function frame() {
    app.textContent = ''; cards = {}; items = {}; lines = {}; rows = {}; seen = null; sig = ''; cur = '';
    var w = el('div', 'fr'), L = el('nav', 'list'), R = el('section', 'room'), lt = el('header', 'lt'); lt.append(el('h1', '', '채팅'));
    if ('documentPictureInPicture' in window) { var m = btn('작은 창', 'small', mini); m.id = 'mini'; lt.append(m); }
    L.append(lt); L.setAttribute('aria-label', '채팅 목록');
    Object.keys(TEAM).forEach(function (k) {
      var b = btn('', 'rw ' + k, function () { go2(k); }), x = el('span', 'tx'), a = el('span', 'l1'), c = el('span', 'l2'), o = rows[k] = { b: b, last: el('span', 'last', '아직 연락이 없어요'), time: el('time'), n: el('span', 'n') }; o.n.hidden = true;
      a.append(el('b', '', TEAM[k]), o.time); c.append(o.last, o.n); x.append(a, c); b.append(el('span', 'face', FACE[k]), x); L.append(b); lines[k] = el('div', 'line');
    });
    var t = el('header', 'top'), bk = btn('', 'bk', back); bk.setAttribute('aria-label', '채팅 목록으로'); ttl = el('h2'); t.append(bk, ttl);
    body = el('main', 'body');
    pill = btn('', 'pill', function () { var k = first(); if (k) cards[k].node.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }); pill.hidden = true;
    form = el('form', 'ask'); inp = el('input'); inp.maxLength = 1000; inp.enterKeyHint = 'send';
    var s = el('button', '', '전송'); form.append(inp, s);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); var x = inp.value.trim(); if (!x || s.disabled) { inp.focus(); return; } s.disabled = true;
      var r = await db.from('team_requests').insert({ team: cur, body: x }); s.disabled = false;
      if (r.error) { inp.setCustomValidity('보내지 못했어요. 다시 해 주세요.'); inp.reportValidity(); inp.setCustomValidity(''); return; }
      inp.value = ''; await talk(); down();
    });
    R.append(t, pill, body, form); w.append(L, el('p', 'pick', '채팅을 누르면 여기에 열려요.'), R); app.append(w); w.dataset.open = ''; app.fr = w; open('');
  }
  function open(k) {
    cur = k; app.fr.dataset.open = k; Object.keys(rows).forEach(function (x) { rows[x].b.setAttribute('aria-current', x === k ? 'true' : 'false'); });
    if (k) { line = lines[k]; body.className = 'body ' + k; body.replaceChildren(line); ttl.textContent = TEAM[k]; inp.value = ''; inp.placeholder = TEAM[k] + '에게 말하기' + (k === 'cs' ? ' (손님께 안 가요)' : ''); inp.setAttribute('aria-label', TEAM[k] + '에게 말하기'); }
    lay(); if (k) down();
  }
  function go2(k) { if (narrow() && !pip && !(history.state && history.state.c)) history.pushState({ c: 1 }, '');
    // 안 읽은 첫 말로 간다. 응대팀은 가장 오래 기다린 손님.
    var rd = Date.parse(mem('ibread:' + k) || 0) || 0, u, n; drop('u' + k);
    if (k === 'cs') { u = first(); n = u && cards[u].node; }
    else { n = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k && x.said && Date.parse(x.at) > rd; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); })[0];
      if (n) { u = el('p', 'day', '여기부터 새 연락'); u.team = k; u.at = new Date(Date.parse(n.at) - 1).toISOString(); put('u' + k, u); n = u; } }
    open(k); if (n) n.scrollIntoView({ block: 'start' }); if (!narrow()) inp.focus({ preventScroll: true }); }
  function back() { if (!pip && history.state && history.state.c) history.back(); else open(''); }
  window.addEventListener('popstate', function () { if (app.fr && app.fr.isConnected && narrow()) open(''); });
  function first() { return Object.keys(cards).filter(function (k) { return !cards[k].sent; }).sort(function (a, b) { return Date.parse(cards[a].at) - Date.parse(cards[b].at); })[0]; }
  function count() { if (!pill) return; var n = Object.keys(cards).filter(function (k) { return !cards[k].sent; }).length; pill.textContent = '답할 손님 ' + n + '명'; pill.hidden = !n || cur !== 'cs'; var N = badge(n); document.title = (N ? '(' + N + ') ' : '') + '스테이벗 팀'; if (pip) pip.document.title = document.title; }
  // 목록의 빨간 숫자: 응대팀은 답할 손님 수, 다른 팀은 안 읽은 말
  function badge(n) {
    var all = 0; Object.keys(rows).forEach(function (k) {
      var A = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }), z = A.filter(function (x) { return x.txt; }).pop(), o = rows[k];
      if (z) { o.last.textContent = z.txt; o.time.textContent = dayOf(z.at) === dayOf(Date.now()) ? hm(z.at) : md(new Date(Date.parse(z.at) + 324e5).toISOString()); }
      if (k === cur && z && !document.hidden) mem('ibread:' + k, z.at);
      var rd = Date.parse(mem('ibread:' + k) || 0) || 0, c = k === 'cs' ? n : 0; c += A.filter(function (x) { return x.said && Date.parse(x.at) > rd; }).length;
      o.n.textContent = c; o.n.hidden = !c; o.b.setAttribute('aria-label', TEAM[k] + ' 채팅 열기' + (c ? ', 새 연락 ' + c + '개' : '')); all += c;
    }); return all;
  }
  function down() { body.scrollTop = body.scrollHeight; }
  function near() { return body.scrollHeight - body.scrollTop - body.clientHeight < 120; }
  function hm(t) { return new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); }
  function dayOf(t) { return new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }); }

  /* 시간 순서로 한 줄에 세운다. 글을 쓰는 중인 칸은 옮기지 않는다. */
  var items = {};
  function from(team, at) { var d = el('section', 'say ' + team), c = el('div', 'col'); d.append(el('span', 'face', FACE[team]), c); c.append(el('p', 'who', TEAM[team])); d.col = c; d.team = team; d.at = at; return d; }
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
    if (!A.length) want.push(line.none || (line.none = el('p', 'day', team === 'cs' ? '답할 손님이 없어요. 문의가 오면 여기로 연락할게요.' : '아직 연락이 없어요.')));
    if (hold) { want.forEach(function (n) { if (!n.isConnected) line.append(n); }); return; }
    Array.from(line.children).forEach(function (n) { if (want.indexOf(n) < 0) n.remove(); });
    want.forEach(function (n, i) { if (line.children[i] !== n) line.insertBefore(n, line.children[i] || null); });
  }

  /* ── 내가 한 말 · 팀 답 · 팀이 먼저 한 말 ── */
  async function talk() {
    var R = await Promise.all([db.from('team_requests').select('id,team,body,reply,created_at,replied_at').order('created_at', { ascending: false }).limit(30), noPosts ? { data: [] } : db.from('team_posts').select('id,team,body,created_at').order('created_at', { ascending: false }).limit(30)]);
    var q = R[0].error ? null : R[0].data || [], p = R[1].error ? [] : R[1].data || []; if (!q) return; if (R[1].error) noPosts = true;
    var s = JSON.stringify([q, p]); if (s === sig) return; var was = near() || !sig, fresh = sig && (p.length && !items['p' + p[0].id] || q.some(function (x) { return x.reply && !items['a' + x.id]; })); var first1 = !sig; sig = s;
    q.forEach(function (x) {
      if (!items['q' + x.id]) { var m = el('section', 'say me'), c = el('div', 'col'); m.at = x.created_at; m.team = x.team; m.txt = x.body; var y = wt(bub(x.body), x.created_at); m.one = el('b', 'one', '1'); m.one.title = '팀이 아직 안 읽었어요'; y.lastChild.prepend(m.one, '\n'); c.append(y); m.append(c); put('q' + x.id, m); }
      items['q' + x.id].one.hidden = !!x.reply;
      if (x.reply && !items['a' + x.id]) { var a = from(x.team, x.replied_at || x.created_at); a.txt = x.reply; a.said = 1; a.col.append(wt(bub(x.reply), a.at)); put('a' + x.id, a); }
    });
    p.forEach(function (x) { if (items['p' + x.id]) return; var a = from(x.team, x.created_at); if (!first1) a.classList.add('new'); a.txt = x.body; a.said = 1; a.col.append(wt(bub(x.body), x.created_at)); put('p' + x.id, a); });
    lay(); if (was) down(); if (fresh) ding();
  }

  /* ── 작은 창: 다른 프로그램 위에 계속 떠 있다. 원래 탭은 열어 둬야 한다 ── */
  async function mini() {
    if (pip) { pip.close(); return; }
    try { pip = await documentPictureInPicture.requestWindow({ width: 380, height: 580 }); } catch (e) { return; }
    var l = pip.document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('team.css?v=4', location.href).href;
    var m = pip.document.createElement('meta'); m.name = 'referrer'; m.content = 'no-referrer'; pip.document.documentElement.lang = 'ko'; pip.document.title = '스테이벗 팀'; pip.document.head.append(l, m);
    pip.document.body.append(app); app.querySelector('#mini').textContent = '원래대로'; host.append(el('p', 'empty', '작은 창으로 보고 있어요. 이 탭은 닫지 마세요.'));
    pip.setInterval(tick, 20000);
    pip.addEventListener('pagehide', function () { host.textContent = ''; host.append(app); var b = app.querySelector('#mini'); if (b) b.textContent = '작은 창'; pip = null; });
  }
  function ding() {
    try { var A = window.AudioContext || window.webkitAudioContext, a = ding.a || (ding.a = new A()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .4); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .4); } catch (e) {}
  }

  /* ── 응대팀 ── */
  async function load() {
    if (busy) return; busy = true;
    try {
      var r = await db.from('hostex_conversations').select('id,channel_type,room_number,checkin_date,checkout_date,last_message,last_sender,last_guest_at,done_at').eq('last_sender', 'guest').order('last_guest_at', { ascending: true }).limit(300);
      if (r.error) { if (!Object.keys(cards).length && !items.err) { var z = el('p', 'note', '손님 대화를 불러오지 못했어요. 20초 뒤에 다시 해 볼게요.'); z.team = 'cs'; z.at = new Date().toISOString(); put('err', z); lay(); } return; } drop('err');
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
    var o = { at: c.last_guest_at, node: from('cs', c.last_guest_at), all: false }, can = SEND.indexOf(c.channel_type) >= 0, sure = false, out = null, rid = null, orig = null;
    var ch = CH[c.channel_type] || c.channel_type || '', room = c.room_number ? c.room_number + '호' : '객실 미정', nights = c.checkin_date ? Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5) : 0;
    o.node.txt = room + ' ' + ch + ': ' + (c.last_message || ''); var top = el('div', 'b ask1'); top.append(el('b', '', room + ' ' + ch + ' 손님이에요'), el('p', 's', nights ? md(c.checkin_date) + ' ~ ' + md(c.checkout_date) + ' · ' + nights + '박' : '')); o.stick = near() || seen === null;
    var ex = btn('이전 대화 보기', 'link', function () { o.all = !o.all; ex.textContent = o.all ? '최근 것만 보기' : '이전 대화 보기'; msgs(o, c); });
    o.box = el('div'); var q = el('p', 's', '답장을 준비하는 중'), ta = o.ta = el('textarea'), basis = el('p', 's'), pv = el('div', 'pv'), a = el('div', 'a'), st = el('p', 'st'); pv.hidden = true; st.setAttribute('role', 'status'); ta.maxLength = 2000; ta.setAttribute('aria-label', '답장'); ta.placeholder = '답장을 쓰세요';
    o.say = function (x, k) { st.className = 'st ' + (k || ''); st.textContent = x || ''; };
    var send = btn('보내기', 'pri', go), redo = btn('다시 써줘', '', async function () { redo.disabled = true; var r = await db.from('team_requests').insert({ team: 'cs', conversation_id: c.id, body: '답장 초안을 다시 써 주세요' }); o.say(r.error ? '요청하지 못했어요. 다시 해 주세요.' : '응대팀이 다음에 일할 때 새로 써요. 급하면 직접 고쳐서 보내세요.', r.error ? 'bad' : ''); if (r.error) redo.disabled = false; else talk(); }),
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
      var m = el('section', 'say me'), k = el('div', 'col'); m.at = new Date().toISOString(); m.team = 'cs'; m.txt = out; k.append(wt(bub(out), m.at, room + ' 손님께')); m.append(k); put('s' + rid, m);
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
      q.textContent = d ? '이렇게 답할까요?' : '저장된 답변이 없어요. 직접 쓰거나 응대팀에 맡기세요.'; if (!d) redo.textContent = '초안 써줘';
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
