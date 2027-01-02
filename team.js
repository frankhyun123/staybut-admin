/* 사장님 전용 팀 화면. 채널운영팀·프라이싱팀·청소팀·재무팀이 각자 채팅방으로 연락한다. 채널운영팀 방 안에서 채널별로 골라 본다.
   - 접근은 서버가 막는다(is_owner). 이 파일에는 비밀값이 없다.
   - 손님 글은 모두 textContent 로 넣는다.
   - 보내기는 상담 탭과 같은 hostex-send 를 쓰고, 두 번 눌러야 나간다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { storageKey: 'sb-staybut-team' } });
  var app = document.getElementById('app'), host = document.getElementById('host');
  var CH = { airbnb: '에어비앤비', 'booking.com': '부킹닷컴', agoda: '아고다', expedia: '익스피디아' }, SEND = ['airbnb', 'booking.com', 'agoda'];
  var TEAM = { air: '이서연 매니저 (에어비앤비)', book: '박준호 매니저 (부킹닷컴)', agd: '최하린 매니저 (아고다)', exp: '한지우 매니저 (익스피디아·기타)', cms: '김미영 팀장 (프라이싱팀)', op: '정깔끔 팀장 (청소팀)', fin: '오세진 팀장 (재무팀)' };
  // 이름은 화면에서만 쓰는 가상의 이름이다. 손님에게는 나가지 않는다.
  // 채널 매니저도 방이 하나씩 있다. cs 는 방을 나누기 전에 채널운영팀 방에서 한 말
  var NAME = { air: TEAM.air, book: TEAM.book, agd: TEAM.agd, exp: TEAM.exp, cs: '채널운영팀', cms: TEAM.cms, op: TEAM.op, fin: TEAM.fin }, CHIP = { '': '전체', air: '에어비앤비', book: '부킹닷컴', agd: '아고다', exp: '기타' };
  // 프로필 얼굴: [머리카락 색, 머리 모양, 안경, 모자]
  var HAIR = { bob: 'M12 25C10 11 17 6 24 6s14 5 12 19c0 3-3 5-5 5V20c-5 0-9-2-11-5-1 3-3 5-3 5v10c-2 0-5-2-5-5z', cut: 'M14 21C12 11 18 6 24 6s12 5 10 15c-1-3-2-5-4-6-4 1-9 1-12-1-2 2-3 4-4 7z', side: 'M14 22C11 10 19 5 26 6c7 1 10 7 8 16-1-3-2-5-3-7-6 1-10-1-13-4 0 4-2 7-4 11z', cap: 'M13 17C13 9 18 6 24 6s11 3 11 11l5 2c-9 1-18 0-27-2z' };
  var LOOK = { air: ['#3a221b', 'bob'], book: ['#1f1f24', 'cut'], agd: ['#5b3420', 'side'], exp: ['#44444c', 'cut'], cms: ['#26190f', 'bob', 1], op: ['#ffd23f', 'cap'], fin: ['#1f1f24', 'side', 1] };
  // TF 단체방: 안건마다 하나씩 생긴다. 방 이름표(TEAM)에 'tf번호'로 넣고, 말한 사람 이름은 NAME 을 쓴다
  var TF = {};
  function isT(k) { return k.slice(0, 2) === 'tf'; }
  function nick(n) { return n.split(' (')[0]; }
  function face(k) {
    if (isT(k)) { var g = el('span', 'face tff'); g.append(el('b', '', 'TF')); return g; }
    var N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'), d = el('span', 'face'), L = LOOK[k] || LOOK.air;
    function a(t, o) { var e = document.createElementNS(N, t); Object.keys(o).forEach(function (x) { e.setAttribute(x, o[x]); }); v.append(e); }
    v.setAttribute('viewBox', '0 0 48 48'); v.setAttribute('aria-hidden', 'true');
    a('path', { d: 'M6 50c0-11 8-15 18-15s18 4 18 15z', fill: '#fff' }); a('path', { d: 'M20 29h8v7c-2 3-6 3-8 0z', fill: '#eab592' }); a('ellipse', { cx: 24, cy: 22, rx: 10, ry: 11, fill: '#ffd0ae' });
    a('path', { d: HAIR[L[1]], fill: L[0] }); a('circle', { cx: 20, cy: 23, r: 1.3, fill: '#2a2024' }); a('circle', { cx: 28, cy: 23, r: 1.3, fill: '#2a2024' }); a('path', { d: 'M20.5 27.5c2 2 5 2 7 0', fill: 'none', stroke: '#a8483c', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    if (L[2]) a('path', { d: 'M16 23a4 3.6 0 1 0 8 0a4 3.6 0 1 0-8 0M24 23a4 3.6 0 1 0 8 0a4 3.6 0 1 0-8 0', fill: 'none', stroke: '#2a2024', 'stroke-width': 1.1 });
    d.append(v); return d;
  }
  var ROOM = { airbnb: 'air', 'booking.com': 'book', booking: 'book', agoda: 'agd' }, GUEST = ['air', 'book', 'agd', 'exp'];
  function roomOf(t) { return ROOM[t] || 'exp'; }
  function isG(k) { return GUEST.indexOf(k) >= 0; }
  function rm(k) { return k === 'cs' || k === 'chan' ? 'air' : k; }
  var LN = { EN: '영어', JA: '일본어', ZH: '중국어', DE: '독일어', FR: '프랑스어', ES: '스페인어', IT: '이탈리아어', RU: '러시아어', ID: '인도네시아어', TH: '태국어', VI: '베트남어', PT: '포르투갈어', NL: '네덜란드어' };
  var ERRS = { blocked: '링크와 메신저 아이디는 보낼 수 없어요. 빼고 다시 보내 주세요.', too_fast: '너무 빨리 여러 번 보냈어요. 1분 뒤에 다시 해 주세요.', too_long: '2,000자 이하로 줄여 주세요.', locked: '보낼 권한이 없는 계정이에요.', no_address: '손님이 먼저 메시지를 보낸 아고다 예약만 답장할 수 있어요.', failed: '채널이 메시지를 받지 않았어요. 어드민 상담 탭에서 확인해 주세요.' };
  // 방 하나만 따로 띄운 창 (?room=방&solo=1). 목록과 뒤로 가기가 없다
  var TOUCH = matchMedia('(pointer:coarse)').matches;
  var cards = {}, pip = null, timer = null, seen = null, busy = false, body, form, inp, infoBtn, bellBox, noteBox, flt = '', sift = '', sifts, none0, listBox, side, line, lines = {}, rows = {}, cur = '', ttl, pill, sig = '', noPosts = false;

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(x, c, f) { var b = el('button', c, x); b.type = 'button'; b.addEventListener('click', f); return b; }
  function mem(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function md(d) { var p = String(d).slice(5, 10).split('-'); return +p[0] + '/' + +p[1]; }
  function ago(s) { var m = Math.floor((Date.now() - Date.parse(s)) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; }
  function uid() { return crypto.randomUUID(); }
  function ko(t) { return /[가-힣]/.test(t || ''); }
  // "Booking.com" 같은 예약 사이트 이름은 점 때문에 링크로 걸린다. 이름만 남긴다. 주소(뒤에 / 나 다른 글자가 붙은 것)는 그대로 두어 막힌다
  function brand(t) { return String(t || '').replace(/(^|[^\w.@\/:-])(booking|airbnb|agoda|expedia)\.com(?![\w\/:?#@-]|\.\w)/gi, function (m, a, n) { return a + n[0].toUpperCase() + n.slice(1).toLowerCase(); }); }
  function hasLink(t) { t = String(t || '').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+(?![\w\/-]|\.\w)/g, ' '); return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|io|me|co|org|ly|gl)\b|카카오톡|카톡|kakao|whatsapp|wechat|line\s*id|telegram)/i.test(t); }
  // 아래 세 규칙은 어드민 상담 탭과 같다
  var BYE = /^(?:[\s!.~^ㅎㅋㅠ😊🙏👍❤️♥︎:)]|감사합니당|감사합니다|감사|고맙습니다|고맙|고마워요|고마워|알겠습니다|알겠어요|알겠|넵|네|예|확인|좋아요|좋습니다|수고하세요|수고|안녕히|ok|okay|okey|thanks|thank you|thank|thx|ty|great|perfect|got it|noted|sure|cool|nice|wonderful|see you|bye|merci|danke|gracias|grazie|ありがとう|了解|わかりました|承知|谢谢|謝謝|好的|收到)+$/i;
  function bye(t) { t = String(t || '').trim(); return !!t && t.length <= 60 && !/[?？]/.test(t) && BYE.test(t.replace(/[,，、]/g, ' ')); }
  function hello(c) { return typeof c.only_bye === 'boolean' ? c.only_bye : bye(c.last_message); }
  function wants(c) { return c.last_sender === 'guest' && !(c.done_at && Date.parse(c.done_at) >= Date.parse(c.last_guest_at)) && !hello(c) && Date.now() - Date.parse(c.last_guest_at) < 14 * 864e5; }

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
  // 알림을 눌러 열린 앱 창은 화면 오른쪽에 붙인다. 브라우저 탭은 크기를 바꿀 수 없어서 그대로 열린다
  function dock() {
    if (!/[?&]dock=1/.test(location.search) || TOUCH || !matchMedia('(display-mode:standalone)').matches) return;
    var c = window.screen, w = Math.min(420, c.availWidth); try { window.resizeTo(w, c.availHeight); window.moveTo((c.availLeft || 0) + c.availWidth - w, c.availTop || 0); } catch (e) {}
  }
  dock();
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
    rdAll = false; await rdSync(); await Promise.all([load(), talk(), facts()]); bell();
    var U = new URLSearchParams(location.search), g = U.get('room'), mk = U.get('m'); if (U.get('dock') && !g) history.replaceState(null, '', location.pathname); if (g && lines[rm(g)]) { history.replaceState(null, '', location.pathname); go2(rm(g)); if (mk) jump(mk); }
  }
  async function refuse() {
    await db.auth.signOut({ scope: 'local' }); login();
    app.prepend(el('p', 'empty', '이 계정은 어드민에서 쓰는 계정이라 여기서는 못 써요. 스테이벗 팀 전용으로 만든 계정으로 로그인해 주세요.'));
  }
  function retry() { app.textContent = ''; app.append(el('p', 'empty', '연결하지 못했어요. 인터넷을 확인하고 다시 열어 주세요.'), btn('다시 열기', '', boot)); }
  async function out() { await bellOff(); await db.auth.signOut({ scope: 'local' }); login(); }
  function tick() { rdSync(); load(); talk(); if (Date.now() - factAt > 3e5) facts(); }

  /* ── 틀 ── */
  var ICO = { dots: 'M5 12h.01M12 12h.01M19 12h.01', inset: 'M4 5h16v14H4zM12 12h8v7h-8z', find: 'M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13M15.300 15.300L20 20', chat: 'M12 4c-5 0-9 3.1-9 7 0 2.500 1.700 4.700 4.200 5.900L6.500 20l3.600-2.200c.6.1 1.200.2 1.900.2 5 0 9-3.100 9-7s-4-7-9-7z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4', sound: 'M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11', exit: 'M10 4H5v16h5M14.500 8l4 4-4 4M18 12H9.500', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7' };
  ICO.belloff = ICO.bell + 'M4 4l16 16'; ICO.mute = 'M4 10v4h3.500L12 18V6L7.500 10zM16 9.500l5 5M21 9.500l-5 5';
  function ico(k) { var N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('class', 'ico ' + k); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICO[k]); v.append(p); return v; }
  function pict(b, k, t) { b.textContent = ''; b.append(ico(k), t); }
  function note(t) { if (noteBox) noteBox.textContent = t; }
  // 팀마다 개인톡 하나씩. 왼쪽(휴대폰은 첫 화면)은 채팅 목록, 오른쪽은 대화.
  function frame() {
    app.textContent = ''; cards = {}; items = {}; lines = {}; rows = {}; seen = null; sig = ''; cur = '';
    var w = el('div', 'fr'), L = el('nav', 'list'), R = el('section', 'room');
    L.setAttribute('aria-label', '채팅 목록'); var hd = el('header', 'lt'); var lg = el('img'), h1 = el('h1'); lg.src = 'team-logo.png?v=2'; lg.alt = ''; lg.width = lg.height = 38; h1.append(lg, 'STAY BUT'); var mb = btn('', 'more', function () { menu(mm.hidden); }), mm = el('div', 'menu'); mb.append(ico('dots')); mb.setAttribute('aria-label', '설정 메뉴'); mm.hidden = true; hd.append(h1, mb, mm); listBox = el('div', 'pg'); var pg = el('div', 'lc'); pg.append(hd, finder(), sifts = el('div', 'sift'), none0 = el('p', 'none', '안 읽은 대화가 없어요.'), listBox, foundBox); none0.hidden = true;
    sift = ''; sifts.setAttribute('role', 'group'); sifts.setAttribute('aria-label', '대화 골라 보기'); [['', '전체'], ['1', '안읽음']].forEach(function (d) { var b = btn(d[1], '', function () { sift = d[0]; [].forEach.call(sifts.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); count(); }); b.setAttribute('aria-pressed', String(!d[0])); sifts.append(b); }); L.append(pg);
    Object.keys(TEAM).forEach(addRow);
    // 오른쪽 위 점 세 개: 작은 창, 알림, 소리, 로그아웃
    function menu(on) { mm.hidden = !on; mb.setAttribute('aria-expanded', String(on)); }
    menu(false); L.addEventListener('click', function (e) { if (!mm.hidden && !mb.contains(e.target) && !mm.contains(e.target)) menu(false); }); if (!frame.on) { frame.on = 1; app.addEventListener('click', function (e) { var m = app.querySelector('.menu'); if (m && !m.hidden && !e.target.closest('.list')) { m.hidden = true; app.querySelector('.more').setAttribute('aria-expanded', 'false'); } }); }
    hd.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mm.hidden) { menu(false); mb.focus(); } });
    var small = btn('', 'mwin', function () { menu(false); mini(); }), sure = 0, snd = btn('', '', function () { mem('ibsound', mem('ibsound') === 'off' ? 'on' : 'off'); sndT(); if (mem('ibsound') !== 'off') ding(); }), sndT = function () { var off = mem('ibsound') === 'off'; pict(snd, off ? 'mute' : 'sound', off ? '소리 켜기' : '소리 끄기'); }; sndT();
    var bye = btn('', '', function () { if (Date.now() - sure < 5000) return out(); sure = Date.now(); pict(bye, 'exit', '한 번 더 누르세요'); setTimeout(function () { if (Date.now() - sure > 4900) pict(bye, 'exit', '로그아웃'); }, 5000); }); pict(bye, 'exit', '로그아웃');
    pict(small, 'inset', '항상 위에 띄우기'); small.hidden = TOUCH; mm.append(small, bellBox = el('span', 'bell'), snd, bye); pg.append(noteBox = el('p', 'st')); noteBox.setAttribute('role', 'status');
    var t = el('header', 'top'), bk = btn('', 'bk', back); bk.setAttribute('aria-label', '채팅 목록으로'); ttl = el('div', 'hd'); t.append(bk, ttl, infoBtn = btn('닫기', 'small inf', function () { info(false); inp.focus({ preventScroll: true }); }));
    side = el('aside', 'side');
    body = el('main', 'body');
    pill = btn('', 'pill', function () { if (stickOff) stickOff(); var k = first(cur); if (k) cards[k].node.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }); pill.hidden = true;
    form = el('form', 'ask'); inp = el('textarea'); inp.rows = 1; inp.maxLength = 1000; inp.addEventListener('input', function () { grow(); warm(); });
    // 컴퓨터는 Enter로 보내고 Shift+Enter로 줄을 바꾼다. 휴대폰은 Enter가 줄 바꾸기. (한글을 쓰는 중에도 두 번 보내지 않게 글자가 들어가기 직전에 막는다)
    var shift = false, touch = matchMedia('(pointer:coarse)').matches; inp.enterKeyHint = touch ? 'enter' : 'send'; inp.addEventListener('keydown', function (e) { shift = e.shiftKey; });
    inp.addEventListener('beforeinput', function (e) { if (touch || shift || e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return; e.preventDefault(); form.requestSubmit(); });
    var s = el('button', '', '전송'); pickIn = el('input'); pickIn.type = 'file'; pickIn.multiple = true; pickIn.accept = 'image/*,application/pdf,text/plain'; pickIn.hidden = true;
    plus = btn('+', 'pls', function () { pickIn.value = ''; pickIn.click(); }); plus.setAttribute('aria-label', '사진이나 파일 넣기'); pickIn.addEventListener('change', function () { attach(pickIn.files); });
    strip = el('div', 'fst'); strip.hidden = true; form.append(strip, pickIn, plus, inp, s);
    inp.addEventListener('paste', function (e) { var F = e.clipboardData && e.clipboardData.files; if (F && F.length && !isT(cur)) { e.preventDefault(); attach(F); } });
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); var x = inp.value.trim(), F = isT(cur) ? [] : att.slice(); if (!x && !F.length || s.disabled || attBusy) { inp.focus(); return; } var st = isT(cur) || F.length ? null : asks(x); if (st !== null) { inp.value = ''; grow(); flt = st; info(true); paint(); return; } s.disabled = true;
      if (F.length) s.textContent = '보내는 중'; var r = isT(cur) ? await db.rpc('owner_tf_say', { p_tf: cur.slice(2), p_body: x }) : F.length ? await db.rpc('owner_send_files', { p_team: cur, p_body: x, p_files: F.map(function (f) { return { mime: f.mime, name: f.name, b64: f.b64 }; }) }) : await db.from('team_requests').insert({ team: cur, body: x }); s.disabled = false; s.textContent = '전송'; if (isT(cur) && r.data === false) r.error = 1;
      if (r.error) { inp.setCustomValidity('보내지 못했어요. 다시 해 주세요.'); inp.reportValidity(); inp.setCustomValidity(''); return; }
      inp.value = ''; att = []; attPaint(); grow(); warmAt = 0; await talk(); down(); hurry();
    });
    R.append(t, pill, body, form); w.append(L, el('p', 'pick', '채팅을 누르면 여기에 열려요.'), R, side); app.append(w); w.dataset.open = ''; app.fr = w; open('');
  }
  function addRow(k) {
      var b = btn('', 'rw ' + k, function () { go2(k); }), x = el('span', 'tx'), a = el('span', 'l1'), c = el('span', 'l2'), o = rows[k] = { b: b, last: el('span', 'last', isG(k) ? '지금 답할 손님이 없어요' : isT(k) ? '의논을 시작하는 중이에요' : '아직 연락이 없어요'), time: el('time'), n: el('span', 'n') }; o.n.hidden = true;
      a.append(o.name = el('b', '', TEAM[k]), o.time); c.append(o.last, o.n); x.append(a, c); b.append(face(k), x); listBox.append(b); lines[k] = el('div', 'line');
  }
  /* ── 검색: 방 이름·담당자 이름, 그리고 지난 대화 내용 ── */
  var foundBox, findIn, findNo = 0;
  function plain(t) { return String(t || '').replace(/\s/g, '').toLowerCase(); }
  function finder() {
    var w = el('label', 'fnd'), t = 0; findIn = el('input'); findIn.type = 'search'; findIn.maxLength = 50; findIn.placeholder = '채팅방, 대화 내용 검색'; findIn.setAttribute('aria-label', findIn.placeholder); findIn.autocomplete = 'off'; w.append(ico('find'), findIn);
    foundBox = el('div', 'pg found'); foundBox.hidden = true;
    findIn.addEventListener('input', function () { clearTimeout(t); t = setTimeout(search, 250); });
    findIn.addEventListener('keydown', function (e) { if (e.key === 'Escape') { findIn.value = ''; search(); } });
    return w;
  }
  function mark1(t, k) { // 찾은 말 앞뒤만 보여 주고 그 말을 표시한다
    var d = el('span', 'last'), s = String(t).replace(/\s+/g, ' '), i = s.toLowerCase().indexOf(k.toLowerCase()); if (i < 0) { d.textContent = s; return d; }
    d.append((i > 14 ? '…' : '') + s.slice(Math.max(0, i - 14), i), el('mark', '', s.slice(i, i + k.length)), s.slice(i + k.length, i + 80)); return d;
  }
  async function search() {
    var k = findIn.value.trim().replace(/\s+/g, ' '), me = ++findNo; listBox.hidden = sifts.hidden = !!k; if (k) none0.hidden = true; else count(); foundBox.hidden = !k; if (!k) { foundBox.textContent = ''; return; }
    function row(room, name, time, sub, f) { var b = btn('', 'rw', f), x = el('span', 'tx'), a = el('span', 'l1'), c = el('span', 'l2'); a.append(el('b', '', name), el('time', '', time)); c.append(sub); x.append(a, c); b.append(face(room), x); return b; }
    var L = [], n = plain(k); Object.keys(TEAM).forEach(function (r) { if (plain(TEAM[r]).indexOf(n) >= 0) L.push(row(r, TEAM[r], '', el('span', 'last', '채팅방'), function () { go2(r); })); });
    var head = L.length ? [el('p', 'fh', '채팅방')].concat(L) : [], st = el('p', 'fh', k.length < 2 ? '대화 내용은 두 글자부터 찾아요.' : '대화를 찾는 중'); foundBox.replaceChildren.apply(foundBox, head.concat(st)); if (k.length < 2) return;
    var like = '%' + k.replace(/[\\%_]/g, '\\$&').replace(/\*/g, '_') + '%', C = 'id,team,body,reply,created_at,replied_at,conversation_id,files', o = { ascending: false }, R;
    try { R = await Promise.all([db.from('team_requests').select(C).ilike('body', like).order('created_at', o).limit(20), db.from('team_requests').select(C).ilike('reply', like).order('created_at', o).limit(20), db.from('team_posts').select('id,team,body,created_at').ilike('body', like).order('created_at', o).limit(20)]); } catch (e) { R = [{ error: 1 }]; }
    if (me !== findNo) return; if (R.some(function (x) { return x.error; })) { st.textContent = '대화를 찾지 못했어요. 잠시 뒤에 다시 해 주세요.'; return; }
    var H = []; R.forEach(function (x, i) { (x.data || []).forEach(function (d) { if (NAME[d.team]) H.push({ key: 'qap'[i] + d.id, d: d, at: i === 1 ? d.replied_at || d.created_at : d.created_at, t: i === 1 ? d.reply : d.body, who: i ? nick(NAME[i === 1 ? chanOf(d) : d.team]) : '나' }); }); });
    H.sort(function (a, b) { return Date.parse(b.at) - Date.parse(a.at); }); st.textContent = H.length ? '대화' : L.length ? '이 말이 들어간 대화는 없어요.' : '찾는 말이 없어요.';
    H.slice(0, 30).forEach(function (h) { var r = rm(chanOf(h.d)), z = mark1(h.t, k); z.prepend(h.who + ': '); foundBox.append(row(r, nick(TEAM[r]), dayOf(h.at) === dayOf(Date.now()) ? hm(h.at) : md(new Date(Date.parse(h.at) + 324e5).toISOString()), z, function () { go2(r); jump(h.key, h.d); })); });
  }
  // 찾은 말이 있는 곳으로 간다. 아직 안 불러온 옛날 말이면 그 말만 가져와 제자리에 넣는다
  async function jump(key, d) {
    var id = key.slice(1); if (!/^[qap][\w-]{1,60}$/.test(key)) return;
    if (!items[key]) { if (!d) { var r = key[0] === 'p' ? await db.from('team_posts').select('id,team,body,created_at').eq('id', id).maybeSingle() : await db.from('team_requests').select('id,team,body,reply,created_at,replied_at,conversation_id,files').eq('id', id).maybeSingle(); d = r.data; } if (!d) return; if (key[0] === 'p') addP(d); else addQ(d, [d]); lay(); }
    var n = items[key]; if (!n) return; if (stickOff) stickOff(); n.scrollIntoView({ block: 'center' }); n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit');
  }
  window.sbJump = function (key) { jump(key); };
  /* ── 사진·파일 넣기: 최대 3개. 사진은 화면에서 줄여 다시 그려 보내므로 찍은 곳 같은 숨은 정보가 빠진다. 7일 뒤 서버에서 지워진다 ── */
  var att = [], attBusy = 0, strip, plus, pickIn;
  function say1(t) { inp.setCustomValidity(t); inp.reportValidity(); inp.setCustomValidity(''); }
  function readAs(f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result)); }; r.onerror = no; r.readAsDataURL(f); }); }
  async function shrink(f) {
    var g = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(g.width, g.height)), c = el('canvas'), x; c.width = Math.max(1, Math.round(g.width * k)); c.height = Math.max(1, Math.round(g.height * k));
    x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height); g.close(); return c.toDataURL('image/jpeg', .85);
  }
  async function attach(list) {
    var F = Array.from(list || []), room = cur; if (!F.length || isT(room)) return; if (att.length + F.length > 3) { say1('한 번에 3개까지 넣을 수 있어요.'); F = F.slice(0, Math.max(0, 3 - att.length)); }
    attBusy++; attPaint(); for (var i = 0; i < F.length; i++) { var f = F[i], img = /^image\//.test(f.type), m = img ? 'image/jpeg' : f.type === 'application/pdf' || f.type === 'text/plain' ? f.type : '', u;
      if (!m) { say1('사진, PDF, 글자 파일(txt)만 넣을 수 있어요.'); continue; } if (!img && f.size > 3e6) { say1('파일이 너무 커요. 3MB까지 넣을 수 있어요.'); continue; } if (!f.size) { say1('빈 파일이에요.'); continue; }
      try { u = img ? await shrink(f) : await readAs(f); } catch (e) { say1('이 파일은 열 수 없어요. 화면을 캡처해서 넣어 주세요.'); continue; }
      if (room === cur && att.length < 3) att.push({ mime: m, name: (f.name || '사진').slice(0, 80), b64: u.slice(u.indexOf(',') + 1), url: img ? u : '' }); }
    attBusy--; attPaint(); inp.focus({ preventScroll: true });
  }
  function attPaint() {
    var was = near(); strip.replaceChildren(); strip.hidden = !att.length && !attBusy;
    att.forEach(function (f, i) { var d = el('div', 'fit'), g, x = btn('×', '', function () { att.splice(i, 1); attPaint(); inp.focus(); }); if (f.url) { g = el('img'); g.src = f.url; g.alt = f.name; } else g = el('span', '', f.name); x.setAttribute('aria-label', f.name + ' 빼기'); d.append(g, x); strip.append(d); });
    if (attBusy) strip.append(el('p', '', '불러오는 중')); if (was) down();
  }
  // 대화 안의 사진: 처음 보일 때 한 번만 가져온다. 누르면 크게 본다
  async function pics(c, x, before) {
    var box = el('div', 'pcs'); c.insertBefore(box, before); var P = el('p', 's', '사진 불러오는 중'); box.append(P); var was = near(), r; try { r = await db.from('team_files').select('n,mime,name,b64').eq('request_id', x.id).order('n'); } catch (e) { r = { error: 1 }; }
    if (r.error) { P.textContent = '사진을 불러오지 못했어요.'; return; } if (!(r.data || []).length) { P.textContent = '첨부한 사진은 7일이 지나 지워졌어요.'; return; } P.remove();
    r.data.forEach(function (f) { if (f.mime !== 'image/jpeg' || !/^[A-Za-z0-9+/=\s]+$/.test(f.b64)) { box.append(el('span', 'fnm', f.name)); return; } var g = el('img'), b = btn('', 'pc1', function () { big(g.src, f.name); }); g.alt = f.name; g.onload = function () { if (was) down(); }; g.src = 'data:image/jpeg;base64,' + f.b64; b.setAttribute('aria-label', f.name + ' 크게 보기'); b.append(g); box.append(b); }); if (was) down();
  }
  function big(u, n) { var d = el('dialog', 'big'), g = el('img'), x = btn('닫기', '', function () { d.close(); }); g.src = u; g.alt = n; d.append(g, x); d.addEventListener('click', function (e) { if (e.target === d || e.target === g) d.close(); }); d.addEventListener('close', function () { d.remove(); }); app.append(d); d.showModal(); }
  // 쓰는 만큼 입력칸이 늘어난다. 다 못 보여 줄 만큼 길면 그 안에서 스크롤
  function grow() { var was = near(); inp.style.whiteSpace = inp.value ? '' : 'nowrap'; inp.style.height = '46px'; var h = inp.scrollHeight; inp.style.height = Math.max(46, Math.min(h, 190)) + 'px'; inp.style.overflowY = h > 190 ? 'auto' : 'hidden'; if (was) down(); }
  // 대화방 위쪽: 얼굴, 이름, 그 아래 어느 팀인지
  function head() {
    var k = cur, p = isT(k) ? ['', TF[k].title, tfSub(k)] : /^(.*?) \((.*)\)$/.exec(TEAM[k]), w = el('span', k), x = el('span', 'tx');
    w.append(face(k)); x.append(el('h2', '', p[1]), el('p', '', p[2])); ttl.replaceChildren(w, x);
  }
  function talkTo() { head(); var end = isT(cur) && TF[cur].status === 'done'; form.hidden = end; if (isT(cur)) { inp.placeholder = 'TF 방에 말하기'; inp.setAttribute('aria-label', inp.placeholder); return; } var n = nick(TEAM[cur]); inp.placeholder = n + '에게 말하기' + (isG(cur) ? ' (손님께 안 가요)' : ''); inp.setAttribute('aria-label', n + '에게 말하기'); }
  // "현황 보여줘"라고 하면 현황을 띄운다. 채널 이름을 붙이면 그 채널만. 현황 말이 아니면 null
  function asks(x) {
    var m = /^(.*?)(?:지금|오늘|전체|우리)?현황(?:판|표)?(?:좀|한번|을|도|보여|열어|띄워|알려|가져와|확인|해|줘|달라고?|주세요|봐|볼래|보자|볼게|어때|요)*$/.exec(x.replace(/[\s.,!?~]/g, '')), a = m && m[1].replace(/(매니저|담당자?|팀장|팀)?님?$/, '');
    if (!m) return null; if (!a) return isG(cur) ? cur : '';
    if (!isG(cur)) return { cms: /^(김?미영|가격|프라이싱)$/, op: /^(정?깔끔|청소)$/, fin: /^(오?세진|재무)$/ }[cur].test(a) ? '' : null;
    return /^(이?서연|에어비[앤엔]?비?)$/.test(a) ? 'air' : /^(박?준호|부킹(닷?컴)?)$/.test(a) ? 'book' : /^(최?하린|아고다)$/.test(a) ? 'agd' : /^(한?지우|익스(피디아)?|기타)$/.test(a) ? 'exp' : /^채널(운영)?$/.test(a) ? cur : null;
  }
  function info(on) { app.fr.dataset.info = on ? '1' : ''; infoBtn.hidden = !on; }
  function open(k) {
    cur = k; flt = isG(k) ? k : ''; info(false); paint(); app.fr.dataset.open = k; Object.keys(rows).forEach(function (x) { rows[x].b.setAttribute('aria-current', x === k ? 'true' : 'false'); });
    if (k) { line = lines[k]; body.className = 'body ' + k; body.replaceChildren(line); inp.value = ''; att = []; attPaint(); plus.hidden = isT(k); talkTo(); grow(); }
    lay(); if (k) down();
  }
  function go2(k) { if (narrow() && !pip && !(history.state && history.state.c)) history.pushState({ c: 1 }, '');
    // 항상 맨 아래 최근 말로 간다. 답할 손님은 위쪽 "답할 손님" 버튼으로 찾아간다.
    var rd = readAt(k), u, n; drop('u' + k);
    { n = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k && unread(x, k, rd); }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); })[0];
      if (n) { u = el('p', 'day', '여기부터 새 연락'); u.team = k; u.at = new Date(Date.parse(n.at) - 1).toISOString(); put('u' + k, u); } }
    open(k); stick(); if (!narrow()) inp.focus({ preventScroll: true }); }
  function back() { if (app.fr.dataset.info) return info(false); if (!pip && history.state && history.state.c) history.back(); else open(''); }
  window.addEventListener('popstate', function () { if (app.fr && app.fr.isConnected && narrow()) open(''); });
  function readAt(k) { var v = mem('ibread:' + k); return v ? Date.parse(v) : Date.now() - 864e5; }
  // 어디까지 읽었는지는 계정에 저장한다. 컴퓨터에서 읽으면 휴대폰 숫자도 사라진다. 대화 내용은 보내지 않는다
  var RD = {}, rdQ = {}, rdOn = false, rdT = null, rdAll = false;
  function sgOf(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function rdSig(k, g) { return !!(RD[k] && RD[k].indexOf(g) >= 0); }
  function unread(x, k, rd) { return x.said && Date.parse(x.at) > rd && !(x.full && rdSig(k, sgOf(x.full))); }
  function rdPut(k, at, g) {
    var q = rdQ[k] || (rdQ[k] = { room: k, sigs: [] }); if (at && (!q.at || Date.parse(at) > Date.parse(q.at))) q.at = at;
    if (g && !rdSig(k, g)) { (RD[k] || (RD[k] = [])).push(g); q.sigs.push(g); }
    clearTimeout(rdT); rdT = setTimeout(rdSync, 600);
  }
  async function rdSync() {
    if (rdOn || !body) return; rdOn = true; clearTimeout(rdT);
    if (!rdAll) Object.keys(rows).forEach(function (k) { var v = mem('ibread:' + k); if (v) { var q = rdQ[k] || (rdQ[k] = { room: k, sigs: [] }); if (!q.at) q.at = v; } });
    var Q = rdQ; rdQ = {}; var L = Object.keys(Q).slice(0, 50).map(function (k) { return Q[k]; }), r; try { r = await db.rpc('team_read_sync', { p: L }); } catch (e) { r = { error: e }; }
    rdOn = false;
    if (r.error || !r.data) { Object.keys(Q).forEach(function (k) { var q = rdQ[k]; if (!q) rdQ[k] = Q[k]; else { q.at = q.at || Q[k].at; q.sigs = Q[k].sigs.concat(q.sigs); } }); return; } // 못 보냈으면 다음 차례에 다시
    rdAll = true; Object.keys(r.data).forEach(function (k) { var d = r.data[k], v = mem('ibread:' + k); if (d.at && (!v || Date.parse(d.at) > Date.parse(v))) mem('ibread:' + k, d.at); var o = RD[k] || []; RD[k] = (d.sigs || []).concat(o.filter(function (g) { return (d.sigs || []).indexOf(g) < 0; })); });
    if (body) { count(); calm(); }
    if (Object.keys(rdQ).length) { clearTimeout(rdT); rdT = setTimeout(rdSync, 600); }
  }
  // 다 읽은 방의 알림은 휴대폰 알림창에서도 치운다
  async function calm() { try { var g = await navigator.serviceWorker.getRegistration('/team.html'); if (!g || !g.getNotifications) return; (await g.getNotifications()).forEach(function (n) { var k = n.data && n.data.room; if (k && rows[rm(k)] && rows[rm(k)].n.hidden) n.close(); }); } catch (e) {} }
  function waiting(t, f) { return Object.keys(cards).filter(function (k) { return !cards[k].sent && cards[k].team === t && (!f || cards[k].sub === f); }); }
  // 손님 문의를 알리는 시간: 평일(공휴일 포함) 09:00~18:00. 그 밖에는 운영대행이 맡아 숫자도 소리도 내지 않는다
  function csOn() { var d = new Date(Date.now() + 324e5), w = d.getUTCDay(), h = d.getUTCHours(); return w > 0 && w < 6 && h >= 9 && h < 18; }
  function first(t, f) { return waiting(t, f).sort(function (a, b) { return Date.parse(cards[a].at) - Date.parse(cards[b].at); })[0]; }
  function count() { if (!pill) return; var n = waiting(cur).length; pill.textContent = '답할 손님 ' + n + '명'; pill.hidden = !n; var N = badge(); document.title = (N ? '(' + N + ') ' : '') + '스테이벗 팀'; if (pip) pip.document.title = document.title; }
  // 작은 창으로 볼 때는 뒤의 원래 탭이 가려져 있어도 읽은 것이다
  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('ibread:') === 0 && body) count(); }); // 다른 창에서 읽으면 여기 숫자도 사라진다
  function seeing() { return !(pip ? pip.document : document).hidden; }
  // 목록의 빨간 숫자: 답할 손님 수 + 안 읽은 말
  function badge() {
    var all = 0; Object.keys(rows).forEach(function (k) {
      var A = Object.keys(items).map(function (i) { return items[i]; }).filter(function (x) { return x.team === k; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }), z = A.filter(function (x) { return x.txt; }).pop(), o = rows[k];
      if (z) { o.last.textContent = z.txt; o.time.textContent = dayOf(z.at) === dayOf(Date.now()) ? hm(z.at) : md(new Date(Date.parse(z.at) + 324e5).toISOString()); }
      var e = A[A.length - 1]; if (k === cur && e && seeing() && Date.parse(e.at) > readAt(k)) { mem('ibread:' + k, e.at); rdPut(k, e.at); }
      o.at = z ? Date.parse(z.at) : 0; var rd = readAt(k), c = csOn() ? waiting(k).length : 0; A.forEach(function (x) { if (x.full && x.said && Date.parse(x.at) <= rd && Date.parse(x.at) > Date.now() - 6048e5) { var g = sgOf(x.full); if (!rdSig(k, g)) rdPut(k, null, g); } }); c += A.filter(function (x) { return unread(x, k, rd); }).length;
      o.n.textContent = c; o.n.hidden = !c; o.b.setAttribute('aria-label', TEAM[k] + ' 채팅 열기' + (c ? ', 새 연락 ' + c + '개' : '')); o.b.hidden = !!sift && !c; all += c;
    });
    none0.hidden = !sift || !!all || !!findIn.value.trim();
    // 카톡처럼 최근 연락이 온 방이 위로
    Object.keys(rows).sort(function (a, b) { return rows[b].at - rows[a].at; }).forEach(function (k, i) { var n = rows[k].b; if (listBox.children[i] !== n) listBox.insertBefore(n, listBox.children[i] || null); });
    return all;
  }
  // 방을 연 뒤 카드나 그림이 늦게 떠서 길어져도 맨 아래를 지킨다. 직접 움직이면 바로 멈춘다
  var stickOff = null;
  function stick() {
    if (stickOff) stickOff(); down(); if (!window.ResizeObserver) return;
    var b = body, ro = new ResizeObserver(down), E = ['wheel', 'touchstart', 'pointerdown', 'keydown'], t = setTimeout(off, 5000);
    function off() { ro.disconnect(); clearTimeout(t); E.forEach(function (e) { b.removeEventListener(e, off); }); stickOff = null; }
    stickOff = off; ro.observe(line); E.forEach(function (e) { b.addEventListener(e, off, { passive: true }); });
  }
  function down() { body.scrollTop = body.scrollHeight; }
  function near() { return body.scrollHeight - body.scrollTop - body.clientHeight < 120; }
  function hm(t) { return new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); }
  function dayOf(t) { return new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }); }

  /* 시간 순서로 한 줄에 세운다. 글을 쓰는 중인 칸은 옮기지 않는다. */
  var items = {};
  function from(team, at) { var d = el('section', 'say ' + team), c = el('div', 'col'); d.append(face(team), c); c.append(el('p', 'who', NAME[team])); d.col = c; d.team = rm(team); d.sub = team; d.at = at; return d; }
  function bub(x, c) { return el('div', 'b ' + (c || ''), x); }
  function wt(b, t, x) { var d = el('div', 'r'); d.append(b, el('time', '', (x ? x + ' · ' : '') + hm(t))); return d; }
  function put(k, n) { if (items[k] && items[k] !== n) items[k].remove(); items[k] = n; }
  function drop(k) { if (items[k]) { items[k].remove(); delete items[k]; } }
  function lay() {
    Object.keys(lines).forEach(layRoom); count();
  }
  function layRoom(team) {
    var line = lines[team], A = Object.keys(items).map(function (k) { return items[k]; }).filter(function (n) { return n.team === team; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }), want = [], d = '';
    var act = app.ownerDocument.activeElement, hold = act && act.tagName === 'TEXTAREA' && line.contains(act);
    A.forEach(function (n) { var x = dayOf(n.at); if (x !== d) { d = x; want.push(line['d' + x] || (line['d' + x] = el('p', 'day', x))); } want.push(n); });
    if (!A.length) want.push(line.none || (line.none = el('p', 'day', isG(team) ? '손님 문의가 오면 여기로 연락할게요.' : isT(team) ? '담당자들이 의논을 시작하는 중이에요.' : '아직 연락이 없어요.')));
    if (hold) { want.forEach(function (n) { if (!n.isConnected) line.append(n); }); return; }
    Array.from(line.children).forEach(function (n) { if (want.indexOf(n) < 0) n.remove(); });
    want.forEach(function (n, i) { if (line.children[i] !== n) line.insertBefore(n, line.children[i] || null); });
  }

  /* ── 채팅에서 "…라고 보내줘" → 받는 분과 내용을 보여 주고 한 번 누르면 손님께 보낸다 ── */
  // 서버(team_send_ask)가 이 말로 답하면 카드를 만든다. 글을 바꾸면 서버도 같이 바꾼다
  var SAY = '손님께 보낼 말이에요.', snShown = {};
  function snOwn(t) {
    t = String(t || '').trim().replace(/^(?:(?:이\s?)?서연|(?:박\s?)?준호|(?:최\s?)?하린|(?:한\s?)?지우|에어\s?비\s?[앤엔]?\s?비?|부킹\s?(?:닷\s?컴)?|아고다|익스(?:피디아)?)\s?팀?\s?(?:매니[저져]|담당자?)님?\s*[,.!~]*\s*/, ''); var m = /^([\s\S]+?)["'”’]?\s*(이?라고|라구|이렇게|이대로|요렇게|그대로)\s*(?:손님(?:께|한테|에게)?\s*)?(?:(?:바로|좀|빨리|답장)\s*)*(?:보내|전송|답장|전달)[^\n]{0,30}$/.exec(t); if (!m) return '';
    var x = m[1].replace(/^초안이?\s*(?:아니라|말고)\s*/, '').replace(/^(?:\d{3}호\s*)?(?:손님|게스트|분)?\s*(?:께|한테|에게)\s*/, '').replace(/^["'“‘]/, '').trim(); return /라[고구]$/.test(m[2]) || x.length >= 12 ? x : '';
  }
  function snDraft(t) { var i = String(t || '').indexOf('\n'); if (i < 0 || !/보내|보낼|초안/.test(t.slice(0, i)) || /\n\s*\[/.test(t)) return ''; return t.slice(i + 1).trim(); }
  function snRoom(t) { var m = /(\d{3})\s*호/.exec(t || ''); return m ? m[1] : ''; }
  // 보낼 글이 담긴 답: 서버가 "보내줘"를 알아들은 말, 또는 담당자가 쓴 초안("이렇게 보낼까요?" 다음 줄부터 보낼 글)
  function snIs(x) { return !isG(rm(x.team)) || !x.reply ? '' : !x.reply.indexOf(SAY) ? 'say' : /^이렇게 보낼까요\?[^\n]*\n/.test(x.reply) ? 'draft' : ''; }
  function snBub(x) { var k = snIs(x); return !k ? x.reply : k === 'say' ? '손님께 보낼 말이에요. 확인하고 눌러 주세요.' : Date.now() - Date.parse(x.created_at) < 36e5 ? '이렇게 보낼까요?' : x.reply.replace(/^이렇게 보낼까요\?[^\n]*/, '이렇게 보낼까요?'); }
  function chanOf(x) { var t = x.body || ''; return x.team !== 'cs' ? x.team : /에어\s*비/.test(t) ? 'air' : /부킹/.test(t) ? 'book' : /아고다/.test(t) ? 'agd' : /익스피디아/.test(t) ? 'exp' : 'cs'; }
  // 손님 글을 다시 보여 준 답: 외국어로 쓴 부분은 한국어로 옮겨 보여 주고 원문은 눌러서 본다
  async function agShow(a, x) {
    if (!/ 손님 문의예요\./.test(x.reply)) return; var P = [], g = null;
    x.reply.split('\n').forEach(function (l) { var cut = /^(\d\d\/\d\d \d\d:\d\d|─+)$/.test(l) || ko(l); if (cut) { g = null; P.push({ t: l }); } else if (g) g.t += '\n' + l; else { P.push({ t: l }); if (l.trim()) { g = P[P.length - 1]; g.f = 1; } } });
    var F0 = P.filter(function (p) { return p.f && /\p{L}/u.test(p.t); }); if (!F0.length) return; var st = el('p', 'st', '한국어로 옮기는 중'); st.setAttribute('role', 'status'); a.col.append(st);
    try { await Promise.all(F0.map(async function (p, i) { var k = 'ibag:' + x.id + i, end = /\s*$/.exec(p.t)[0]; p.k = mem(k); if (!p.k) { p.k = (await tr(p.t.trim(), 'KO')).text; mem(k, p.k); } p.k += end; })); }
    catch (e) { st.className = 'st bad'; st.textContent = '한국어로 옮기지 못해 원문을 보여 드려요.'; return; }
    var was = near(), on = false, T = P.map(function (p) { return p.k || p.t; }).join('\n'), b = btn('원문 보기', 'link', function () { on = !on; a.bub.textContent = on ? x.reply : T; b.textContent = on ? '한국어로 보기' : '원문 보기'; });
    a.bub.textContent = T; st.replaceWith(b); if (was) down();
  }
  var snReg = {}; // 손님마다 가장 나중 칸 하나만 남긴다
  function snShow(a, x, q) {
    var kind = snIs(x); if (!kind || snShown[x.id]) return; snShown[x.id] = 1;
    var box = el('div', 'b asg sn'), st = el('p', 'st', '받는 분을 찾는 중'); st.setAttribute('role', 'status'); box.append(st); a.col.append(box);
    function say(t, bad) { st.className = 'st' + (bad ? ' bad' : ''); st.textContent = t; }
    function whole() { if (kind === 'draft') a.bub.textContent = x.reply.replace(/^이렇게 보낼까요\?[^\n]*/, '이렇게 보낼까요?'); }
    var at = Date.parse(x.created_at), text = kind === 'draft' ? snDraft(x.reply) : snOwn(x.body), since = x.created_at, conv = x.conversation_id || '', room = conv ? '' : snRoom(x.body.replace(text, '')) || snRoom(text), chan = chanOf(x); if (chan === 'cs') chan = '';
    // 말에 없는 것은 같은 방에서 한 시간 안에 나눈 바로 앞 대화에서 찾는다
    q.filter(function (y) { return rm(chanOf(y)) === rm(chanOf(x)) && Date.parse(y.created_at) < at && at - Date.parse(y.created_at) < 36e5; }).sort(function (y, z) { return Date.parse(z.created_at) - Date.parse(y.created_at); }).forEach(function (y) {
      var k = snIs(y); if (!text) { text = (k === 'say' ? '' : snDraft(y.reply)) || snOwn(y.body); if (text) since = y.created_at; }
      if (!room && !conv) { if (y.conversation_id) conv = y.conversation_id; else room = snRoom(y.body) || (k === 'say' ? '' : snRoom(y.reply)); } });
    // 나간 것이 확인되면 그 채널 담당자가 채팅으로 보고한다
    function told(sub, t) { var y = from(sub, new Date(Date.parse(t) + 1).toISOString()); y.txt = '말씀하신 대로 전송 완료하였습니다.'; y.col.append(wt(bub(y.txt), y.at)); put('y' + x.id, y); }
    // 같은 글이 두 번 나가지 않게: 이 글이 나온 뒤에 그 손님께 이미 보낸 답장이 있는지
    async function already(id) { var z = await db.from('hostex_outbox').select('id').eq('conversation_id', id).eq('status', 'sent').gte('done_at', since).limit(1); if (z.error) throw 0; return !!(z.data || []).length; }
    var DUP = '이 손님께는 이미 답장이 나갔어요. 더 보내려면 새로 보낼 말을 적어 주세요.';
    (async function () {
      var u = await db.from('hostex_outbox').select('status,conversation_id,done_at').eq('id', x.id).maybeSingle();
      if (u.data && u.data.status === 'sent') { var cv = await db.from('hostex_conversations').select('channel_type').eq('id', u.data.conversation_id).maybeSingle(); box.remove(); whole(); told(roomOf((cv.data || {}).channel_type), u.data.done_at || x.created_at); lay(); return; }
      if (u.error) throw 0; if (u.data) return say(u.data.status === 'queued' || u.data.status === 'sending' ? '아고다로 보내는 중이에요.' : '나갔는지 확인하지 못했어요. 어드민 상담 탭에서 확인해 주세요.', u.data.status === 'failed' || u.data.status === 'unknown');
      if (Date.now() - at > 36e5) { whole(); if (kind === 'draft') { box.remove(); return; } } if (Date.now() - at > 36e5) return say('한 시간이 지난 요청이에요. 보내려면 다시 말씀해 주세요.');
      var r = await db.from('hostex_conversations').select('id,channel_type,room_number,checkin_date,checkout_date,last_message,last_sender,last_guest_at,done_at').order('last_message_at', { ascending: false }).limit(60), cs = await db.rpc('owner_conv_state'); if (r.error || cs.error) throw 0;
      // 취소된 예약은 받는 분에서 뺀다. 취소했어도 최근 3일 안에 글을 보낸 손님은 남긴다. 아고다는 손님이 먼저 쓴 적이 없으면 보낼 주소가 없다
      var CS = {}; (cs.data || []).forEach(function (z) { CS[z.id] = z.state; });
      var y = kst(-1), A = (r.data || []).filter(function (c) { return SEND.indexOf(c.channel_type) >= 0 && CS[c.id] !== 'cancelled' && CS[c.id] !== 'noaddr' && (c.id === conv || !conv) && (!room || c.room_number === room) && (!chan || roomOf(c.channel_type) === chan) && (c.checkout_date >= y || Date.now() - Date.parse(c.last_guest_at) < 2592e5); }).slice(0, 5), was = near();
      if (!A.length && chan === 'agd') return say('아고다는 손님이 먼저 메시지를 보낸 예약만 여기서 보낼 수 있어요. ' + (room ? room + '호에는 그런 손님이 없어요. ' : '') + '아고다 앱에서 직접 보내 주세요.', true);
      if (!A.length) return say((room ? room + '호에서 ' : '') + '받을 손님을 찾지 못했어요. "201호 손님께 …라고 보내줘"처럼 호실을 넣어 다시 말씀해 주세요.', true);
      var hot = A.filter(function (c) { return Date.now() - Date.parse(c.last_guest_at) < 108e5; }); if (room && hot.length === 1) A = hot; // 호실을 말했고 방금 연락한 손님이 한 분이면 그분만
      var to = A.length === 1 ? A[0] : hot.length === 1 ? hot[0] : null, who = el('div', 'to'), last = el('div'), ta = el('textarea'), pv = el('div', 'pv'), bs = el('div', 'a'), B = [], out = null, busy = false, rid = x.id;
      if (to && await already(to.id)) { whole(); return say(DUP); }
      function shut(t) { if (busy) return; whole(); box.textContent = ''; box.append(st); say(t); }
      if (to) { var old = snReg[to.id]; if (old && old.at > at) { whole(); return say('아래에 새로 나온 글로 보내 주세요.'); } snReg[to.id] = { at: at, shut: shut }; if (old) old.shut('아래에 새로 나온 글로 보내 주세요.'); }
      who.setAttribute('role', 'group'); who.setAttribute('aria-label', '받는 분'); ta.maxLength = 2000; ta.setAttribute('aria-label', '손님께 보낼 말'); ta.placeholder = '손님께 보낼 말을 적어 주세요'; ta.value = brand(text); pv.hidden = true;
      A.forEach(function (c) { var b = btn((c.room_number ? c.room_number + '호' : '객실 미정') + ' ' + CH[c.channel_type] + ' 손님' + (c.checkin_date ? ' ' + md(c.checkin_date) + ' ~ ' + md(c.checkout_date) : '') + (CS[c.id] ? ' (취소됨)' : ''), '', function () { if (!busy) set(c); }); B.push(b); who.append(b); });
      var go = btn('보내기', 'pri', press); bs.append(go); box.prepend(who, last, ta, pv, bs);
      function set(c) { to = c; B.forEach(function (b, i) { b.setAttribute('aria-pressed', A[i] === c ? 'true' : 'false'); }); last.textContent = ''; if (c && c.last_sender === 'guest' && c.last_message) last.append(el('p', 's', '손님이 마지막에 한 말'), el('div', 'msg', c.last_message)); reset(); say(c ? '누르면 손님께 바로 가요. 보낸 뒤에는 취소할 수 없어요.' : '받는 분을 골라 주세요.'); }
      function reset() { out = null; pv.hidden = true; go.textContent = '보내기'; }
      function lock(on) { busy = on; ta.disabled = go.disabled = on; B.forEach(function (b) { b.disabled = on; }); }
      function no(t) { lock(false); reset(); say(t, true); }
      ta.addEventListener('input', function () { ta.dataset.mine = '1'; fit(ta); reset(); });
      async function press() {
        if (busy) return; ta.value = brand(ta.value); var t = ta.value.trim(); if (!to) return say('받는 분을 골라 주세요.', true); if (!t) { say('보낼 말을 적어 주세요.', true); ta.focus(); return; } if (hasLink(t)) return say(ERRS.blocked, true);
        lock(true); go.textContent = '보내는 중';
        var k = await db.from('hostex_conversations').select('last_guest_at,last_message,last_sender').eq('id', to.id).maybeSingle(); if (k.error || !k.data) return no('연결을 확인하지 못해 보내지 않았어요. 다시 눌러 주세요.');
        try { if (await already(to.id)) return fin(DUP); } catch (e) { return no('연결을 확인하지 못해 보내지 않았어요. 다시 눌러 주세요.'); }
        if (k.data.last_guest_at !== to.last_guest_at) { Object.assign(to, k.data); lock(false); set(to); say('손님이 방금 메시지를 더 보냈어요. 확인하고 다시 눌러 주세요.', true); return; }
        if (!out) {
          out = t; var g = await db.from('hostex_messages').select('body').eq('conversation_id', to.id).eq('sender', 'guest').order('created_at', { ascending: false }).limit(5), gb = ((g.data || []).filter(function (m) { return m.body && /[^\s\d\p{P}\p{S}]/u.test(m.body); })[0] || {}).body || '', lg = ko(gb) || !gb && !g.error ? 'KO' : mem('iblang:' + to.id) || 'EN';
          if (g.error) return no('연결을 확인하지 못해 보내지 않았어요. 다시 눌러 주세요.');
          if (lg.slice(0, 2) !== 'KO' && ko(t)) {
            try { out = brand((await tr(t, lg)).text); } catch (e) { return no('번역하지 못했어요. 잠시 뒤에 다시 해 주세요.'); } if (hasLink(out)) return no(ERRS.blocked);
            pv.textContent = (LN[lg.slice(0, 2)] || lg) + '로 이렇게 가요\n\n' + out; pv.hidden = false; lock(false); go.textContent = '이대로 보내기'; say('번역을 확인하고 한 번 더 눌러 주세요.'); if (near()) down(); return;
          }
        }
        var z = null; try { var v = await db.functions.invoke('hostex-send', { body: { id: rid, conversation_id: to.id, message: out } }); z = v.data; if (v.error) z = v.error.context && v.error.context.json ? await v.error.context.json().catch(function () { return null; }) : null; } catch (e) {}
        if (z && z.dup && z.status === 'sent') return fin('다른 창에서 이미 보냈어요.');
        if (z && z.status === 'sent') return ok(); if (z && (z.status === 'queued' || z.status === 'sending')) { say('아고다로 보내는 중이에요. 1분쯤 걸려요.'); return watch(); }
        if (!z || z.status === 'unknown') return fin('나갔는지 확인하지 못했어요. 다시 보내기 전에 어드민 상담 탭에서 확인해 주세요.', true);
        rid = uid(); no(ERRS[z.error] || ERRS[z.status] || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.');
      }
      function fin(t, bad) { bs.hidden = who.hidden = last.hidden = pv.hidden = true; ta.hidden = true; say(t, bad); }
      function ok() { var n = (to.room_number ? to.room_number + '호' : CH[to.channel_type]) + ' 손님께'; box.remove(); whole(); var m = el('section', 'say me'), k = el('div', 'col'); m.at = new Date().toISOString(); m.sub = roomOf(to.channel_type); m.team = m.sub; m.txt = out; k.append(wt(bub(out), m.at, n)); m.append(k); put('s' + rid, m); told(m.sub, m.at); lay(); down(); load(); }
      async function watch() { for (var i = 0; i < 60; i++) { await new Promise(function (z) { setTimeout(z, 5000); }); var r = await db.from('hostex_outbox').select('status').eq('id', rid).maybeSingle(); if (r.error || !r.data || r.data.status === 'queued' || r.data.status === 'sending') continue; if (r.data.status === 'sent') return ok(); if (r.data.status === 'failed') { rid = uid(); return no('아고다로 보내지 못했어요. 다시 해 주세요.'); } break; } fin('나갔는지 아직 확인되지 않았어요. 다시 보내지 말고 어드민 상담 탭에서 확인해 주세요.', true); }
      set(to); setTimeout(function () { fit(ta); if (was) down(); }, 0); if (was) down();
    })().catch(function () { say('손님 대화를 읽지 못했어요. 새로고침해 주세요.', true); });
  }

  /* ── 내가 한 말 · 팀 답 · 팀이 먼저 한 말 ── */
  // 글자를 치기 시작하면 답할 준비를 미리 시킨다 (이미 준비돼 있으면 서버가 그냥 넘긴다)
  var warmAt = 0;
  function warm() { if (isT(cur) || inp.value.trim().length < 2 || Date.now() - warmAt < 20000) return; warmAt = Date.now(); db.rpc('team_warm').then(function () {}, function () {}); }
  // 말한 뒤 20초는 1초마다, 그 뒤 5분까지는 3초마다 답이 왔는지 본다. 25초가 지나도 답이 없으면 한 번 더 부른다
  var rush = 0, rushAt = 0, again = {};
  function mark(t) { Object.keys(items).forEach(function (k) { if (items[k].one && !items[k].one.hidden) items[k].one.textContent = t; }); }
  function hurry() { rushAt = Date.now(); mark('답 기다리는 중'); clearTimeout(rush); rush = setTimeout(beat, 1000); }
  async function beat() {
    var gone = Date.now() - rushAt; if (!body || gone > 3e5 || !unAns && !tfWait()) { rush = 0; mark('1'); return; }
    var me = rush; try { await talk(); } catch (e) {} if (me !== rush) return;
    if (gone > (lastF ? 60000 : 25000) && lastQ && !again[lastQ]) { again[lastQ] = 1; db.rpc('team_rewake', { p_id: lastQ }).then(function () {}, function () {}); }
    rush = setTimeout(beat, gone < 20000 ? 1000 : 3000);
  }
  var lastQ = '', lastF = 0;
  var unAns = 0;
  function addQ(x, q) { if (!NAME[x.team]) return; var sub = chanOf(x);
    if (!items['q' + x.id]) { var m = el('section', 'say me'), c = el('div', 'col'); m.at = x.created_at; m.team = rm(sub); m.sub = sub; m.txt = x.body; var y = wt(bub(x.body), x.created_at); m.one = el('b', 'one', '1'); m.one.title = '팀이 아직 안 읽었어요'; y.lastChild.prepend(m.one, '\n'); c.append(y); m.append(c); if (x.files) pics(c, x, y); put('q' + x.id, m); }
    items['q' + x.id].one.hidden = !!x.reply;
    if (x.reply && !items['a' + x.id]) { var a = from(sub, x.replied_at || x.created_at); a.txt = snBub(x); a.said = 1; a.bub = bub(pcLive(x) ? x.reply.split('\n\n').filter(function (_, i) { return i !== 1; }).join('\n') : snBub(x)); a.col.append(wt(a.bub, a.at)); wkShow(a, x); shShow(a, x); pcShow(a, x); snShow(a, x, q); agShow(a, x); put('a' + x.id, a); } }
  function addP(x, fresh) { if (items['p' + x.id]) return; var a = from(x.team, x.created_at); if (fresh) a.classList.add('new'); a.txt = x.body; a.said = 1; a.col.append(wt(bub(x.body), x.created_at)); put('p' + x.id, a); }
  async function talk() { if (!body) return; await Promise.all([talk1(), tfs()]); }
  /* ── TF 단체방: 담당자들이 안건을 두고 의논한 기록. 서버가 하루 한 번(오전 10시) 이어 가고, 사장님이 말하면 바로 답한다 ── */
  var tfSig = '', noTf = false, TK = { sum: '결론', todo: '할 일', ask: '사장님 확인', result: '결과' };
  function tfSub(k) { var t = TF[k], n = (t.members || []).length; return 'TF' + (n ? ' · ' + n + '명' : '') + ' · ' + (t.status === 'done' ? '끝남' : md(t.due) + '까지'); }
  function tfWait() { return Object.keys(TF).some(function (k) { var L = TF[k].msgs || [], z = L[L.length - 1]; return TF[k].status === 'open' && z && z.who === 'owner'; }); }
  async function tfs() {
    if (noTf) return; var R = await Promise.all([db.from('team_tf').select('id,title,agenda,members,due,status,created_at').order('created_at', { ascending: false }).limit(8), db.from('team_tf_msgs').select('id,tf_id,who,kind,body,created_at').order('id', { ascending: false }).limit(200)]);
    if (R[0].error || R[1].error) { if (!tfSig) noTf = true; return; } var T = R[0].data || [], M = (R[1].data || []).slice().reverse(), g = JSON.stringify([T, M]); if (g === tfSig) return; var first1 = !tfSig, was = near(), fresh = false; tfSig = g;
    T.forEach(function (t) { var k = 'tf' + t.id; t.msgs = M.filter(function (m) { return m.tf_id === t.id; }); TF[k] = t; TEAM[k] = t.title; if (!rows[k]) { addRow(k); if (sift) rows[k].b.hidden = true; } });
    M.forEach(function (m) {
      var k = 'tf' + m.tf_id, i = 'f' + m.id, n, c; if (!TF[k] || items[i]) return;
      if (m.who === 'owner') { n = el('section', 'say me'); c = el('div', 'col'); c.append(wt(bub(m.body), m.created_at)); n.append(c); }
      else if (m.who === 'sys') n = el('p', 'day', m.body);
      else { n = from(m.who, m.created_at); c = bub(m.body); if (TK[m.kind]) { c.classList.add('tfb', 'k-' + m.kind); c.prepend(el('b', '', TK[m.kind])); } n.col.append(wt(c, m.created_at)); n.said = 1; fresh = !first1; }
      n.at = m.created_at; n.team = k; n.txt = (m.who === 'owner' || m.who === 'sys' ? '' : nick(NAME[m.who]) + ': ') + m.body; put(i, n);
    });
    if (isT(cur)) { talkTo(); paint(); } lay(); if (was) down(); if (fresh) ding();
  }
  function tfSide() {
    var t = TF[cur], L = t.msgs || [], box = function (h, A, none) { var c = el('div', 'fc'); c.append(el('h3', '', h)); if (A.length) A.forEach(function (x) { c.append(el('p', 'tfl', x)); }); else c.append(el('p', 's', none)); side.append(c); }, last = function (k) { return L.filter(function (m) { return m.kind === k; }); };
    side.append(el('h2', '', 'TF 기록')); box('안건', [t.agenda], ''); box('기간', [md(new Date(Date.parse(t.created_at) + 324e5).toISOString()) + ' ~ ' + md(t.due)], '');
    box('정한 것', last(t.status === 'done' && last('result').length ? 'result' : 'sum').map(function (m) { return m.body; }), '아직 없어요');
    box('할 일', last('todo').map(function (m) { return nick(NAME[m.who]) + ': ' + m.body; }), '아직 없어요'); box('사장님 확인', last('ask').map(function (m) { return m.body; }), '없어요');
  }
  async function talk1() {
    var R = await Promise.all([db.from('team_requests').select('id,team,body,reply,created_at,replied_at,conversation_id,files').order('created_at', { ascending: false }).limit(30), noPosts ? { data: [] } : db.from('team_posts').select('id,team,body,created_at').order('created_at', { ascending: false }).limit(30)]);
    var q = R[0].error ? null : R[0].data || [], p = R[1].error ? [] : R[1].data || []; if (!q) return; if (R[1].error) noPosts = true;
    var wait = q.filter(function (x) { return !x.reply; }); unAns = wait.length; lastQ = wait.length ? wait[0].id : ''; lastF = wait.length ? wait[0].files : 0; var s = JSON.stringify([q, p]); if (s === sig) return; var was = near() || !sig, fresh = sig && (p.length && !items['p' + p[0].id] || q.some(function (x) { return x.reply && !items['a' + x.id]; })); var first1 = !sig; sig = s;
    q.forEach(function (x) { addQ(x, q); }); p.forEach(function (x) { addP(x, !first1); });
    lay(); if (was) down(); if (fresh) ding();
    // 후기를 가져오겠다고 답했으면(서버가 정한 말) 후기 카드를 만든다. 예전 대화는 다시 하지 않는다
    q.forEach(function (x) { if (x.reply && x.reply.indexOf('후기를 가져올게요') === 0 && !rvAsk[x.id]) { rvAsk[x.id] = 1; if (Date.now() - Date.parse(x.created_at) < 6e4) reviews(/답글|답변/.test(x.body) ? 'reply' : /게스트\s*후기|쓸|써|쓰|남/.test(x.body) ? 'review' : '', /부킹/.test(x.body) ? 'book' : /에어/.test(x.body) ? 'air' : x.team === 'book' || x.team === 'air' ? x.team : ''); } });
  }

  /* ── 주간 청소 카드: 서버가 「이번 주 청소 카드예요. (12/28 ~ 1/3)」라고 답하면 그 아래에 실장님별 그림을 붙인다 ── */
  var WKQ = '*, rooms(room_number), next_booking:bookings!cleaning_tasks_next_booking_id_fkey(checkin_date, num_guests, guest_headcount, nights), assigned_staff:staff!cleaning_tasks_assigned_to_fkey(name)';
  async function wkDraw(name, mon) {
    var end = new Date(Date.parse(mon) + 6 * 864e5).toISOString().slice(0, 10);
    var R = await Promise.all([db.from('cleaning_tasks').select(WKQ).gte('scheduled_date', mon).lte('scheduled_date', end).neq('status', 'not_needed'), db.from('staff').select('name,lang,notes')]);
    if (R[0].error || R[1].error) throw 0;
    var T = (R[0].data || []).filter(function (t) { return t.status !== 'cancelled' && t.assigned_staff && t.assigned_staff.name === name; });
    return T.length ? window.weekCard(name, mon, T, R[1].data || []) : null;
  }
  function wkShow(a, x) {
    var m = /^\S+ 주 청소 카드예요\. \((\d+)\/(\d+) ~[^)]*\)\n\n([^]+)/.exec(x.reply); if (!m || !window.weekCard) return;
    var at = Date.parse(x.created_at), y = new Date(at + 324e5).getUTCFullYear(), d = Date.UTC(y, m[1] - 1, +m[2]);
    if (d - at > 18e9) d = Date.UTC(y - 1, m[1] - 1, +m[2]); else if (at - d > 18e9) d = Date.UTC(y + 1, m[1] - 1, +m[2]);
    var mon = new Date(d).toISOString().slice(0, 10);
    m[3].split('\n\n')[0].split('\n').forEach(function (name) { a.col.append(wkOne(name, mon)); });
  }
  function wkOne(name, mon) { return pic(name + ' 주간 청소 카드', '주간청소_' + name + '_' + mon.replace(/-/g, ''), function () { return wkDraw(name, mon); }, '지금은 이 주에 잡힌 청소가 없어요.'); }

  /* ── 매출표·가격표·예약표: 서버가 정한 첫 줄을 보고 표 그림을 붙인다. 그 밖의 답은 이미지로 달라고 했을 때만 글 그대로 그림에 담는다 ── */
  var SHCH = { '에어비앤비': 'airbnb', '부킹닷컴': 'booking', '아고다': 'agoda', '익스피디아': 'expedia' };
  function shShow(a, x) {
    if (!window.sheetCard) return; var iso = function (y, m, d) { return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }, m, k, f, t, ch, nm;
    if (m = /^(\d{4})년 (\d+)월 (?:(\S+) )?매출표예요\./.exec(x.reply)) { k = 'sales'; f = iso(m[1], m[2], 1); t = new Date(Date.UTC(m[1], m[2], 0)).toISOString().slice(0, 10); ch = m[3]; nm = '매출표'; }
    else if (m = /^(?:(\S+) )?(가격|예약)표예요\. \((\d{4})\/(\d+)\/(\d+) ~ (\d{4})\/(\d+)\/(\d+)\)/.exec(x.reply)) { k = m[2] === '가격' ? 'price' : 'book'; f = iso(m[3], m[4], m[5]); t = iso(m[6], m[7], m[8]); ch = m[1]; nm = m[2] + '표'; }
    if (k) return a.col.append(pic((ch ? ch + ' ' : '') + nm, nm + '_' + (ch ? ch + '_' : '') + f.replace(/-/g, ''), async function () { var q = await db.rpc('owner_sheet', { p_kind: k, p_from: f, p_to: t, p_ch: SHCH[ch] || null }); if (q.error) throw 0; return q.data ? window.sheetCard(q.data) : null; }, k === 'price' ? '이 날짜의 가격은 이제 볼 수 없어요. 가격표를 다시 달라고 해 주세요.' : '지금은 이 기간에 예약이 없어요.'));
    if (/ 주 청소 카드예요\. \(/.test(x.reply) || x.reply.indexOf('후기를 가져올게요') === 0 || !/(이미지|그림|카드|캡[쳐처]).{0,8}(줘|달라|주세|주라|만들|보내|뽑|보여)|(이미지|그림)로?$/.test(x.body.replace(/[\s.!?~]/g, ''))) return;
    var at = x.replied_at || x.created_at, dt = new Date(Date.parse(at) + 324e5).toISOString().slice(0, 10); a.col.append(pic('답변 이미지', '답변_' + dt.replace(/-/g, ''), function () { return window.textCard(NAME[x.team].replace(/^.*\((.+)\)$/, '$1'), md(dt), x.reply); }, ''));
  }
  // 그림 하나와 복사·저장 버튼. make 가 null 을 주면 none 을 보여 준다
  function pic(alt, file, make, none) {
    var box = el('div', 'wkc'), im = el('img'), bs = el('div', 'a'), st = el('p', 'st', '그림 그리는 중'), touch = matchMedia('(hover:none)').matches;
    file += '.png'; im.alt = alt; im.hidden = true; bs.hidden = true; st.setAttribute('role', 'status'); box.append(im, bs, st);
    // 누를 때마다 새로 그린다. 그사이 배정이나 숫자가 바뀌었어도 옛 그림이 나가지 않게
    async function draw() { var c = await make(), was = near(); if (!c) { im.hidden = bs.hidden = true; st.className = 'st'; st.textContent = none; throw 1; } im.style.width = c.width / 3 + 'px'; im.src = c.toDataURL('image/png'); im.hidden = bs.hidden = false; st.textContent = ''; if (was) requestAnimationFrame(down); return c; }
    async function blob() { var c = await draw(); return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(0); }, 'image/png'); }); }
    function say(t, bad) { st.className = 'st' + (bad ? ' bad' : ''); st.textContent = t; if (st.isConnected && app.contains(st)) st.scrollIntoView({ block: 'nearest' }); }
    function run(f, bad) { return async function () { try { await f(); } catch (e) { if (e !== 1 && !(e && e.name === 'AbortError')) say(bad, true); } }; }
    var win = function () { return app.ownerDocument.defaultView || window; };
    if (!touch && window.ClipboardItem) bs.append(btn('이미지 복사', 'pri', run(async function () { var w = win(); await w.navigator.clipboard.write([new w.ClipboardItem({ 'image/png': blob() })]); say('복사했어요. 카톡 창에 붙여 넣으세요.'); }, '복사하지 못했어요. 저장을 눌러 주세요.')));
    bs.append(btn(touch ? '카톡으로 보내기' : '저장', touch ? 'pri' : '', run(async function () {
      var b = await blob(), f = new File([b], file, { type: 'image/png' });
      if (touch && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] });
      var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = file; document.body.append(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 6e4); say('저장했어요.');
    }, '저장하지 못했어요. 그림을 길게 눌러 저장해 주세요.')));
    draw().catch(function (e) { if (e !== 1) say('그림을 그리지 못했어요. 새로고침해 주세요.', true); });
    return box;
  }

  /* ── 가격 바꾸기(김미영 팀장 방만): 서버나 팀장이 「가격을 이렇게 바꿀까요?」라고 답하면 바꾸기 칸을 붙인다.
     두 번 눌러야 나간다. 한도와 권한은 서버(cms-apply)가 다시 확인한다 ── */
  var PCERR = { locked: '가격을 바꿀 권한이 확인되지 않았어요. 나갔다가 다시 로그인해 주세요.', refused: '채널이 받지 않았어요. 가격은 그대로예요.', changed: '그사이 가격이 바뀌었어요. 다시 말씀해 주세요.', floor: '7만 원보다 낮게는 바꿀 수 없어요.', step: '한 번에 30%까지만 바꿀 수 있어요.', same: '지금과 같은 가격이에요.', no_price: '가격을 읽지 못했어요. 잠시 뒤에 다시 해 주세요.', not_open: '판매가 닫힌 날이에요.' };
  function pcIs(x) { return x.team === 'cms' && /^가격을 이렇게 바꿀까요\?\n\n\d/.test(x.reply); }
  function pcLive(x) { return pcIs(x) && Date.now() - Date.parse(x.replied_at || x.created_at) < 36e5; } // 칸에 같은 내용이 나오므로 말풍선에서는 목록을 뺀다
  function pcShow(a, x) {
    if (!pcIs(x)) return;
    var at = Date.parse(x.replied_at || x.created_at), L = [], y = +kst().slice(0, 4), t = kst();
    x.reply.split('\n').slice(2).some(function (s) { var m = /^(\d{1,2})\/(\d{1,2})(?:\([^)]*\))? (\d{3})호(?: (?:([\d,]+)원|([+-]\d{1,2})%))?$/.exec(s.trim()); if (!m) return true; var d = y + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0'); if (d < shift(t.slice(0, 7), -6)) d = y + 1 + d.slice(4); L.push({ d: d, room: m[3], to: m[4] ? +m[4].replace(/,/g, '') : 0, pct: +m[5] || 0 }); return L.length === 12; });
    if (!L.length) return; var box = el('div', 'b asg pc'), st = el('p', 'st', '지금 가격을 읽는 중'); st.setAttribute('role', 'status'); box.append(st); a.col.append(box);
    if (!pcLive(x)) { st.textContent = '1시간이 지난 제안이에요. 바꾸려면 다시 말씀해 주세요.'; return; }
    function say(s, bad) { st.className = 'st' + (bad ? ' bad' : ''); st.textContent = s; }
    db.rpc('owner_prices', { p_since: new Date(at).toISOString() }).then(function (q) {
      if (q.error || !q.data) throw 0; var was = near(), R = [], sure = false, busy = false;
      L.forEach(function (c) {
        var o = q.data.filter(function (z) { return z.d === c.d && z.room === c.room; })[0], r = el('div', 'pr'), n = el('span', 'pn'), h = wd(c.d) + ' ' + c.room + '호'; n.append(el('b', '', h)); r.append(n); box.insertBefore(r, st);
        if (!o || !o.open || !o.now) return n.append(el('span', '', o && !o.open ? '이미 팔렸어요' : '가격을 읽지 못했어요'));
        if (o.changed) return n.append(el('span', '', '이미 바꿨어요. 지금 ' + won(o.now)));
        var i = el('input'), w = el('p', 'st'), e = { d: c.d, room: c.room, now: o.now, floor: o.floor, i: i, w: w, h: h }; i.inputMode = 'numeric'; i.autocomplete = 'off'; i.setAttribute('aria-label', h + ' 바꿀 금액');
        i.value = (c.to || (c.pct ? Math.round(o.now * (100 + c.pct) / 1e4) * 100 : o.now)).toLocaleString('ko-KR'); n.append(el('span', '', '지금 ' + won(o.now))); r.append(i, el('span', 'u', '원'), w); i.addEventListener('input', calc); i.addEventListener('blur', function () { if (val(e)) i.value = val(e).toLocaleString('ko-KR'); }); R.push(e);
      });
      if (!R.length) { say('바꿀 빈방이 없어요.'); if (was) down(); return; }
      var go = btn('바꾸기', 'pri', press), no = btn('아니요', '', calc), bs = el('div', 'a'); no.hidden = true; bs.append(go, no); box.append(bs); box.append(st);
      function val(e) { return +e.i.value.replace(/[^\d]/g, ''); }
      function bad(e) { var v = val(e); return v < 7e4 ? PCERR.floor : Math.abs(v / e.now - 1) > 0.3 ? PCERR.step : ''; }
      function pick() { return R.filter(function (e) { return !e.done && val(e) !== e.now; }); }
      function calc() {
        sure = false; no.hidden = true; go.textContent = '바꾸기'; var B = 0; R.forEach(function (e) { if (e.done) return; var b = bad(e), v = val(e); if (b && v !== e.now) B++; e.w.className = 'st' + (b && v !== e.now ? ' bad' : ''); e.w.textContent = v === e.now ? '' : b || (v < e.floor ? '최저가 ' + won(e.floor) + '보다 낮아요. 바꿀 수는 있어요.' : ''); });
        var n = pick().length; go.disabled = !n || !!B; say(n ? '손님이 내는 1박 금액이에요. 네 채널에 같은 비율로 바뀌어요.' : '바꿀 금액을 적어 주세요.');
      }
      async function press() {
        if (busy) return; var P = pick(); if (!P.length) return;
        if (!sure) { sure = true; no.hidden = false; go.textContent = '네, 바꿔 주세요'; say(P.length === 1 ? P[0].h + ' 가격을 ' + won(P[0].now) + '에서 ' + won(val(P[0])) + '으로 바꿔요. 바로 판매 가격에 들어가요.' : P.length + '칸을 바꿔요. 바로 판매 가격에 들어가요.'); if (near()) down(); return; }
        busy = true; bs.hidden = true; R.forEach(function (e) { e.i.disabled = true; }); var ok = 0, stop = false;
        for (var k = 0; k < P.length && !stop; k++) {
          var e = P[k], z = null; say((P.length > 1 ? k + 1 + '/' + P.length + ' ' : '') + '채널에 넣고 확인하는 중이에요. 한 칸에 20초쯤 걸려요.'); e.w.className = 'st'; e.w.textContent = '바꾸는 중';
          try { var u = await db.functions.invoke('cms-apply', { body: { from: 'team', date: e.d, room: e.room, guest: val(e), guest_now: e.now } }); z = u.data; if (u.error) z = u.error.context && u.error.context.json ? await u.error.context.json() : null; } catch (err) { z = null; }
          if (z && z.sent && !z.sent.length) z = { error: 'refused' }; e.done = true; var good = z && z.ok; if (good) ok++;
          e.w.className = 'st' + (good ? '' : ' bad'); e.w.textContent = good ? '바꿨어요. 네 채널에서 확인했어요.' + (z.logged === false ? ' 기록은 남지 않았어요.' : '') : !z ? '결과를 받지 못했어요. 가격표를 다시 확인해 주세요.' : z.error ? PCERR[z.error] || '바꾸지 못했어요. 잠시 뒤에 다시 해 주세요.' : z.failed && z.failed.length ? '일부 채널에는 들어가지 않았어요. 가격을 다시 확인해 주세요.' : '보냈는데 아직 새 가격이 안 보여요. 몇 분 뒤에 확인해 주세요.';
          if (!z || z.error === 'locked' || z.error === 'refused') stop = true;
        }
        busy = false; say(ok === P.length ? (ok > 1 ? ok + '칸 모두 바꿨어요.' : '') : ok + '칸 바꿨고 ' + (P.length - ok) + '칸은 확인이 필요해요.', ok !== P.length); if (near()) down();
      }
      calc(); if (was) down();
    }).catch(function () { say('지금 가격을 읽지 못했어요. 새로고침해 주세요.', true); });
  }

  /* ── 에어비앤비 후기와 답글, 부킹닷컴 답글: 사장님이 말하면 하나씩 보여 주고, 올리기를 두 번 눌러야 올라간다 ── */
  var rvAsk = {}, rvList = [], rvRun = 0, RVCH = { air: '에어비앤비', book: '부킹닷컴' };
  var RVERR = { link: '링크와 연락처는 올릴 수 없어요. 빼고 다시 올려 주세요.', mark: '별표(*) 같은 기호는 그대로 보여요. 빼고 다시 올려 주세요.', too_long: '1,000자 이하로 줄여 주세요.', empty: '올릴 글을 적어 주세요.', locked: '올릴 권한이 없는 계정이에요.', read_failed: '후기를 확인하지 못해서 올리지 않았어요. 잠시 뒤에 다시 해 주세요.' };
  async function rv(b) { try { var q = await db.functions.invoke('hostex-review', { body: b }); if (!q.error) return q.data; return q.error.context && q.error.context.json ? await q.error.context.json().catch(function () { return null; }) : null; } catch (e) { return null; } }
  function rvSay(t, who) { var at = new Date().toISOString(), a = from(who || 'air', at); a.txt = t; a.col.append(wt(bub(t), at)); put('w' + at + Math.random(), a); lay(); down(); }
  async function reviews(want, ch) {
    var who = ch || 'air', me = ++rvRun, d = await rv({ action: 'list' }); if (me !== rvRun) return;
    if (!d || !d.list) return rvSay('후기를 가져오지 못했어요. 잠시 뒤에 다시 말씀해 주세요.', who);
    Object.keys(items).forEach(function (k) { if (/^wc/.test(k) && !items[k].kept) drop(k); });
    // 부킹닷컴은 게스트에게 후기를 쓰는 기능이 없어서, 후기를 써 달라고 해도 답글을 보여 준다
    var A = d.list.filter(function (x) { return !ch || (x.ch || 'air') === ch; }), note = ch === 'book' && want === 'review' ? '부킹닷컴은 게스트에게 후기를 쓰는 기능이 없어요. 답글만 달 수 있어요.\n' : ''; if (ch === 'book') want = 'reply';
    var n = function (k) { return A.filter(function (x) { return x.kind === k; }).length; }, L = A.filter(function (x) { return !want || x.kind === want; }), w = n('review'), y = n('reply');
    var other = want === 'reply' && w ? '\n게스트에게 쓸 후기는 ' + w + '개 있어요. "후기 써줘"라고 하시면 보여 드릴게요.' : want === 'review' && y ? '\n답글을 안 단 후기는 ' + y + '개 있어요. "후기 답글 달아줘"라고 하시면 보여 드릴게요.' : '';
    if (!L.length) return rvSay(note + (ch === 'book' ? '지금 답글을 달 부킹닷컴 후기가 없어요.' : want === 'reply' ? '답글을 안 단 후기가 없어요. 다 달았어요.' : want === 'review' ? '게스트에게 쓸 후기가 없어요. 다 썼어요.' : '쓸 후기도, 답글을 달 후기도 없어요. 다 했어요.') + other, who);
    rvSay(note + (want !== 'reply' && w ? '게스트에게 쓸 후기가 ' + w + '개 있어요. ' : '') + (want !== 'review' && y ? '답글을 달 후기가 ' + y + '개 있어요. ' : '') + (L.length > 1 ? '하나씩 보여 드릴게요.' : '이거예요.') + other, who);
    rvList = L; rvNext();
  }
  function rvNext() { var x = rvList.shift(); if (x) rvCard(x); }
  function rvCard(x) {
    var who = RVCH[x.ch] ? x.ch : 'air', site = RVCH[who], at = new Date().toISOString(), node = from(who, at), key = 'wc' + x.kind + x.code, rep = x.kind === 'reply', sure = '', lock = false, i = 0, id = null, had = rvList.length;
    var top = el('div', 'b ask1'), cp = el('div', 'b cp'), a = el('div', 'a'), st = el('p', 'st'), vw = el('p', 'vw'), ta = el('textarea'), q = el('p', 'q'), nights = Math.round((Date.parse(x.out) - Date.parse(x['in'])) / 864e5);
    st.setAttribute('role', 'status'); ta.maxLength = 1000; ta.setAttribute('aria-label', rep ? '답글' : '게스트 후기');
    top.append(el('b', '', (x.room ? x.room + '호 ' : '') + (rep ? '게스트가 남긴 후기' : '게스트에게 후기 쓰기')), el('p', 's', md(x['in']) + ' ~ ' + md(x.out) + ' · ' + nights + '박' + (rep ? '' : x.left <= 1 ? ' · 오늘까지 쓸 수 있어요' : ' · ' + (x.left - 1) + '일 더 쓸 수 있어요')));
    if (rep) {
      var bx = el('div', 'box'), g = el('div', 'msg', '★ ' + x.score + (who === 'book' ? ' (5점 만점)' : '') + (x.text ? '\n' + x.text : '\n(글 없이 별점만 남겼어요)')); bx.append(g);
      if (x.text && !ko(x.text)) tr(x.text, 'KO').then(function (t) { g.append(el('small', '', t.text)); }, function () {});
      if (x.secret) { var h = el('div', 'msg', '사장님께만 남긴 말\n' + x.secret); h.append(el('small', '', '다른 사람은 못 봐요. 답글에 쓰지 마세요.')); bx.append(h); }
      top.append(bx);
    } else top.append(el('p', 's', '별점은 모두 5개, 추천은 "예"로 올라가요. 문제가 있었던 게스트면 건너뛰고 에어비앤비 앱에서 직접 써 주세요.'));
    function say(t, k) { st.className = 'st ' + (k || ''); st.textContent = t || ''; }
    function reset() { sure = ''; go.textContent = '올리기'; }
    function set(t) { ta.value = t; vw.textContent = t; ta.dataset.mine = ''; reset(); say(''); }
    function edit(on) { cp.classList.toggle('edit', on); fix.hidden = on; if (on) fit(ta); }
    function off(v) { ta.disabled = go.disabled = alt.disabled = skip.disabled = fix.disabled = v; }
    function end(t, bad) { a.hidden = true; node.kept = 1; cp.classList.remove('edit'); vw.textContent = ta.value.trim(); say(t, bad ? 'bad' : ''); if (rvList.length) rvNext(); else if (had && !bad) rvSay('다 봤어요.', who); }
    var go = btn('올리기', 'pri', async function () {
      var t = ta.value.trim(); if (lock) return;
      if (t.length < 5) { say(RVERR.empty, 'bad'); return; }
      if (sure !== t) { sure = t; go.textContent = '정말 올리기'; say(site + '에 바로 공개돼요. 올린 뒤에는 여기서 지울 수 없어요.'); a.scrollIntoView({ block: 'nearest' }); return; }
      lock = true; off(true); go.textContent = '올리는 중'; say(''); id = id || uid();
      var r = await rv({ action: 'post', id: id, code: x.code, kind: x.kind, text: t });
      if (r && r.status === 'sent') { q.textContent = rep ? '올린 답글' : '올린 후기'; rvSay('올렸습니다. 확인 감사드립니다.\n' + site + '에 보이기까지 시간이 조금 소요될 수 있습니다.', who); return end(''); }
      if (r && r.error === 'gone') return end('이미 올렸거나 기한이 지나서 올리지 않았어요.', 1);
      if (!r || r.status === 'unknown') return end('올라갔는지 확인하지 못했어요. ' + site + '에서 확인해 주세요.', 1);
      id = null; lock = false; off(false); reset(); say(RVERR[r.error] || (r.status === 'failed' ? site + '에 올리지 못했어요. ' + site + '에서 직접 올려 주세요.' : '') || '올리지 못했어요. 잠시 뒤에 다시 해 주세요.', 'bad');
    }), fix = btn('고치기', '', function () { edit(true); ta.focus(); }),
      alt = btn(rep ? '다시 써줘' : '다른 문구', '', function () { if (rep) write(); else { i = (i + 1) % x.drafts.length; set(x.drafts[i]); edit(false); } }),
      skip = btn('건너뛰기', '', function () { drop(key); if (rvList.length) rvNext(); else rvSay('건너뛰었어요. 나중에 다시 말씀하시면 보여 드릴게요.', who); });
    async function write() {
      off(true); skip.disabled = false; edit(false); vw.textContent = ''; q.textContent = '답글을 쓰는 중이에요';
      var d = await rv({ action: 'draft', code: x.code }); if (!node.isConnected && items[key] !== node) return;
      off(false); if (d && d.error === 'gone') return end('이미 답글이 달려 있어요.', 1);
      q.textContent = '이렇게 달까요?'; set(d && d.draft || x.basic); if (!d || !d.draft) say('지금은 새로 쓰지 못해서 기본 답글을 넣었어요. 확인하고 고쳐 주세요.');
      down();
    }
    ta.addEventListener('input', function () { fit(ta); reset(); say(''); });
    a.append(go, fix, alt, skip); cp.append(q, vw, ta, st); node.col.append(wt(top, at), cp, a); node.txt = rep ? '게스트 후기에 답글을 달까요?' : '게스트 후기를 올릴까요?'; put(key, node); lay();
    if (rep) write(); else { q.textContent = '이렇게 올릴까요?'; set(x.drafts[0]); } down();
  }

  /* ── 담당자가 갖고 있는 자료. 실제 예약·가격·청소 기록에서 읽기만 한다 ── */
  var F = null, factAt = 0;
  function kst(n) { return new Date(Date.now() + 324e5 + (n || 0) * 864e5).toISOString().slice(0, 10); }
  function wd(d) { return md(d) + ' (' + '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()] + ')'; }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function live(b) { return b.booking_status !== 'cancelled'; }
  function rn(b) { return b.rooms && b.rooms.room_number ? b.rooms.room_number + '호' : '객실 미정'; }
  function stay(b) { return md(b.checkin_date) + ' ~ ' + md(b.checkout_date) + ' · ' + b.nights + '박'; }
  function auto(k, team, at, txt, kids) { var o = items[k]; if (o && o.full === txt) return false; var a = from(team, at); a.full = txt; a.txt = txt.replace(/\s+/g, ' '); a.said = 1; var bb = bub(kids ? '' : txt); if (kids) { bb.classList.add('asg'); bb.append.apply(bb, kids); } a.col.append(wt(bb, at)); if (F.seen && !o) a.classList.add('new'); put(k, a); return !o; }
  function shift(m, n) { var d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); }
  function paid(b) { return live(b) && b.source !== 'maintenance' && b.source !== 'comp'; }
  // 청소비가 비어 있으면 같은 호수의 최근 청소비로 셈한다(어드민 정산 화면과 같은 결과)
  function feeOf(x) { if (x.payout_amount != null) return +x.payout_amount; var r = rn(x), A = F.cl.filter(function (y) { return y.payout_amount != null && rn(y) === r; }); return A.length ? +A[A.length - 1].payout_amount : 0; }
  // 한 달 돈: 매출(체크인·손님 결제 기준) - 채널 수수료 - 끝난 청소비
  function money(m) {
    var A = F.b.filter(function (b) { return paid(b) && b.checkin_date.slice(0, 7) === m; }), g = 0, n = 0, c = 0, by = {};
    A.forEach(function (b) { var v = b.gross_amount || 0, k = CH[(b.channels || {}).code === 'booking' ? 'booking.com' : (b.channels || {}).code] || '직접예약'; g += v; n += b.net_amount == null ? v : b.net_amount; by[k] = (by[k] || 0) + v; });
    F.cl.forEach(function (x) { if (x.status === 'completed' && x.scheduled_date.slice(0, 7) === m) c += feeOf(x) + Number(x.extra_pay || 0); });
    return { n: A.length, sale: g, fee: g - n, clean: c, left: n - c, by: by };
  }
  function fourteen() { var L = [], e = 0; for (var i = 0; i < 14; i++) { var d = kst(i), fr = F.rooms.filter(function (n) { return !F.b.some(function (b) { return live(b) && b.rooms && b.rooms.room_number === n && b.checkin_date <= d && b.checkout_date > d; }); }); e += fr.length; L.push([d, fr]); } var t = 14 * F.rooms.length; return { L: L, empty: e, pct: t ? Math.round((t - e) / t * 100) : 0 }; }
  // 청소 담당은 먼저 묻고, 사장님이 눌러야만 저장한다. 언제 누구를 제안할지는 서버(owner_clean_plan)가 정한다.
  // 월요일에는 그 주 주말, 금요일에는 다음 주. 이미 담당이 있는 청소는 건드리지 않는다.
  var picks = {}, asked = {};
  function askMsg() {
    if (!F.plan) return false; var keep = {}, fresh = false;
    F.plan.forEach(function (P) {
      var key = 'k' + P.from + (P.kind === 'weekend' ? 'w' : 'd'), A = P.items.filter(function (x) { var y = F.c.filter(function (z) { return z.id === x.id; })[0]; return !mem('ibleft:' + x.id) && (!y || !y.assigned_to && y.status === 'pending'); });
      if (!A.length) return; if (asked[key]) { delete asked[key]; drop(key); P.at = new Date().toISOString(); } keep[key] = 1; // 묻고 난 뒤 새로 생긴 청소는 다시 묻는다
      var to = function (x) { return x.id in picks ? picks[x.id] : x.to; }, G = {}, L = [];
      A.forEach(function (x) { var g = x.d + '|' + (to(x) || ''); if (!G[g]) L.push(G[g] = { d: x.d, to: to(x), a: [] }); G[g].a.push(x); });
      var h = (P.kind === 'weekend' ? '이번 주말' : P.kind === 'next' ? '다음 주' : '이번 주') + ' 청소, 이렇게 할까요?', box = el('div', 'wk'), st = el('p', 'st'); st.setAttribute('role', 'status');
      L.forEach(function (g) {
        var spot = el('div', 'spot'), l = el('span', 'l' + (g.to ? '' : ' hot')), ls = el('span', 'ls'), row = btn('', 'dy', function () {
          if (spot.firstChild) { spot.textContent = ''; row.setAttribute('aria-expanded', 'false'); return; }
          row.setAttribute('aria-expanded', 'true'); var nm = el('div', 'nm');
          F.crew.concat([{ id: null, name: '비워 두기' }]).forEach(function (p) { if (p.id !== g.to) nm.append(btn(p.name, '', function () { g.a.forEach(function (x) { picks[x.id] = p.id; }); askMsg(); lay(); })); }); spot.append(nm);
        });
        row.setAttribute('aria-expanded', 'false'); l.append(el('span', '', g.to ? (F.s[g.to] || '담당 있음').replace(/ 실장님$/, '') : '비워 둠'), el('b', '', g.a.map(function (x) { return x.room; }).join('  '))); ls.append(l); row.append(el('span', 'd', wd(g.d)), ls); box.append(row, spot);
      });
      var go = A.filter(to), yes = btn('이대로 배정', 'pri', async function () {
        if (!go.length) { st.className = 'st bad'; st.textContent = '배정할 청소가 없어요.'; return; }
        yes.disabled = true; st.className = 'st'; st.textContent = '저장하는 중'; box.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        // 그사이 담당이 정해진 청소는 덮어쓰지 않는다
        var R = await Promise.all(go.map(function (x) { return db.from('cleaning_tasks').update({ assigned_to: to(x) }).eq('id', x.id).eq('status', 'pending').is('assigned_to', null).select('id').then(function (z) { return z.error ? 'err' : z.data.length ? 'ok' : 'skip'; }, function () { return 'err'; }); }));
        var n = function (k) { return R.filter(function (z) { return z === k; }).length; };
        R.forEach(function (z, i) { if (z !== 'err') F.c.forEach(function (y) { if (y.id === go[i].id) y.assigned_to = to(go[i]); }); });
        if (n('err')) { st.className = 'st bad'; st.textContent = n('ok') + '건은 저장했고 ' + n('err') + '건은 저장하지 못했어요. 남은 것만 다시 물어볼게요.'; setTimeout(facts, 2500); return; }
        A.forEach(function (x) { if (!to(x)) mem('ibleft:' + x.id, '1'); }); asked[key] = 1; yes.remove(); hint.remove(); box.querySelectorAll('button').forEach(function (b) { b.disabled = false; b.style.pointerEvents = 'none'; b.tabIndex = -1; }); st.textContent = n('ok') + '건 배정했어요.' + (n('skip') ? ' ' + n('skip') + '건은 이미 정해져 있어서 그대로 뒀어요.' : ''); items[key].txt = st.textContent; paint(); count();
      }), hint = el('p', 's', '줄을 누르면 담당을 바꿀 수 있어요. 누르기 전에는 저장되지 않아요.');
      var o = items[key], sig = h + ' ' + L.map(function (g) { return g.d + g.to + g.a.map(function (x) { return x.id; }).join(); }).join(' ');
      fresh = auto(key, 'op', o ? o.at : new Date(Math.min(Date.parse(P.at), Date.now())).toISOString(), sig, [el('p', '', h), box, hint, yes, st]) || fresh; items[key].txt = h;
    });
    Object.keys(items).forEach(function (k) { if (/^k\d/.test(k) && !keep[k] && !asked[k]) drop(k); });
    return fresh;
  }
  function names(x) {
    var w = el('div'), box = el('div', 'nm'), st = el('p', 'st'); st.setAttribute('role', 'status');
    F.crew.concat(x.assigned_to ? [{ id: null, name: '담당 빼기' }] : []).forEach(function (p) {
      if (p.id && p.id === x.assigned_to) return;
      var o = btn(p.name, '', async function () {
        Array.from(box.children).forEach(function (z) { z.disabled = true; }); st.className = 'st'; st.textContent = '저장하는 중';
        // 그사이 어드민에서 바뀌었으면 덮어쓰지 않는다
        var q = db.from('cleaning_tasks').update({ assigned_to: p.id }).eq('id', x.id).eq('status', 'pending'), e = false, z = null;
        try { z = await (x.assigned_to ? q.eq('assigned_to', x.assigned_to) : q.is('assigned_to', null)).select('id'); e = !!z.error; } catch (y) { e = true; }
        if (e || !z.data.length) { st.className = 'st bad'; st.textContent = e ? '저장하지 못했어요. 다시 눌러 주세요.' : '다른 곳에서 먼저 바뀌어서 저장하지 않았어요.'; Array.from(box.children).forEach(function (k) { k.disabled = false; }); if (!e) setTimeout(facts, 1500); return; }
        x.assigned_to = p.id; F.c.forEach(function (y) { if (y.id === x.id) y.assigned_to = p.id; }); askMsg(); lay(); paint();
      });
      o.setAttribute('aria-label', wd(x.scheduled_date) + ' ' + rn(x) + ' ' + (p.id ? '담당을 ' + p.name + '(으)로' : '담당 빼기')); box.append(o);
    });
    w.append(box, st); return w;
  }
  // 자료: 하루 한 줄. 날짜를 누르면 그날 호수가 나오고, 호수를 누르면 담당을 바꾼다
  function week() {
    var D = {}, box = el('div', 'wk'), shut = null; F.c.forEach(function (x) { (D[x.scheduled_date] = D[x.scheduled_date] || []).push(x); });
    Object.keys(D).sort().forEach(function (d) {
      var A = D[d].sort(function (a, b) { return rn(a).localeCompare(rn(b)); }), G = {}, spot = el('div', 'spot'), can = A.filter(function (x) { return x.status === 'pending'; });
      A.forEach(function (x) { var k = x.assigned_to || ''; (G[k] = G[k] || []).push(x); });
      var row = btn('', 'dy', function () {
        var was = !!spot.firstChild; if (shut) shut(); if (was || !can.length) return;
        row.setAttribute('aria-expanded', 'true'); shut = function () { spot.textContent = ''; row.setAttribute('aria-expanded', 'false'); shut = null; };
        var rs = el('div', 'rs'), nm = el('div'); can.forEach(function (x) { var b = btn(rn(x), 'rm', function () { Array.from(rs.children).forEach(function (z) { z.setAttribute('aria-pressed', z === b ? 'true' : 'false'); }); nm.replaceChildren(names(x)); }); b.setAttribute('aria-pressed', 'false'); rs.append(b); });
        spot.append(el('p', 's', '담당을 바꿀 호수를 고르세요.'), rs, nm); if (can.length === 1) rs.firstChild.click();
      });
      row.setAttribute('aria-expanded', 'false');
      var day = el('span', 'd' + (d === kst() ? ' now' : ''), d === kst() ? '오늘' : wd(d)), L = el('span', 'ls');
      Object.keys(G).sort(function (a, b) { return !a ? -1 : !b ? 1 : (F.s[a] || '').localeCompare(F.s[b] || ''); }).forEach(function (k) {
        var l = el('span', 'l' + (k ? '' : ' hot')); l.append(el('span', '', k ? (F.s[k] || '담당 있음').replace(/ 실장님$/, '') : '담당 없음'), el('b', '', G[k].map(function (x) { return (x.rooms && x.rooms.room_number || '미정') + (x.status === 'completed' ? '✓' : ''); }).join('  '))); L.append(l);
      });
      row.append(day, L); box.append(row, spot);
    });
    return box;
  }
  // 가격은 자동으로 바뀌므로 알리지 않는다. 사장님이 정해야 하는 것만 말한다.
  function priceMsg() {
    if (!F.p) return false; var t = kst(), keep = {}, fresh = false;
    function say(k, at, x) { at = Math.min(Date.parse(at), Date.now()); keep[k] = 1; fresh = auto(k, 'cms', items[k] ? items[k].at : new Date(at).toISOString(), x) || fresh; }
    var low = F.p.rows.filter(function (x) { return x.why === 'floor'; });
    if (low.length) say('gf' + t, t + 'T09:10:00+09:00', '오늘 방이 비어 있는데 이미 최저가예요.\n' + low.map(function (x) { return x.room + '호 ' + won(x.now); }).join('\n') + '\n\n더 내려서라도 팔까요? "오늘 빈방 10% 내려줘"처럼 말씀해 주세요.');
    F.p.rows.forEach(function (x) { if (x.why === 'floor') return;
      say('gm' + x.d + x.room, new Date(Date.parse(x.d + 'T09:00:00+09:00') - 4 * 864e5).toISOString(), wd(x.d) + ' ' + x.room + '호가 아직 비어 있어요.\n지금 ' + won(x.now) + '이고, ' + (x.why === 'mine' ? '직접 정하신 가격이라' : '직접 정하기로 한 날이라') + ' 자동으로 내려가지 않아요.\n\n그대로 둘까요? "' + md(x.d) + ' ' + x.room + '호 10% 내려줘"처럼 말씀하시면 바꿀 수 있어요.'); });
    if (F.p.auto_on && F.p.last_ok && Date.now() - Date.parse(F.p.last_ok) > 3 * 36e5) say('gs' + F.p.last_ok, new Date(Date.parse(F.p.last_ok) + 3 * 36e5).toISOString(), '3시간 넘게 가격을 읽지 못했어요. 그동안 자동 가격 조정이 멈춰요.\n\nCMS를 확인해 주세요.');
    Object.keys(items).forEach(function (k) { if (/^g[fms]\d/.test(k) && !keep[k]) drop(k); });
    return fresh;
  }
  // 채널 담당자가 맡는 점검: 예약·금액이 채널과 맞는지, 빈방이 팔리고 있는지, 팔린 방이 또 열려 있지 않은지.
  // 방금 들어온 예약은 잠깐 어긋나 보이므로 두 번(5분 간격) 이어서 보일 때만 말한다.
  var once = {};
  function probs(g) {
    if (!F.chk) return []; var t = kst();
    return F.chk.rows.filter(function (x) { return roomOf(x.ch) === g; }).map(function (x) { return { k: x.why + x.room + x['in'], t: (x.room ? x.room + '호 ' : '') + md(x['in']) + '~' + md(x.out) + '\n' + (WHY[x.why] || x.why) + (x.why === '금액 다름' ? ' (채널 ' + won(x.a) + ', 어드민 ' + won(x.b) + ')' : '') }; })
      .concat(F.chk.sale.filter(function (x) { return roomOf(x.ch) === g && x.d >= t; }).map(function (x) { return { k: x.why + x.room + x.d, t: wd(x.d) + ' ' + x.room + '호\n' + (x.why === 'over' ? '이미 팔렸는데 판매가 열려 있어요. 겹쳐 팔릴 수 있어요.' : '빈방인데 판매가 닫혀 있어요.') }; }));
  }
  var WHY = { '어드민에 없음': '채널에는 있는데 어드민에 없는 예약이에요.', '호스택스에 없음': '어드민에는 있는데 채널에서 안 보여요.', '호스택스만 취소': '채널에서 취소됐는데 어드민에는 남아 있어요.', '어드민만 취소': '어드민에서는 취소인데 채널에는 남아 있어요.', '날짜 다름': '숙박 날짜가 서로 달라요.', '객실 다름': '객실이 서로 달라요.', '금액 다름': '금액이 서로 달라요.', '여러 객실 예약 확인': '여러 객실을 한 번에 예약했어요. 객실을 확인해 주세요.', '호스택스 객실 확인': '객실이 정해지지 않았어요.' };
  function chanMsg() {
    if (!F.chk) return false; var now = {}, fresh = false;
    GUEST.forEach(function (g) {
      var P = probs(g); P.forEach(function (p) { now[g + p.k] = 1; }); var L = P.filter(function (p) { return once[g + p.k]; }), k = 'v' + g;
      if (!L.length) { if (!P.length) drop(k); return; }
      fresh = auto(k, g, items[k] ? items[k].at : new Date().toISOString(), '확인할 게 ' + L.length + '건 있어요.\n\n' + L.slice(0, 5).map(function (p) { return p.t; }).join('\n\n') + (L.length > 5 ? '\n\n나머지는 “현황 보여줘”라고 하시면 다 나와요.' : '')) || fresh;
    });
    once = now; return fresh;
  }
  async function facts() {
    factAt = Date.now(); var t = kst(), pm = shift(t.slice(0, 7), -1), week = Date.now() - 7 * 864e5, R = await Promise.all([
      db.from('bookings').select('id,checkin_date,checkout_date,nights,gross_amount,net_amount,payment_status,amount_estimated,booking_status,source,created_at,cancelled_at,channels(code),rooms(room_number)').gte('checkout_date', pm + '-01').order('checkin_date').limit(1000),
      db.rpc('owner_price_alerts').then(function (x) { return { data: x.error ? null : x.data }; }, function () { return { data: null }; }),
      db.from('cleaning_tasks').select('id,scheduled_date,status,assigned_to,payout_amount,extra_pay,rooms(room_number)').gte('scheduled_date', pm + '-01').lte('scheduled_date', kst(7)).order('scheduled_date').limit(1000),
      db.from('staff').select('id,name,role,is_active'), db.from('rooms').select('room_number').order('room_number'),
      db.rpc('owner_clean_plan').then(function (x) { return { data: x.error ? null : x.data }; }, function () { return { data: null }; }),
      db.rpc('owner_channel_check').then(function (x) { return { data: x.error ? null : x.data }; }, function () { return { data: null }; })]);
    if (R.some(function (x) { return x.error; })) { if (!F) paint(); return; }
    var was = near(), fresh = false, old = F; F = { b: R[0].data, p: R[1].data, c: R[2].data.filter(function (x) { return x.scheduled_date >= t; }), cl: R[2].data, s: {}, rooms: R[4].data.map(function (x) { return x.room_number; }), plan: R[5].data, chk: R[6].data, seen: !!old }; R[3].data.forEach(function (x) { F.s[x.id] = x.name; }); F.crew = R[3].data.filter(function (x) { return x.is_active && x.role === 'cleaner'; });
    F.b.forEach(function (b) {
      if (b.source === 'maintenance' || b.source === 'comp') return; var k = roomOf(b.channels && b.channels.code);
      if (!live(b) && b.cancelled_at && Date.parse(b.cancelled_at) > week && b.checkout_date > t && Date.parse(b.checkin_date + 'T15:00:00+09:00') - Date.parse(b.cancelled_at) < 3 * 864e5) {
        var taken = F.b.some(function (z) { return live(z) && z !== b && rn(z) === rn(b) && z.checkin_date < b.checkout_date && z.checkout_date > b.checkin_date; });
        if (taken) drop('x' + b.id); else fresh = auto('x' + b.id, k, b.cancelled_at, '예약이 취소됐어요.\n' + rn(b) + ' · ' + stay(b) + '\n며칠 안 남았는데 방이 다시 비었어요.') || fresh;
      }
    });
    fresh = chanMsg() || fresh;
    fresh = priceMsg() || fresh;
    fresh = askMsg() || fresh;
    // 금액은 눌러야 보인다. 목록 미리보기에도 싣지 않는다
    function bill(k, at, h, m) {
      var x = money(m), sum = '매출 ' + won(x.sale) + ' (' + x.n + '건)\n채널 수수료 ' + won(x.fee) + '\n청소비 ' + won(x.clean) + '\n남은 돈 ' + won(x.left) + '\n\n월세나 공과금은 아직 안 뺀 금액이에요.', p = el('p', 'sum1', sum), b = btn('금액 보기', 'chg', function () { p.hidden = !p.hidden; b.textContent = p.hidden ? '금액 보기' : '금액 숨기기'; b.setAttribute('aria-expanded', p.hidden ? 'false' : 'true'); });
      p.hidden = true; b.setAttribute('aria-expanded', 'false');
      var f = auto(k, 'fin', at, h + sum, [el('p', '', h), p, b]); items[k].txt = h; return f;
    }
    var cm = t.slice(0, 7), one = new Date(cm + '-01T09:00:00+09:00'), mon = new Date(Date.parse(t + 'T09:00:00+09:00') - (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7 * 864e5);
    if (+mon > Date.now()) mon = new Date(+mon - 7 * 864e5);
    if (+one <= Date.now()) fresh = bill('fm' + cm, one.toISOString(), +pm.slice(5) + '월 결산이 나왔어요.', pm) || fresh;
    fresh = bill('fw' + mon.toISOString(), mon.toISOString(), +cm.slice(5) + '월 중간 보고가 나왔어요.', cm) || fresh;
    lay(); paint(); if (was) down(); if (fresh && old) ding();
  }
  function sec(h, kids) { var d = el('section', 'fc'); d.append(el('h3', '', h)); kids.forEach(function (k) { d.append(k); }); return d; }
  function ln(a, b, c) { var d = el('p', 'fl ' + (c || '')); d.append(el('span', '', a), el('span', '', b)); return d; }
  function paint() {
    if (!side) return; var y0 = paint.k === cur + flt ? side.scrollTop : 0; paint.k = cur + flt; setTimeout(function () { if (y0) side.scrollTop = y0; }); side.textContent = ''; if (!cur) return; if (isT(cur)) return tfSide(); side.append(el('h2', '', nick(TEAM[flt || cur]) + ' 현황'));
    if (!F) { side.append(el('p', 's', factAt ? '현황을 불러오지 못했어요. 5분 뒤에 다시 해 볼게요.' : '불러오는 중')); return; }
    var t = kst(), real = F.b.filter(function (b) { return b.source !== 'maintenance' && b.source !== 'comp'; });
    if (isG(cur)) {
      var mine = real.filter(function (b) { return !flt || roomOf(b.channels && b.channels.code) === flt; }), m1 = t.slice(0, 7), y = +m1.slice(0, 4), mo = +m1.slice(5), m2 = mo === 12 ? y + 1 + '-01' : y + '-' + String(mo + 1).padStart(2, '0');
      var none = function (g) { return mine.filter(function (b) { return live(b) && !(b.gross_amount > 0) && (!g || roomOf(b.channels && b.channels.code) === g); }); };
      if (!F.chk) side.append(sec('점검', [el('p', 's', '점검 결과를 불러오지 못했어요. 5분 뒤에 다시 해 볼게요.')]));
      else { var P = probs(flt), wa = waiting(flt).length, no = none(flt);
        side.append(sec('점검', [ln('답할 손님', wa ? wa + '명' : '없음', wa ? 'hot' : ''), ln('예약·금액·판매 상태', P.length ? P.length + '건 확인' : '이상 없음', P.length ? 'hot' : '')].concat(P.map(function (p) { return el('p', 's pre', p.t); }), no.length ? [ln('금액 없는 예약', no.length + '건', 'hot')].concat(no.map(function (b) { return ln(md(b.checkin_date) + ' ' + rn(b), b.nights + '박', 'sub'); })) : []))); }
      [m1, m2].forEach(function (m) {
        var A = mine.filter(function (b) { return b.checkin_date.slice(0, 7) === m; }), ok = A.filter(live), sum = function (L) { return L.reduce(function (n, b) { return n + (b.gross_amount || 0); }, 0); }, v = sum(ok), all = sum(real.filter(function (b) { return live(b) && b.checkin_date.slice(0, 7) === m; }));
        var K = [el('p', 'big', won(v))], pc = function (x) { return (all ? Math.round(x / all * 100) : 0) + '%'; };
        K.push(ln('전체 매출에서', pc(v)));
        var net = ok.reduce(function (n, b) { return n + (b.net_amount == null ? b.gross_amount || 0 : b.net_amount); }, 0); K.push(ln('채널 수수료', '-' + won(v - net)), ln('수수료 뺀 돈', won(net), 'sum'), ln('예약', ok.length + '건'), ln('취소', A.length - ok.length + '건')); side.append(sec(+m.slice(5) + '월 매출', K));
      });
      side.append(el('p', 's', '체크인 날짜와 손님 결제 금액 기준이에요.'));
      var nx = mine.filter(function (b) { return live(b) && b.checkin_date >= t; }).slice(0, 10);
      side.append(sec('다가오는 예약', nx.length ? nx.map(function (b) { return ln(wd(b.checkin_date) + ' ' + rn(b) + ' ' + b.nights + '박' + (flt ? '' : ' · ' + CHIP[roomOf(b.channels && b.channels.code)]), b.gross_amount > 0 ? won(b.gross_amount) : '확인 전'); }) : [el('p', 's', '아직 없어요.')]));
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
      side.append(F.c.length ? week() : el('p', 's', '앞으로 7일 안에 잡힌 청소가 없어요.')); if (F.c.length) side.append(el('p', 's', '날짜를 누르면 담당을 바꿀 수 있어요.'));
    }
  }

  /* ── 휴대폰 알림. 손님 글은 알림에 싣지 않는다 ── */
  var VAPID = 'BOzFkEreG4snJMYuMHlrz-SB0TJ1WiS0kPh2I7k3WZAkigfA7iO9aef9G-uC02gudKx5WGt2-p75xy9j3ybKrMI';
  function canPush() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function reg() { return navigator.serviceWorker.register('/team-sw.js', { scope: '/team.html' }); }
  async function saveSub(sub) { var j = sub.toJSON(), q = await db.from('team_push').insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }); return !q.error || q.error.code === '23505'; }
  async function bell(msg) {
    if (!bellBox) return; var sub = null; bellBox.textContent = '';
    // 아이폰 사파리는 홈 화면에 추가하기 전에는 알림 기능이 없다. 버튼을 숨기지 않고 하는 방법을 알려준다.
    if (!canPush()) { var N = btn('', '', function () { note(/iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1 ? '아이폰은 홈 화면에 추가해야 알림을 켤 수 있어요. 사파리에서 공유 버튼을 누르고 ‘홈 화면에 추가’를 고르세요. 새로 생긴 아이콘으로 열어 로그인한 뒤, 여기서 다시 누르면 됩니다.' : '이 브라우저는 알림을 받을 수 없어요. 크롬에서 열어 주세요.'); }); pict(N, 'belloff', '알림 켜기'); bellBox.append(N); return; }
    try { if (Notification.permission === 'granted') { sub = await (await reg()).pushManager.getSubscription(); if (sub && !await saveSub(sub)) sub = null; } } catch (e) { sub = null; }
    bellBox.textContent = '';
    if (Notification.permission === 'denied') msg = msg && '휴대폰이나 브라우저 설정에서 이 사이트의 알림을 허용해 주세요.';
    var B = btn('', '', sub ? async function () { await bellOff(); bell('알림을 껐어요.'); } : bellOn); pict(B, sub ? 'bell' : 'belloff', sub ? '알림 끄기' : '알림 켜기'); bellBox.append(B);
    if (msg) note(msg);
  }
  async function bellOn(e) {
    e.currentTarget.disabled = true;
    try {
      if (await Notification.requestPermission() !== 'granted') return bell('알림을 허용해야 받을 수 있어요.');
      var g = await reg(), pad = VAPID.replace(/-/g, '+').replace(/_/g, '/'), key = Uint8Array.from(atob(pad + '='.repeat((4 - pad.length % 4) % 4)), function (c) { return c.charCodeAt(0); });
      if (!g.active) await new Promise(function (z) { var w = g.installing || g.waiting; if (!w) return z(); w.addEventListener('statechange', function () { if (w.state === 'activated') z(); }); setTimeout(z, 5000); });
      var sub = await g.pushManager.getSubscription() || await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      if (!await saveSub(sub)) { await sub.unsubscribe(); return bell('알림을 저장하지 못했어요. 다시 해 주세요.'); }
      bell('알림을 켰어요.');
    } catch (x) { bell('알림을 켜지 못했어요. 다시 해 주세요.'); }
  }
  async function bellOff() {
    try { if (!canPush()) return; var g = await navigator.serviceWorker.getRegistration('/team.html'), sub = g && await g.pushManager.getSubscription(); if (!sub) return; await db.from('team_push').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } catch (e) {}
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { var k = e.data && e.data.room; if (k && lines[rm(k)] && app.fr && app.fr.isConnected) { tick(); go2(rm(k)); } });

  /* ── 작은 창: 다른 프로그램 위에 계속 떠 있다. 원래 탭은 열어 둬야 한다 ── */
  /* ── 새 화면이 나왔는지 5분마다 본다. 안 보고 있고 쓰던 글도 없으면 조용히 바꾸고, 아니면 버튼으로 알린다 ── */
  var MYV = (document.querySelector('script[src*="team.js?v="]') || { src: '' }).src.split('v=')[1] || '', newBar = null;
  // 1분 넘게 손대지 않은 화면은 새 화면으로 저절로 바꾸고, 보던 방을 다시 연다
  var acted = 0; ['pointerdown', 'keydown'].forEach(function (e) { window.addEventListener(e, function () { acted = Date.now(); }, true); });
  function again1() { if (cur) history.replaceState(null, '', location.pathname + '?room=' + cur); location.reload(); }
  async function fresher() {
    if (!MYV || newBar) return; var h; try { var r = await fetch('/team.html', { cache: 'reload' }); if (!r.ok) return; h = await r.text(); } catch (e) { return; }
    var m = /team\.js\?v=(\d+)/.exec(h); if (!m || +m[1] <= +MYV) return;
    var typing = Array.from(app.querySelectorAll('input,textarea')).some(function (x) { return x.value && (x === inp || x.dataset.mine); }), rest = document.hidden || Date.now() - acted > 6e4;
    var tried = ''; try { tried = sessionStorage.getItem('sbnewv'); sessionStorage.setItem('sbnewv', m[1]); } catch (e) { tried = m[1]; } // 같은 판으로 두 번 저절로 바꾸지 않는다
    if (!pip && rest && !typing && tried !== m[1]) return again1();
    newBar = el('div', 'newv'); newBar.setAttribute('role', 'status'); newBar.append(el('span', '', pip ? '새 화면이 나왔어요. 바꾼 뒤 작은 창을 다시 열어 주세요.' : '새 화면이 나왔어요.'), btn('바꾸기', 'pri', again1)); app.append(newBar);
  }
  setInterval(fresher, 3e5); setTimeout(fresher, 200); // 크롬이 기억해 둔 예전 화면으로 열렸으면 손대기 전에 바로 바꾼다
  async function mini() {
    if (pip) { pip.close(); return; }
    // 항상 위에 뜨는 창을 못 쓰는 브라우저에서는 보통 작은 창으로 연다
    if (!('documentPictureInPicture' in window)) { window.open(location.pathname, 'sbteam', 'popup,width=380,height=620'); return; }
    try { pip = await documentPictureInPicture.requestWindow({ width: 380, height: 600 }); } catch (e) { return; }
    var l = pip.document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('team.css?v=34', location.href).href;
    var m = pip.document.createElement('meta'); m.name = 'referrer'; m.content = 'no-referrer'; pip.document.documentElement.lang = 'ko'; pip.document.title = '스테이벗 팀'; pip.document.head.append(l, m);
    pip.document.body.append(app); app.classList.add('inpip'); grip(pip); host.append(el('p', 'empty', '항상 위에 띄운 창으로 보고 있어요. 이 창은 닫지 말고 최소화해 두세요.'));
    pip.setInterval(tick, 20000); pip.document.addEventListener('visibilitychange', function () { if (pip && !pip.document.hidden) tick(); }); count();
    pip.addEventListener('pagehide', function () { host.textContent = ''; host.append(app); app.classList.remove('inpip'); pip = null; });
  }
  // 띄운 창의 오른쪽 아래 모서리를 끌면 크기가 바뀐다. 크롬은 한 번 누를 때 한 번만 바꿔 줘서, 끄는 동안은 테두리로 보여 주고 놓을 때 바꾼다
  function grip(w) {
    var g = el('div', 'grip'), b = el('div', 'gbox'), t = el('span'), s = null; b.hidden = true; b.append(t); g.title = '끌어서 크기 바꾸기'; w.document.body.append(b, g);
    function size(e) { return [Math.max(260, Math.min(w.screen.availWidth, s.w + e.screenX - s.x)), Math.max(360, Math.min(w.screen.availHeight, s.h + e.screenY - s.y))].map(Math.round); }
    function show(e) { var z = size(e); b.style.width = Math.min(s.iw, z[0] - s.w + s.iw) + 'px'; b.style.height = Math.min(s.ih, z[1] - s.h + s.ih) + 'px'; }
    g.addEventListener('pointerdown', function (e) { if (e.button) return; try { g.setPointerCapture(e.pointerId); } catch (x) {} s = { x: e.screenX, y: e.screenY, w: w.outerWidth, h: w.outerHeight, iw: w.innerWidth, ih: w.innerHeight }; t.textContent = '놓으면 바뀌어요'; b.hidden = false; show(e); });
    g.addEventListener('pointermove', function (e) { if (s) show(e); });
    g.addEventListener('pointerup', function (e) { if (!s) return; var z = size(e), m = z[0] !== s.w || z[1] !== s.h; s = null; b.hidden = true; if (!m) return;
      try { w.resizeTo(z[0], z[1]); } catch (x) { t.textContent = '조금 더 빨리 끌어 주세요'; b.style.width = b.style.height = '100%'; b.hidden = false; setTimeout(function () { if (!s) b.hidden = true; }, 2000); } });
    g.addEventListener('pointercancel', function () { s = null; b.hidden = true; });
  }
  function ding() { if (mem('ibsound') === 'off') return;
    try { var A = window.AudioContext || window.webkitAudioContext, a = ding.a || (ding.a = new A()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .4); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .4); } catch (e) {}
  }

  /* ── 손님 문의: 채널운영팀 방으로 간다 ── */
  async function load() {
    if (busy) return; busy = true;
    try {
      var r = await db.from('hostex_conversations').select('id,channel_type,room_number,checkin_date,checkout_date,last_message,last_sender,last_guest_at,done_at,only_bye').eq('last_sender', 'guest').order('last_guest_at', { ascending: true }).limit(300);
      // "확인하고 알려드리겠다"고만 답한 손님도 실제 답을 드릴 때까지 남긴다
      var pr = r.error ? r : await db.from('hostex_conversations').select('id,channel_type,room_number,checkin_date,checkout_date,last_message,last_sender,last_guest_at,done_at,only_bye,promised_at').gte('last_message_at', new Date(Date.now() - 14 * 864e5).toISOString()).not('promised_at', 'is', null).limit(50);
      if (pr.error) r = pr;
      if (r.error) { if (!Object.keys(cards).length && !items.err) { var z = el('p', 'note', '손님 대화를 불러오지 못했어요. 20초 뒤에 다시 해 볼게요.'); z.team = cur || 'air'; z.sub = ''; z.at = new Date().toISOString(); put('err', z); lay(); } return; } drop('err');
      var L = (r.data || []).filter(wants), ids = L.map(function (c) { return c.id; }); L = L.concat((pr.data || []).filter(function (c) { return ids.indexOf(c.id) < 0; })); var keep = {}, fresh = false, was = near() || seen === null;
      L.forEach(function (c) { var k = c.id; keep[k] = 1; var o = cards[k]; var pm = c.promised_at || ''; if (o && (o.lock && pm !== o.pm || o.at === c.last_guest_at && o.pm === pm)) return; if (o && !o.sent && (o.lock || o.ta && o.ta.dataset.mine)) { more(o, c); fresh = true; return; } if (!pm) fresh = true; cards[k] = card(c); if (seen !== null) cards[k].node.classList.add('new'); put('c' + k, cards[k].node); });
      Object.keys(cards).forEach(function (k) { var o = cards[k]; if (!keep[k] && !o.lock && !o.sent) { if (o.ta && o.ta.dataset.mine) { o.say('다른 곳에서 이미 답했거나 처리한 대화예요.', 'bad'); o.sent = true; o.off(); } else { drop('c' + k); delete cards[k]; } } });
      lay(); count(); if (was && fresh) down();
      if (seen !== null && fresh && csOn()) ding(); seen = 1;
    } finally { busy = false; }
  }
  function narrow() { return (app.ownerDocument.defaultView || window).innerWidth < 820; }
  function fit(ta) { if (window.CSS && CSS.supports('field-sizing', 'content')) return; ta.style.height = 'auto'; if (ta.scrollHeight) ta.style.height = ta.scrollHeight + 3 + 'px'; }
  function more(o, c) { var g = o.at !== c.last_guest_at; o.pm = c.promised_at || ''; o.at = c.last_guest_at; o.node.at = o.pm || o.at; msgs(o, c); if (!o.lock) o.say(g ? '손님이 메시지를 더 보냈어요. 보내기 전에 확인해 주세요.' : '다른 곳에서 답장이 나갔어요. 보내기 전에 확인해 주세요.', 'bad'); o.reset(); }

  async function msgs(o, c) {
    var r = await db.from('hostex_messages').select('id,sender,body,has_attachment,created_at').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(o.all ? 60 : 12);
    if (r.error) { o.box.textContent = ''; o.box.append(el('div', 'msg', c.last_message)); return; }
    var A = (r.data || []).filter(function (m) { return m.sender === 'guest' || m.sender === 'host'; }), S = [];
    if (o.all) S = A; else if (o.pm) { for (var h = 0, got = 0; h < A.length; h++) { var old = Date.parse(A[h].created_at) < Date.parse(o.pm); if (old && A[h].sender === 'host' && got) break; if (old && A[h].sender === 'guest') got = 1; S.push(A[h]); } } else for (var i = 0; i < A.length && A[i].sender === 'guest'; i++) S.push(A[i]);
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
    var pm = c.promised_at || '', o = { at: c.last_guest_at, pm: pm, team: roomOf(c.channel_type), sub: roomOf(c.channel_type), node: from(roomOf(c.channel_type), pm || c.last_guest_at), all: false }, can = SEND.indexOf(c.channel_type) >= 0, sure = false, out = null, rid = null, orig = null;
    var ch = CH[c.channel_type] || c.channel_type || '', room = c.room_number ? c.room_number + '호' : '객실 미정', nights = c.checkin_date ? Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5) : 0;
    o.node.txt = (ch ? ch + ' ' : '') + room + (pm ? ' 손님께 드릴 답이 남았어요' : ' 손님: ' + (c.last_message || '')); var top = el('div', 'b ask1'); top.append(el('b', '', room + (roomOf(c.channel_type) === 'exp' ? ' ' + ch : '') + (pm ? ' 손님께 드릴 답이 남았어요' : ' 손님이 물어봤어요')), el('p', 's', nights ? md(c.checkin_date) + ' ~ ' + md(c.checkout_date) + ' · ' + nights + '박' : '')); o.stick = near() || seen === null;
    var ex = btn('이전 대화 보기', 'link', function () { o.all = !o.all; ex.textContent = o.all ? '최근 것만 보기' : '이전 대화 보기'; msgs(o, c); });
    o.box = el('div'); var q = el('p', 's', '답장을 준비하는 중'), ta = o.ta = el('textarea'), basis = el('p', 's'), pv = el('div', 'pv'), a = el('div', 'a'), st = el('p', 'st'); pv.hidden = true; st.setAttribute('role', 'status'); ta.maxLength = 2000; ta.setAttribute('aria-label', '답장'); ta.placeholder = '답장을 쓰세요';
    o.say = function (x, k) { st.className = 'st ' + (k || ''); st.textContent = x || ''; };
    var send = btn('보내기', 'pri', go), redo = btn('다시 써줘', '', async function () { redo.disabled = true; var r = await db.from('team_requests').insert({ team: o.sub, conversation_id: c.id, body: '답장 초안을 다시 써 주세요' }); o.say(r.error ? '요청하지 못했어요. 다시 해 주세요.' : nick(NAME[o.sub]) + '가 새로 쓰고 있어요. 아래에 나와요.', r.error ? 'bad' : ''); setTimeout(function () { if (!o.sent) redo.disabled = false; }, r.error ? 0 : 3e4); if (!r.error) { await talk(); down(); hurry(); } }),
      fix = btn('고치기', '', function () { edit(true); ta.focus(); }), done = btn(pm ? '이미 답했어요' : '답장 안 함', '', async function () { done.disabled = true; var r = await db.from('hostex_conversations').update({ done_at: new Date().toISOString() }).eq('id', c.id); if (r.error) { done.disabled = false; o.say('저장하지 못했어요. 다시 해 주세요.', 'bad'); return; } drop('c' + c.id); delete cards[c.id]; lay(); count(); });
    o.reset = function () { sure = false; out = null; orig = null; pv.hidden = true; send.textContent = '보내기'; };
    o.off = function () { ta.disabled = send.disabled = redo.disabled = done.disabled = true; };
    ta.addEventListener('input', function () { ta.dataset.mine = '1'; fit(ta); o.reset(); o.say(''); });
    async function go() {
      if (o.lock) return; ta.value = brand(ta.value); var t = ta.value.trim();
      if (!t) { o.say('보낼 내용을 적어 주세요.', 'bad'); ta.focus(); return; }
      if (hasLink(t)) { o.say(ERRS.blocked, 'bad'); return; }
      if (!sure) {
        out = t; var lg = mem('iblang:' + c.id) || (o.foreign ? 'EN' : 'KO');
        if (lg.slice(0, 2) !== 'KO' && ko(t)) {
          send.disabled = true; send.textContent = '번역 중';
          try { out = brand((await tr(t, lg)).text); } catch (e) { out = null; }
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
      var chk = await db.from('hostex_conversations').select('last_sender,last_guest_at,promised_at').eq('id', c.id).maybeSingle();
      if (chk.error || !chk.data) return fail('연결을 확인하지 못해 보내지 않았어요. 다시 눌러 주세요.');
      if (o.pm ? chk.data.last_guest_at === o.at && chk.data.promised_at !== o.pm : chk.data.last_sender !== 'guest') { o.sent = true; o.lock = false; send.textContent = '보내기'; o.say('다른 곳에서 이미 답장해서 보내지 않았어요.', 'bad'); return; }
      if (chk.data.last_guest_at !== o.at) { c.last_guest_at = chk.data.last_guest_at; c.promised_at = chk.data.promised_at; fail(''); more(o, c); return; }
      rid = rid || uid(); var x = null;
      try { var q2 = await db.functions.invoke('hostex-send', { body: { id: rid, conversation_id: c.id, message: out } }); x = q2.data; if (q2.error) x = q2.error.context && q2.error.context.json ? await q2.error.context.json().catch(function () { return null; }) : null; } catch (e) {}
      if (x && x.status === 'queued') { o.say('아고다로 보내는 중이에요. 1분쯤 걸려요.'); return watch(); }
      if (x && x.status === 'sent') return ok();
      if (!x || x.status === 'unknown') { o.sent = true; send.textContent = '보내기'; o.say('나갔는지 확인하지 못했어요. 다시 보내기 전에 어드민 상담 탭에서 확인해 주세요.', 'bad'); return; }
      rid = null; fail(ERRS[x.error] || ERRS[x.status] || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.');
    }
    function fail(m) { o.lock = false; ta.disabled = send.disabled = redo.disabled = done.disabled = false; o.reset(); o.say(m, 'bad'); }
    function ok() { o.sent = true; pv.hidden = true; 
      var m = el('section', 'say me'), k = el('div', 'col'); m.at = new Date().toISOString(); m.team = o.team; m.sub = o.sub; m.txt = out; k.append(wt(bub(out), m.at, room + ' 손님께')); m.append(k); put('s' + rid, m);
      // 실제로 나간 것이 확인된 뒤에만 담당 매니저가 보고한다
      var ra = new Date(Date.parse(m.at) + 1).toISOString(), y = from(o.sub, ra); y.txt = '말씀하신 대로 전송 완료하였습니다.'; y.col.append(wt(bub(y.txt), ra)); put('y' + rid, y);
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
    top.append(o.box, ex); a.append(send, fix, redo, done); redo.hidden = !!pm; o.node.col.append(wt(top, pm || c.last_guest_at), cp, a); cp.append(q);
    if (can) cp.append(vw, ta, basis, pv, st); else { q.textContent = '이 채널은 여기서 답장할 수 없어요. 호스텍스에서 보내 주세요.'; a.textContent = ''; a.append(done); cp.append(st); }
    (async function () {
      await msgs(o, c); if (!can) return;
      if (pm) { q.textContent = '확인하고 알려드리기로 한 손님이에요. 결과를 적어 주세요.'; edit(true); if (o.stick) down(); return; }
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
