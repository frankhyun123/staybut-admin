/* 사장님 전용 팀 화면. 응대팀: 답장이 필요한 손님 대화 + 답장 초안.
   - 접근은 서버가 막는다(is_owner). 이 파일에는 비밀값이 없다.
   - 손님 글은 모두 textContent 로 넣는다.
   - 보내기는 상담 탭과 같은 hostex-send 를 쓰고, 두 번 눌러야 나간다. */
(function () {
  'use strict';
  var db = window.__mockdb || supabase.createClient('https://ijvfwajtotbqfxpdlcal.supabase.co', 'sb_publishable_NMLr44iM9YQ7QsswludEqA_QSVes1IE', { auth: { storageKey: 'sb-staybut-team' } });
  var app = document.getElementById('app'), host = document.getElementById('host');
  var CH = { airbnb: '에어비앤비', 'booking.com': '부킹닷컴', agoda: '아고다', expedia: '익스피디아' }, SEND = ['airbnb', 'booking.com', 'agoda'];
  var TEAM = { cs: '응대', cms: 'CMS', op: '운영' };
  var LN = { EN: '영어', JA: '일본어', ZH: '중국어', DE: '독일어', FR: '프랑스어', ES: '스페인어', IT: '이탈리아어', RU: '러시아어', ID: '인도네시아어', TH: '태국어', VI: '베트남어', PT: '포르투갈어', NL: '네덜란드어' };
  var ERRS = { blocked: '링크와 메신저 아이디는 보낼 수 없어요. 빼고 다시 보내 주세요.', too_fast: '너무 빨리 여러 번 보냈어요. 1분 뒤에 다시 해 주세요.', too_long: '2,000자 이하로 줄여 주세요.', locked: '보낼 권한이 없는 계정이에요.', no_address: '손님이 먼저 메시지를 보낸 아고다 예약만 답장할 수 있어요.', failed: '채널이 메시지를 받지 않았어요. 어드민 상담 탭에서 확인해 주세요.' };
  var tab = 'cs', cards = {}, pip = null, timer = null, seen = null, busy = false, tabs = {}, body, form, inp;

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
    clearInterval(timer); frame(); load(); timer = setInterval(tick, 20000);
  }
  async function refuse() {
    await db.auth.signOut({ scope: 'local' }); login();
    app.prepend(el('p', 'empty', '이 계정은 어드민에서 쓰는 계정이라 여기서는 못 써요. 스테이벗 팀 전용으로 만든 계정으로 로그인해 주세요.'));
  }
  function retry() { app.textContent = ''; app.append(el('p', 'empty', '연결하지 못했어요. 인터넷을 확인하고 다시 열어 주세요.'), btn('다시 열기', '', boot)); }
  async function out() { await db.auth.signOut({ scope: 'local' }); login(); }
  function tick() { load(); }

  /* ── 틀 ── */
  function frame() {
    app.textContent = ''; cards = {}; seen = null; var t = el('div', 'top'); t.setAttribute('role', 'tablist');
    Object.keys(TEAM).forEach(function (k) { var b = btn(TEAM[k], '', function () { show(k); }); b.setAttribute('role', 'tab'); var n = el('span', 'n'); n.hidden = true; b.append(n); tabs[k] = { b: b, n: n }; t.append(b); });
    t.append(el('span', 'sp'));
    if ('documentPictureInPicture' in window) { var w = btn('작은 창', 'small', mini); w.id = 'mini'; t.append(w); }
    body = el('div', 'body'); form = el('form', 'ask'); inp = el('input'); inp.maxLength = 1000; var s = el('button', '', '시키기'); form.append(inp, s);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); var x = inp.value.trim(); if (!x) { inp.focus(); return; } s.disabled = true;
      var r = await db.from('team_requests').insert({ team: tab, body: x }); s.disabled = false;
      if (r.error) { inp.setCustomValidity('저장하지 못했어요. 다시 해 주세요.'); inp.reportValidity(); inp.setCustomValidity(''); return; }
      inp.value = ''; reqs(tab);
    });
    app.append(t, body, form); app.dataset.n = 0; show('cs');
  }
  var panes = {};
  function show(k) {
    tab = app.dataset.tab = k; Object.keys(tabs).forEach(function (x) { tabs[x].b.setAttribute('aria-selected', x === k ? 'true' : 'false'); });
    if (!panes[k] || !panes[k].isConnected && panes[k].ownerDocument !== body.ownerDocument) panes[k] = null;
    if (!panes[k]) { var p = el('div'); p.list = el('div'); p.req = el('div'); p.append(p.list, p.req); panes[k] = p; if (k !== 'cs') p.list.append(el('p', 'empty', k === 'cms' ? 'CMS팀은 응대팀 다음에 붙일게요.' : '운영팀은 CMS팀 다음에 붙일게요.')); }
    body.textContent = ''; body.append(panes[k]); inp.placeholder = TEAM[k] + '팀에 시키기 (손님께 안 감)'; inp.setAttribute('aria-label', TEAM[k] + '팀에 시키기'); reqs(k);
  }
  async function reqs(k) {
    var r = await db.from('team_requests').select('id,body,reply,created_at').eq('team', k).order('created_at', { ascending: false }).limit(10); if (r.error || !panes[k]) return;
    var p = panes[k].req; p.textContent = '';
    (r.data || []).reverse().forEach(function (x) { var d = el('div', 'req'); d.append(el('div', 'msg me', x.body)); d.append(x.reply ? el('div', 'msg', x.reply) : el('p', 's', '팀이 다음에 일할 때 답해요 · ' + ago(x.created_at))); p.append(d); });
  }

  /* ── 작은 창: 다른 프로그램 위에 계속 떠 있다. 원래 탭은 열어 둬야 한다 ── */
  async function mini() {
    if (pip) { pip.close(); return; }
    try { pip = await documentPictureInPicture.requestWindow({ width: 380, height: 580 }); } catch (e) { return; }
    var l = pip.document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('team.css?v=2', location.href).href;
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
      var P = panes.cs.list;
      if (r.error) { if (!Object.keys(cards).length) { P.textContent = ''; P.append(el('p', 'empty', '대화를 불러오지 못했어요. 20초 뒤에 다시 해 볼게요.')); } return; }
      var L = (r.data || []).filter(wants), keep = {}, fresh = false;
      L.forEach(function (c) { var k = c.id; keep[k] = 1; var o = cards[k]; if (o && o.at === c.last_guest_at) { o.time.textContent = ago(c.last_guest_at); return; } if (o && (o.lock || o.ta && o.ta.dataset.mine)) { more(o, c); fresh = true; return; } fresh = true; var was = o && o.open; if (o) o.node.remove(); cards[k] = card(c); if (was) pick(k); });
      Object.keys(cards).forEach(function (k) { var o = cards[k]; if (!keep[k] && !o.lock && !o.sent) { if (o.ta && o.ta.dataset.mine) { o.say('다른 곳에서 이미 답했거나 처리한 대화예요.', 'bad'); o.sent = true; o.off(); } else { o.node.remove(); delete cards[k]; } } });
      if (P.firstChild && P.firstChild.className === 'empty') P.firstChild.remove();
      L.forEach(function (c) { var n = cards[c.id].node; if (!n.isConnected || n.parentNode !== P) P.append(n); });
      if (!P.firstChild) { var z = el('div', 'empty'); z.append(el('b', '', '모두 답했어요'), el('span', '', '새 문의가 오면 여기에 떠요.')); P.append(z); }
      var ks = L.map(function (c) { return c.id; }), any = Object.keys(cards).some(function (k) { return cards[k].open; }); if (!any && ks.length && !narrow()) pick(ks[0]); if (!any && narrow() && !pip && history.state && history.state.c) history.back();
      app.dataset.n = Object.keys(cards).length;
      tabs.cs.n.textContent = L.length; tabs.cs.n.hidden = !L.length; document.title = (L.length ? '(' + L.length + ') ' : '') + '스테이벗 팀'; if (pip) pip.document.title = document.title;
      if (seen !== null && fresh) ding(); seen = 1;
    } finally { busy = false; }
  }
  function narrow() { return (app.ownerDocument.defaultView || window).innerWidth < 820; }
  function openCard(k) { if (narrow() && !pip && !(history.state && history.state.c)) history.pushState({ c: 1 }, ''); pick(k); }
  function back() { if (!pip && history.state && history.state.c) history.back(); else pick(null); }
  window.addEventListener('popstate', function () { if (narrow()) pick(null); });
  function fit(ta) { if (window.CSS && CSS.supports('field-sizing', 'content')) return; ta.style.height = 'auto'; if (ta.scrollHeight) ta.style.height = ta.scrollHeight + 3 + 'px'; }
  function pick(k) { Object.keys(cards).forEach(function (x) { var o = cards[x]; o.open = x === k; o.node.classList.toggle('open', o.open); o.row.setAttribute('aria-expanded', o.open ? 'true' : 'false'); if (o.open) { fit(o.ta); o.thr.scrollTop = o.thr.scrollHeight; } }); }
  function more(o, c) { o.at = c.last_guest_at; o.time.textContent = ago(c.last_guest_at); msgs(o, c); if (!o.lock) o.say('손님이 메시지를 더 보냈어요. 보내기 전에 확인해 주세요.', 'bad'); o.reset(); }

  async function msgs(o, c) {
    var r = await db.from('hostex_messages').select('id,sender,body,has_attachment,created_at').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(o.all ? 60 : 12);
    if (r.error) { o.box.textContent = ''; o.box.append(el('div', 'msg', c.last_message)); return; }
    var A = (r.data || []).filter(function (m) { return m.sender === 'guest' || m.sender === 'host'; }), S = [];
    if (o.all) S = A; else for (var i = 0; i < A.length && A[i].sender === 'guest'; i++) S.push(A[i]);
    S = S.slice().reverse(); o.box.textContent = '';
    for (var j = 0; j < S.length; j++) {
      var m = S[j], d = el('div', 'msg' + (m.sender === 'host' ? ' me' : ''), m.body || (m.has_attachment ? '[사진·첨부파일]' : '')); o.box.append(d);
      if (m.sender === 'guest' && m.body && !ko(m.body) && /[^\s\d\p{P}\p{S}]/u.test(m.body)) {
        var k = mem('ibtr:' + m.id); if (k) { d.append(el('small', '', k)); o.prev.textContent = k; }
        else (function (m, d) { tr(m.body, 'KO').then(function (x) { mem('ibtr:' + m.id, x.text); d.append(el('small', '', x.text)); o.prev.textContent = x.text; o.thr.scrollTop = o.thr.scrollHeight; if (x.detected) mem('iblang:' + c.id, x.detected); }).catch(function () {}); })(m, d);
      }
    }
    var g = A.filter(function (m) { return m.sender === 'guest' && m.body; })[0]; if (g && ko(g.body)) mem('iblang:' + c.id, 'KO');
    o.foreign = !!(g && !ko(g.body)); o.thr.scrollTop = o.thr.scrollHeight;
  }

  function card(c) {
    var o = { at: c.last_guest_at, node: el('div', 'card'), all: false }, can = SEND.indexOf(c.channel_type) >= 0, sure = false, out = null, rid = null, orig = null;
    var ch = CH[c.channel_type] || c.channel_type || '', room = c.room_number ? c.room_number + '호' : '객실 미정', nights = c.checkin_date ? Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5) : 0;
    o.node.dataset.ch = String(c.channel_type || '').replace(/[^a-z]/g, '');
    o.row = btn('', 'row', function () { openCard(c.id); }); o.row.setAttribute('aria-label', ch + ' ' + room + ' 대화 열기'); o.time = el('time', '', ago(c.last_guest_at)); o.prev = el('span', 'prev', c.last_message); o.tag = el('span', 'tag', '준비 중');
    var t1 = el('span', 'l1'), t2 = el('span', 'l2'); t1.append(el('b', '', ch), o.time); t2.append(o.prev, o.tag); var tx = el('span', 'tx'); tx.append(t1, t2); o.row.append(el('span', 'rm', c.room_number || '?'), tx);
    o.in = el('div', 'in'); o.thr = el('div', 'thr'); var hd = el('div', 'hd'); var bk = btn('', 'bk', back); bk.setAttribute('aria-label', '목록으로'); hd.append(bk, el('h2', '', room), el('p', 's', ch + (nights ? ' · ' + md(c.checkin_date) + ' ~ ' + md(c.checkout_date) + ' · ' + nights + '박' : '')));
    var ex = btn('이전 대화 보기', 'link', function () { o.all = !o.all; ex.textContent = o.all ? '최근 것만 보기' : '이전 대화 보기'; msgs(o, c); });
    o.box = el('div'); var q = el('p', 's', '답장을 준비하는 중'), ta = o.ta = el('textarea'), basis = el('p', 's'), pv = el('div', 'pv'), a = el('div', 'a'), st = el('p', 'st'); pv.hidden = true; st.setAttribute('role', 'status'); ta.maxLength = 2000; ta.setAttribute('aria-label', '답장'); ta.placeholder = '답장을 쓰세요';
    o.say = function (x, k) { st.className = 'st ' + (k || ''); st.textContent = x || ''; };
    var send = btn('보내기', 'pri', go), redo = btn('다시 써줘', '', async function () { redo.disabled = true; var r = await db.from('team_requests').insert({ team: 'cs', conversation_id: c.id, body: '답장 초안을 다시 써 주세요' }); o.say(r.error ? '요청하지 못했어요. 다시 해 주세요.' : '응대팀이 다음에 일할 때 새로 써요. 급하면 직접 고쳐서 보내세요.', r.error ? 'bad' : ''); if (r.error) redo.disabled = false; else if (tab === 'cs') reqs('cs'); }),
      done = btn('답장 안 함', '', async function () { done.disabled = true; var r = await db.from('hostex_conversations').update({ done_at: new Date().toISOString() }).eq('id', c.id); if (r.error) { done.disabled = false; o.say('저장하지 못했어요. 다시 해 주세요.', 'bad'); return; } o.node.remove(); delete cards[c.id]; load(); });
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
        orig = t; sure = true; send.textContent = '정말 보내기'; o.say('손님께 바로 가요. 보낸 뒤에는 취소할 수 없어요.'); return;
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
    function ok() { o.sent = true; send.textContent = '보냈어요'; pv.hidden = true; o.say('손님께 보냈어요.', 'good'); setTimeout(function () { o.node.remove(); delete cards[c.id]; load(); }, 6000); }
    async function watch() {
      for (var i = 0; i < 60; i++) {
        await new Promise(function (z) { setTimeout(z, 5000); });
        var r = await db.from('hostex_outbox').select('status,error').eq('id', rid).maybeSingle(); if (r.error || !r.data || r.data.status === 'queued' || r.data.status === 'sending') continue;
        if (r.data.status === 'sent') return ok(); rid = null;
        if (r.data.status === 'failed') return fail('아고다로 보내지 못했어요. 다시 해 주세요.'); break;
      }
      o.sent = true; send.textContent = '보내기'; o.say('나갔는지 아직 확인되지 않았어요. 다시 보내지 말고 어드민 상담 탭에서 확인해 주세요.', 'bad');
    }
    o.box.className = 'box'; q.className = 'q'; basis.className = 'why'; redo.className = done.className = 'txt'; var cp = el('div', 'cp');
    a.append(send, redo, done); hd.append(ex); o.thr.append(o.box); o.in.append(hd, o.thr, cp); o.node.append(o.row, o.in); cp.append(q);
    if (can) cp.append(ta, basis, pv, st, a); else { q.textContent = '이 채널은 여기서 답장할 수 없어요. 호스텍스에서 보내 주세요.'; o.tag.textContent = '호스텍스에서'; a.textContent = ''; a.append(done); cp.append(st, a); }
    (async function () {
      await msgs(o, c); if (!can) return;
      var w = await db.from('team_drafts').select('for_guest_at,draft,basis').eq('conversation_id', c.id).maybeSingle(), d = null, b = '';
      if (!w.error && w.data && Date.parse(w.data.for_guest_at) === Date.parse(c.last_guest_at)) { d = w.data.draft; b = w.data.basis || ''; }
      else {
        var f = await db.rpc('owner_faq_draft', { p_conv: c.id }), y = f.data;
        if (!f.error && y) { d = y.draft; b = (y.cats || []).length ? '저장된 답변에서 가져옴: ' + y.cats.join(', ') : ''; if ((y.asks || []).length) { b += (b ? '\n' : '') + '직접 확인할 것: ' + y.asks.join(', '); if (d) b += '. 초안에는 이 내용이 없어요.'; } }
      }
      q.textContent = d ? '이렇게 보낼까요?' : '저장된 답변이 없어요. 직접 쓰거나 응대팀에 맡기세요.'; if (!d) redo.textContent = '초안 써줘'; o.tag.textContent = d ? '답장 준비됨' : '직접 쓰기'; o.tag.className = 'tag' + (d ? ' ok' : '');
      basis.textContent = b; if (d && !ta.dataset.mine) { ta.value = d; fit(ta); }
    })();
    return o;
  }

  // 휴대폰 자판이 올라오면 보이는 높이에 맞춘다 (보내기 버튼이 자판에 가리지 않게)
  var vv = window.visualViewport; if (vv) { var vh = function () { document.documentElement.style.setProperty('--vh', vv.height + 'px'); if (narrow() && vv.scale === 1) window.scrollTo(0, 0); }; vv.addEventListener('resize', vh); vh(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && tabs.cs) load(); });
  boot();
})();
