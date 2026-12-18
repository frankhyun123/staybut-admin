/* [2026-12-18] 상담 탭 — 호스텍스 메시지 받아보기 + 부킹·에어비앤비 답장 (hostex-send, 두 번 눌러야 보냄)
   - 서버(hostex-messages, 1분마다)가 부킹·에어비앤비·아고다·익스피디아 메시지를 모아 저장한다. 이름·전화·이메일·비밀번호는 저장 전에 가려진다.
   - 답장은 부킹닷컴·에어비앤비만. 아고다는 메일. 보낸 메시지는 되돌릴 수 없다.
   - 손님 글은 모두 textContent 로 넣는다 (HTML 로 넣지 않는다). */
(function () {
  'use strict';
  var nav = document.querySelector('.nav-item[data-view="inbox"]'), box = document.getElementById('view-inbox');
  if (!nav || !box || typeof db === 'undefined') return;
  var CH = { 'airbnb': ['에어비앤비', '#ff5a5f'], 'booking.com': ['부킹닷컴', '#003b95'], 'agoda': ['아고다', '#7c3aed'], 'expedia': ['익스피디아', '#d97706'] };
  var L = [], cur = null, filt = 'need', picked = false, timer = null, SEND = ['airbnb', 'booking.com'];
  var ERRS = { blocked: '링크·전화번호·이메일·메신저 아이디는 채널 규정상 보낼 수 없습니다. 빼고 다시 보내주세요.', too_fast: '너무 빨리 여러 번 보냈습니다. 1분 뒤 다시 해주세요.', too_long: '2,000자 이하로 줄여주세요.', locked: '보낼 권한이 없는 계정입니다.', channel: '이 채널은 여기서 보낼 수 없습니다.', failed: '호스텍스가 메시지를 받지 않았습니다. Hostex에서 보내주세요.', token_missing: '호스텍스 연결 설정이 없습니다.' };
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }

  var css = '#view-inbox{word-break:keep-all}' +
    '.ib-h{display:flex;align-items:flex-end;gap:12px;margin-bottom:14px}.ib-h .page-title{margin:0}.ib-h p{font-size:13px;color:var(--text-muted)}.ib-h button{margin-left:auto}' +
    '.ib{display:grid;grid-template-columns:340px minmax(0,1fr);border:1px solid var(--border);border-radius:16px;background:var(--surface);overflow:hidden;height:calc(100vh - 190px);min-height:480px}' +
    '.ib-l{border-right:1px solid var(--border);display:flex;flex-direction:column;min-height:0}' +
    '.ib-f{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid var(--border)}' +
    '.ib-f button{border:0;border-bottom:3px solid transparent;background:none;color:var(--text-muted);padding:12px 4px 9px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}.ib-f button b{display:block;font-size:20px;font-weight:800;color:var(--text);line-height:1.2}.ib-f button.on{color:var(--text);border-bottom-color:var(--text)}.ib-f button.hot b{color:#dc2626}' +
    '.ib-list{overflow:auto;flex:1}' +
    '.ib-sec{font-size:12px;font-weight:800;color:var(--text-muted);padding:12px 14px 6px;background:var(--surface-soft);border-bottom:1px solid var(--border)}' +
    '.ib-i{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--border);background:none;color:var(--text);padding:13px 14px;cursor:pointer;font:inherit}' +
    '.ib-i:hover{background:var(--surface-soft)}.ib-i.on{background:var(--surface-soft);box-shadow:inset 3px 0 0 var(--text)}' +
    '.ib-t{display:flex;align-items:center;gap:8px}.ib-t b{font-size:17px;font-weight:800}.ib-t time{margin-left:auto;font-size:12px;color:var(--text-muted)}' +
    '.ib-p{font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:var(--surface-soft);color:var(--text-muted)}.ib-p.need{background:#fee2e2;color:#b91c1c}.ib-p.x{text-decoration:line-through}' +
    '.ib-k{font-size:13px;color:var(--text);margin-top:4px;display:flex;align-items:center;gap:6px}.ib-k em{font-style:normal;font-weight:800}.ib-k i{width:8px;height:8px;border-radius:50%;flex:none}' +
    '.ib-c{font-size:10.5px;font-weight:800;color:#fff;border-radius:5px;padding:1px 6px}' +
    '.ib-d{width:8px;height:8px;border-radius:50%;background:#dc2626;flex:none}' +
    '.ib-s{font-size:13px;color:var(--text-muted);margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ib-i.new .ib-s{color:var(--text);font-weight:600}' +
    '.ib-r{display:flex;flex-direction:column;min-width:0;min-height:0}' +
    '.ib-rh{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--border)}.ib-rh b{font-size:15px}.ib-rh span{font-size:12.5px;color:var(--text-muted)}' +
    '.ib-back{display:none;border:0;background:none;font-size:22px;line-height:1;padding:0 6px 0 0;color:var(--text);cursor:pointer}' +
    '.ib-m{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:8px;background:var(--surface-soft)}' +
    '.ib-b{max-width:72%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.ib-b.guest{align-self:flex-start;background:var(--surface);border:1px solid var(--border);border-bottom-left-radius:4px}' +
    '.ib-b.host{align-self:flex-end;background:var(--text);color:var(--surface);border-bottom-right-radius:4px}' +
    '.ib-b.system{align-self:center;background:none;color:var(--text-muted);font-size:12px;max-width:90%;text-align:center}' +
    '.ib-b small{display:block;font-size:11px;opacity:.6;margin-top:3px}' +
    '.ib-day{align-self:center;font-size:11.5px;color:var(--text-muted);font-weight:700;margin:6px 0}' +
    '.ib-w{border-top:1px solid var(--border);padding:12px 16px;display:flex;gap:8px;align-items:center}' +
    '.ib-w textarea{flex:1;resize:none;height:44px;border:1px solid var(--border);border-radius:10px;padding:10px 12px;font:inherit;font-size:14px;background:var(--surface-soft);color:var(--text-muted)}' +
    '.ib-w button{border:0;border-radius:10px;padding:0 16px;height:44px;font-weight:700;background:var(--border);color:var(--text-muted);white-space:nowrap}' +
    '.ib-w.on textarea{background:var(--surface);color:var(--text);height:64px}.ib-w.on button{background:var(--text);color:var(--surface);cursor:pointer}.ib-w.on button:disabled{opacity:.5}' +
    '.ib-wm{font-size:12.5px;color:var(--text-muted);padding:0 16px 10px;min-height:0}.ib-wm:empty{display:none}.ib-wm.up{color:#dc2626;font-weight:600}.ib-wm.good{color:#16a34a;font-weight:600}' +
    '.ib-e{margin:auto;color:var(--text-muted);font-size:14px;text-align:center;padding:30px}' +
    '@media(max-width:768px){.ib{grid-template-columns:1fr;height:calc(100vh - 210px)}.ib.open .ib-l{display:none}.ib:not(.open) .ib-r{display:none}.ib-back{display:block}.ib-b{max-width:86%}}';
  var st = document.createElement('style'); st.textContent = css; document.head.append(st);

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ago(s) { var m = Math.round((Date.now() - Date.parse(s)) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function md(s) { if (!s) return ''; var p = String(s).slice(5, 10).split('-'); return +p[0] + '/' + +p[1]; }
  function kst(s) { return new Date(Date.parse(s) + 9 * 36e5).toISOString(); }
  function hm(s) { var t = kst(s), h = +t.slice(11, 13); return (h < 12 ? '오전 ' : '오후 ') + ((h + 11) % 12 + 1) + ':' + t.slice(14, 16); }
  function unread(c) { return c.last_guest_at && (!c.staff_read_at || Date.parse(c.last_guest_at) > Date.parse(c.staff_read_at)); }
  function chip(c) { var k = CH[c.channel_type] || [c.channel_type || '기타', '#6b7280'], s = el('span', 'ib-c', k[0]); s.style.background = k[1]; return s; }

  var head = el('div', 'ib-h'), sub = el('p', '', ''), rf = el('button', 'btn btn-secondary', '새로고침');
  var tt = el('div'); tt.append(el('div', 'page-title', '상담'), sub); head.append(tt, rf);
  var wrap = el('div', 'ib'), left = el('div', 'ib-l'), fl = el('div', 'ib-f'), list = el('div', 'ib-list'), right = el('div', 'ib-r');
  var TABS = [['need', '답장할 것'], ['soon', '묵을 손님'], ['past', '지난 대화']], tabBtn = {};
  TABS.forEach(function (x) {
    var b = el('button'); b.type = 'button'; tabBtn[x[0]] = b; b.dataset.k = x[0];
    b.addEventListener('click', function () { filt = x[0]; picked = true; paint(); }); fl.append(b);
  });
  left.append(fl, list); right.append(el('p', 'ib-e', '왼쪽에서 대화를 고르세요.')); wrap.append(left, right); box.append(head, wrap);
  rf.addEventListener('click', function () { load(); });

  var WD = '일월화수목금토';
  function today() { return kst(new Date().toISOString()).slice(0, 10); }
  function dd(d) { return Math.round((Date.parse(d) - Date.parse(today())) / 864e5); }
  function wd(d) { return md(d) + '(' + WD[new Date(d + 'T00:00:00Z').getUTCDay()] + ')'; }
  function gone(c) { return /cancel|취소/i.test(c.last_message || '') && c.last_sender !== 'guest'; }
  function kind(c) {
    if (c.last_sender === 'guest' && !gone(c)) return 'need';
    if (gone(c) || (c.checkout_date && dd(c.checkout_date) < 0)) return 'past';
    return 'soon';
  }
  function when(c) {
    if (!c.checkin_date) return '날짜 없음';
    var i = dd(c.checkin_date), o = dd(c.checkout_date), n = Math.max(1, Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5));
    var tag = o < 0 ? '퇴실함' : i > 0 ? (i === 1 ? '내일 체크인' : i + '일 뒤 체크인') : i === 0 ? '오늘 체크인' : o === 0 ? '오늘 체크아웃' : '투숙 중';
    return [tag, wd(c.checkin_date) + ' · ' + n + '박'];
  }
  function row(c) {
    var k = kind(c), b = el('button', 'ib-i' + (unread(c) ? ' new' : '') + (cur && cur.id === c.id ? ' on' : '')); b.type = 'button';
    var t = el('div', 'ib-t'); if (unread(c)) t.append(el('i', 'ib-d'));
    t.append(el('b', '', c.room_number ? c.room_number + '호' : '객실 미정'),
      el('span', 'ib-p' + (k === 'need' ? ' need' : gone(c) ? ' x' : ''), k === 'need' ? '답장 필요' : gone(c) ? '취소됨' : '답장함'),
      el('time', '', k === 'need' && c.last_guest_at ? ago(c.last_guest_at).replace(' 전', '째 기다림') : c.last_message_at ? ago(c.last_message_at) : ''));
    var w = when(c), kk = el('div', 'ib-k'), ch = CH[c.channel_type] || [c.channel_type || '기타', '#6b7280'], dot = el('i'); dot.style.background = ch[1];
    if (typeof w === 'string') kk.append(dot, el('span', '', w + ' · ' + ch[0]));
    else kk.append(dot, el('em', '', w[0]), el('span', '', w[1] + ' · ' + ch[0]));
    b.append(t, kk, el('div', 'ib-s', (c.last_sender === 'host' ? '내가 보냄: ' : c.last_sender === 'guest' ? '손님: ' : '') + (c.last_message || '')));
    b.addEventListener('click', function () { open(c); });
    return b;
  }
  function paint() {
    var g = { need: [], soon: [], past: [] };
    L.forEach(function (c) { g[kind(c)].push(c); });
    if (!picked && !g.need.length && filt === 'need') filt = 'soon';
    TABS.forEach(function (x) { var b = tabBtn[x[0]]; b.textContent = ''; b.append(el('b', '', String(g[x[0]].length)), document.createTextNode(x[1])); b.classList.toggle('on', filt === x[0]); b.classList.toggle('hot', x[0] === 'need' && g.need.length > 0); });
    list.textContent = '';
    var a = g[filt];
    if (filt === 'need') a.sort(function (x, y) { return Date.parse(x.last_guest_at || x.last_message_at) - Date.parse(y.last_guest_at || y.last_message_at); });
    if (filt === 'soon') a.sort(function (x, y) { return String(x.checkin_date || '9').localeCompare(String(y.checkin_date || '9')); });
    if (!a.length) { list.append(el('p', 'ib-e', filt === 'need' ? '답장할 메시지가 없습니다. 👍' : '대화가 없습니다.')); return; }
    if (filt === 'soon') {
      var now = a.filter(function (c) { return c.checkin_date && dd(c.checkin_date) <= 7; }), later = a.filter(function (c) { return now.indexOf(c) < 0; });
      if (now.length) { list.append(el('div', 'ib-sec', '이번 주 (7일 안)')); now.forEach(function (c) { list.append(row(c)); }); }
      if (later.length) { list.append(el('div', 'ib-sec', '그 뒤')); later.forEach(function (c) { list.append(row(c)); }); }
    } else a.forEach(function (c) { list.append(row(c)); });
  }

  async function load() {
    var r = await db.from('hostex_conversations').select('id,channel_type,reservation_code,room_number,checkin_date,checkout_date,last_message_at,last_message,last_sender,last_guest_at,staff_read_at').order('last_message_at', { ascending: false }).limit(200);
    if (r.error) { list.textContent = ''; list.append(el('p', 'ib-e', '대화를 불러오지 못했습니다. 상담 권한이 있는 계정인지 확인해 주세요.')); return; }
    L = r.data || []; var n = L.filter(unread).length, need = L.filter(function (c) { return c.last_sender === 'guest'; }).length;
    sub.textContent = '부킹닷컴 · 에어비앤비 · 아고다 · 익스피디아 손님 메시지를 1분마다 가져옵니다.' + (need ? ' 답장할 메시지 ' + need + '개' : '');
    paint(); badge(n);
    if (cur) { var c = L.filter(function (x) { return x.id === cur.id; })[0]; if (c && c.last_message_at !== cur.last_message_at) open(c, true); }
  }

  async function open(c, keep) {
    cur = c; wrap.classList.add('open'); paint();
    right.textContent = '';
    var h = el('div', 'ib-rh'), bk = el('button', 'ib-back', '‹'); bk.type = 'button'; bk.setAttribute('aria-label', '목록으로');
    bk.addEventListener('click', function () { wrap.classList.remove('open'); cur = null; paint(); });
    h.append(bk, chip(c), el('b', '', c.room_number ? c.room_number + '호' : '객실 미정'), el('span', '', (c.checkin_date ? wd(c.checkin_date) + ' ~ ' + wd(c.checkout_date) : '') + (c.reservation_code ? ' · 예약번호 ' + c.reservation_code : '')));
    var m = el('div', 'ib-m'); m.append(el('p', 'ib-e', '불러오는 중…'));
    var w = el('div', 'ib-w'), ta = el('textarea'), sb = el('button', '', '보내기'), wm = el('p', 'ib-wm'); sb.type = 'button'; wm.setAttribute('role', 'status');
    var can = SEND.indexOf(c.channel_type) >= 0;
    if (!can) { ta.disabled = sb.disabled = true; ta.placeholder = c.channel_type === 'agoda' ? '아고다는 메일로 답장합니다 (다음 단계에서 연결)' : '이 채널은 아직 여기서 보낼 수 없습니다. Hostex에서 보내주세요.'; }
    else { ta.placeholder = '답장을 쓰세요. 링크·전화번호·이메일은 채널 규정상 보낼 수 없습니다.'; ta.maxLength = 2000; w.classList.add('on'); }
    var sure = false, busy = false, rid = null;
    ta.addEventListener('input', function () { if (sure) { sure = false; sb.textContent = '보내기'; wm.textContent = ''; } rid = null; });
    sb.addEventListener('click', async function () {
      if (!can || busy) return; var t = ta.value.trim();
      if (!t) { wm.className = 'ib-wm up'; wm.textContent = '보낼 내용을 쓰세요.'; ta.focus(); return; }
      if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|io|me|co|org|ly|gl)\b|[\w.+-]+@[\w-]+\.[\w.-]+|01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}|\+\d[\d\s().-]{7,17}\d|카카오톡|카톡|kakao|whatsapp|wechat|telegram)/i.test(t)) { wm.className = 'ib-wm up'; wm.textContent = ERRS.blocked; return; }
      if (!sure) { sure = true; sb.textContent = '정말 보내기'; wm.className = 'ib-wm'; wm.textContent = (CH[c.channel_type] || [''])[0] + ' 손님에게 바로 갑니다. 보낸 뒤에는 취소할 수 없습니다.'; return; }
      busy = true; sb.disabled = ta.disabled = true; sb.textContent = '보내는 중'; rid = rid || uid();
      var x = null, q;
      try { q = await db.functions.invoke('hostex-send', { body: { id: rid, conversation_id: c.id, message: t } }); x = q.data; if (q.error) x = q.error.context && q.error.context.json ? await q.error.context.json().catch(function () { return null; }) : null; } catch (e) { x = null; }
      busy = false; sure = false; sb.disabled = ta.disabled = false; sb.textContent = '보내기';
      var st = x && (x.status || (x.dup ? x.status : null));
      if (st === 'sent') {
        wm.className = 'ib-wm good'; wm.textContent = '보냈습니다. 1분 안에 대화에 반영됩니다.'; ta.value = ''; rid = null;
        var bb = el('div', 'ib-b host', t); bb.append(el('small', '', '보냄 · 방금')); m.append(bb); m.scrollTop = m.scrollHeight;
        c.last_sender = 'host'; c.last_message = t.slice(0, 120); paint();
      } else {
        wm.className = 'ib-wm up';
        wm.textContent = !x ? '결과를 확인하지 못했습니다. 다시 누르기 전에 Hostex에서 보내졌는지 먼저 확인하세요.' : x.status === 'unknown' ? '호스텍스 응답이 없었습니다. 보내졌을 수 있으니 Hostex에서 먼저 확인하세요.' : ERRS[x.error] || ERRS[x.status] || '보내지 못했습니다. 잠시 뒤 다시 해주세요.';
        if (x && (x.status === 'failed' || x.error)) rid = null;
      }
    });
    w.append(ta, sb);
    right.append(h, m, w, wm);
    var r = await db.from('hostex_messages').select('id,sender,body,has_attachment,created_at').eq('conversation_id', c.id).order('created_at', { ascending: true }).limit(500);
    if (cur !== c) return; m.textContent = '';
    if (r.error) { m.append(el('p', 'ib-e', '메시지를 불러오지 못했습니다.')); return; }
    var last = '';
    (r.data || []).forEach(function (x) {
      var d = kst(x.created_at).slice(0, 10); if (d !== last) { last = d; m.append(el('div', 'ib-day', md(d))); }
      var b = el('div', 'ib-b ' + (x.sender === 'guest' || x.sender === 'host' ? x.sender : 'system'), x.body || (x.has_attachment ? '[첨부파일]' : ''));
      b.append(el('small', '', (x.sender === 'host' ? '보냄 · ' : '') + hm(x.created_at))); m.append(b);
    });
    if (!(r.data || []).length) m.append(el('p', 'ib-e', '저장된 메시지가 없습니다.'));
    m.scrollTop = m.scrollHeight;
    if (unread(c)) { var now = new Date().toISOString(); c.staff_read_at = now; db.from('hostex_conversations').update({ staff_read_at: now }).eq('id', c.id).then(function () {}); paint(); badge(L.filter(unread).length); }
  }

  function badge(n) { var e = document.getElementById('chat-tab-badge'); if (!e) return; if (n > 0) { e.textContent = n > 99 ? '99+' : n; e.style.display = 'inline-block'; } else e.style.display = 'none'; }
  window.__inboxBadge = async function () { var r = await db.from('hostex_conversations').select('last_guest_at,staff_read_at'); if (!r.error) badge((r.data || []).filter(unread).length); };

  nav.addEventListener('click', function () { load(); clearInterval(timer); timer = setInterval(function () { if (box.style.display !== 'none' && !document.hidden) load(); }, 60000); });
  if (box.style.display === 'block') nav.click();
})();
