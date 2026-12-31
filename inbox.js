/* [2026-12-24] 탭은 숫자 없이 안 읽음·읽음 두 개. 읽음은 오늘 체크아웃·오늘 체크인·투숙 중·내일 체크인·이후·지난 대화 순서로 나누고 20개씩 보여준다. */
/* [2026-12-22] 상담 탭 — 호스텍스 메시지 받아보기 + 부킹·에어비앤비·아고다 답장 (hostex-send, 두 번 눌러야 보냄)
   - 서버(hostex-messages, 1분마다)가 부킹·에어비앤비·아고다·익스피디아 메시지를 모아 저장한다. 이름·전화·이메일·비밀번호는 저장 전에 가려진다.
   - 아고다 답장은 대기함(hostex_outbox)에 들어가 1분 안에 메일로 회신된다. 손님이 먼저 메시지를 보낸 예약만. 보낸 메시지는 되돌릴 수 없다.
   - 손님 글은 모두 textContent 로 넣는다 (HTML 로 넣지 않는다). */
(function () {
  'use strict';
  var nav = document.querySelector('.nav-item[data-view="inbox"]'), box = document.getElementById('view-inbox');
  if (!nav || !box || typeof db === 'undefined') return;
  var CH = { 'airbnb': ['에어비앤비', '#ff385c', 'A'], 'booking.com': ['부킹닷컴', '#003b95', 'B.'], 'agoda': ['아고다', '#5f2eea', 'a'], 'expedia': ['익스피디아', '#f5b301', 'E'] };
  var L = [], cur = null, filt = 'need', picked = false, word = '', more = 20, timer = null, SEND = ['airbnb', 'booking.com', 'agoda'], OB = {};
  var ERRS = { blocked: '링크와 메신저 아이디(카카오톡 등)는 안전을 위해 막아 두었습니다. 빼고 다시 보내주세요.', too_fast: '너무 빨리 여러 번 보냈습니다. 1분 뒤 다시 해주세요.', too_long: '2,000자 이하로 줄여주세요.', locked: '보낼 권한이 없는 계정입니다.', channel: '이 채널은 여기서 보낼 수 없습니다.', failed: '호스텍스가 메시지를 받지 않았습니다. Hostex에서 보내주세요.', token_missing: '호스텍스 연결 설정이 없습니다.', no_address: '손님이 먼저 메시지를 보낸 아고다 예약만 답장할 수 있습니다.' };
  // 아고다 답장 상태: 최근 24시간, 대화마다 마지막 것 하나. wait = 보내는 중, bad = 못 보냄
  async function loadOb() {
    var r = await db.from('hostex_outbox').select('id,conversation_id,status,error,created_at').gte('created_at', new Date(Date.now() - 864e5).toISOString()).order('created_at', { ascending: true }).limit(500);
    if (r.error) return; var n = {};
    (r.data || []).forEach(function (o) { n[o.conversation_id] = o; }); OB = n;
  }
  function obState(c) {
    var o = c.channel_type === 'agoda' ? OB[c.id] : null; if (!o) return null;
    if (o.status === 'queued' || o.status === 'sending') return Date.now() - Date.parse(o.created_at) < 180000 ? { wait: true } : { wait: true, slow: true, msg: o.status === 'queued' ? '답장이 아직 나가지 않았습니다. 15분 안에 못 나가면 자동으로 취소됩니다.' : '답장 결과를 확인하는 중입니다. 다시 보내지 마세요.' };
    if (o.status === 'failed') return { bad: true, msg: o.error === 'no_address' ? '답장을 못 보냈습니다. 이 예약의 아고다 메일을 찾지 못했습니다.' : o.error === 'expired' ? '답장을 못 보냈습니다. 메일 발송이 멈춰 있어 취소했습니다.' : '답장을 못 보냈습니다. 다시 보내주세요.' };
    if (o.status === 'unknown') return { bad: true, msg: '답장이 나갔는지 확인되지 않습니다. 다시 보내기 전에 성수 메일의 보낸편지함을 확인하세요.' };
    return null;
  }
  /* 서버(hostex-send)와 같은 규칙: 전화번호·이메일은 되고 링크·메신저 아이디는 안 된다 */
  // "Booking.com" 같은 예약 사이트 이름은 점 때문에 링크로 걸린다. 이름만 남긴다. 주소(뒤에 / 나 다른 글자가 붙은 것)는 그대로 두어 막힌다
  function brand(t) { return String(t || '').replace(/(^|[^\w.@\/:-])(booking|airbnb|agoda|expedia)\.com(?![\w\/:?#@-]|\.\w)/gi, function (m, a, n) { return a + n[0].toUpperCase() + n.slice(1).toLowerCase(); }); }
  function hasLink(t) { t = String(t || '').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+(?![\w\/-]|\.\w)/g, ' '); return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|io|me|co|org|ly|gl)\b|카카오톡|카톡|kakao|whatsapp|wechat|line\s*id|telegram)/i.test(t); }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }

  var css = '#view-inbox{word-break:keep-all}' +
    '.ib-h{display:flex;align-items:flex-end;gap:12px;margin-bottom:14px}.ib-h .page-title{margin:0}.ib-h p{font-size:13px;color:var(--text-muted)}.ib-h p{margin-top:2px}' +
    '.ib-mn{position:relative;margin-left:auto;flex:none}.ib-mn>button{width:40px;height:40px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);cursor:pointer;display:grid;place-items:center;padding:0}.ib-mn>button:hover,.ib-mn>button[aria-expanded=true]{background:var(--surface-soft)}' +
    '.ib-mp{position:absolute;right:0;top:46px;z-index:30;min-width:190px;padding:6px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:0 8px 24px rgba(0,0,0,.14)}.ib-mp[hidden]{display:none}.ib-mp button{display:block;width:100%;text-align:left;border:0;border-radius:8px;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:600;padding:11px 12px;cursor:pointer;white-space:nowrap}.ib-mp button:hover{background:var(--surface-soft)}' +
    '.ib{display:grid;grid-template-columns:340px minmax(0,1fr);border:1px solid var(--border);border-radius:16px;background:var(--surface);overflow:hidden;height:calc(100vh - 190px);min-height:480px}' +
    '.ib-l{border-right:1px solid var(--border);display:flex;flex-direction:column;min-height:0}' +
    '.ib-f{display:grid;grid-template-columns:repeat(2,1fr);border-bottom:1px solid var(--border)}' +
    '.ib-f button{border:0;border-bottom:3px solid transparent;background:none;color:var(--text-muted);padding:15px 4px 12px;font:inherit;font-size:14.5px;font-weight:700;cursor:pointer}.ib-f button.on{color:var(--text);border-bottom-color:var(--text)}' +
    '.ib-q{padding:10px 14px;border-bottom:1px solid var(--border)}.ib-q input{width:100%;box-sizing:border-box;height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;font:inherit;font-size:16px;background:var(--surface-soft);color:var(--text)}.ib-q input::placeholder{font-size:14px;color:var(--text-muted)}' +
    '.ib-list{overflow:auto;flex:1}' +
    '.ib-sec{font-size:12px;font-weight:800;color:var(--text-muted);padding:12px 14px 6px;background:var(--surface-soft);border-bottom:1px solid var(--border)}' +
    '.ib-i{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--border);background:none;color:var(--text);padding:13px 14px;cursor:pointer;font:inherit}' +
    '.ib-i:hover{background:var(--surface-soft)}.ib-i.on{background:var(--surface-soft);box-shadow:inset 3px 0 0 var(--text)}' +
    '.ib-gh{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:9px;padding:13px 14px 11px;background:var(--surface-soft);border-bottom:1px solid var(--border);font-size:15px;font-weight:800;color:var(--text)}.ib-gh:before{content:"";width:5px;height:18px;border-radius:3px;background:var(--gc);flex:none}.ib-i+.ib-gh{border-top:6px solid var(--border)}' +
    '.ib-t{display:flex;align-items:center;gap:8px}.ib-t b{font-size:17px;font-weight:800}.ib-t time{margin-left:auto;font-size:12px;color:var(--text-muted)}' +
    '.ib-p{font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:var(--surface-soft);color:var(--text-muted)}.ib-p.need{background:#fee2e2;color:#b91c1c}.ib-p.x{text-decoration:line-through}' +
    '.ib-k{font-size:13px;color:var(--text);margin-top:4px;display:flex;align-items:center;gap:6px}.ib-k em{font-style:normal;font-weight:800}.ib-k i{width:8px;height:8px;border-radius:50%;flex:none}' +
    '.ib-rh .ib-c{color:#fff;font-size:12px}.ib-c{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;color:#fff;border-radius:6px;padding:2px 7px 2px 3px;white-space:nowrap}.ib-c i{font-style:normal;display:inline-grid;place-items:center;min-width:16px;height:16px;border-radius:4px;background:rgba(255,255,255,.25);font-size:10.5px;padding:0 2px}' +
    '.ib-more{display:block;width:100%;border:0;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:700;padding:15px;cursor:pointer}.ib-more:hover{background:var(--surface-soft)}' +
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
    '.ib-tr{display:block;margin-top:6px;padding-top:6px;border-top:1px dashed var(--border);font-size:13.5px;color:var(--text)}.ib-tr:before{content:"번역 ";font-size:11px;font-weight:800;color:var(--text-muted)}.ib-b.host .ib-tr{border-color:rgba(255,255,255,.3);color:inherit}' +
    '.ib-tl{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--text-muted);padding:0 16px 8px;cursor:pointer}.ib-tl:empty{display:none}' +
    '.ib-pv{margin:0 16px 10px;padding:10px 12px;border-radius:10px;background:var(--surface-soft);border:1px solid var(--border);font-size:13.5px;white-space:pre-wrap}.ib-pv b{display:block;font-size:11.5px;color:var(--text-muted);margin-bottom:4px}' +
    '.ib-note{border:1px solid var(--border);background:var(--surface);border-radius:12px;padding:12px 14px;margin:-4px 0 12px;font-size:13.5px;line-height:1.6}.ib-note:empty{display:none}.ib-note b{font-weight:800}' +
    '.ib-e{margin:auto;color:var(--text-muted);font-size:14px;text-align:center;padding:30px}' +
    '.ib-hs{position:relative;max-width:480px;margin:4px auto 16px;container-type:inline-size}.ib-hs img{display:block;width:100%;height:auto;border-radius:14px}' +
    '.ib-rm{position:absolute;border:0;background:transparent;border-radius:6px;padding:0 0 3% 6%;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;text-align:left;cursor:pointer;font:inherit;color:#151310}' +
    '.ib-rm:hover{background:rgba(43,39,34,.06)}.ib-rm.on{box-shadow:0 0 0 3px #2b2722}.ib-rm.empty{background:repeating-linear-gradient(135deg,transparent 0 8px,rgba(200,190,170,.28) 8px 16px)}' +
    '.ib-rm b,.ib-rm span{position:relative;z-index:1;text-shadow:0 0 4px #fff,0 0 4px #fff}.ib-rm b{font-size:clamp(13px,3.8cqw,21px);font-weight:800;line-height:1.1}.ib-rm span{font-size:clamp(9px,2cqw,12px);color:#6b645a}' +
    '.ib-lw{position:absolute;background:rgba(255,205,70,.72);mix-blend-mode:multiply;border-radius:2px}' +
    '.ib-bb{position:absolute;top:-10px;right:5%;z-index:2;width:min(190px,94%);background:#151310;color:#fff;border-radius:12px;padding:6px 9px 7px;font-size:clamp(10px,2.1cqw,12px);line-height:1.35;box-shadow:0 6px 16px rgba(0,0,0,.2);text-align:left}' +
    '.ib-bb:after{content:"";position:absolute;right:18px;top:100%;border:7px solid transparent;border-top-color:#151310}.ib-bb.need{background:#dc2626}.ib-bb.need:after{border-top-color:#dc2626}' +
    '.ib-bb .h{display:flex;align-items:center;gap:5px;font-weight:800;font-size:.92em;margin-bottom:1px}.ib-bb .h i{font-style:normal;display:inline-grid;place-items:center;min-width:15px;height:15px;border-radius:4px;font-size:9.5px;padding:0 3px;color:#fff}' +
    '.ib-bb .n{margin-left:auto;background:#fff;color:#dc2626;border-radius:999px;padding:0 6px;font-size:10px}.ib-bb .m{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ib-mb{position:absolute;border:0;background:transparent;cursor:pointer;border-radius:6px;padding:0}.ib-mb.on{box-shadow:0 0 0 3px #2b2722}' +
    '.ib-mb .c{position:absolute;top:-12px;left:-8px;background:#dc2626;color:#fff;border:2px solid #fff;border-radius:999px;font-size:12px;font-weight:800;min-width:24px;height:24px;display:grid;place-items:center;padding:0 5px}' +
    '.ib-mb .t{position:absolute;top:100%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:clamp(9px,2cqw,11.5px);font-weight:800;color:#151310}' +
    '.ib-mf{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;padding:9px 14px;background:#fff7ed;border-bottom:1px solid var(--border)}.ib-mf button{margin-left:auto;border:0;background:none;color:var(--text-muted);font:inherit;font-size:12px;cursor:pointer;text-decoration:underline}' +
    '@container (max-width:420px){.ib-bb .m{display:none}.ib-bb{width:auto;max-width:94%;top:-12px;padding:4px 7px}.ib-bb .h{margin:0}}' +
    '@media(max-width:768px){.ib-h>div:first-child{flex:1;min-width:0}.ib{grid-template-columns:1fr;height:calc(100vh - 210px)}.ib.open .ib-l{display:none}.ib:not(.open) .ib-r{display:none}.ib-back{display:block}.ib-b{max-width:86%}}';
  var st = document.createElement('style'); st.textContent = css; document.head.append(st);

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ago(s) { var m = Math.round((Date.now() - Date.parse(s)) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function md(s) { if (!s) return ''; var p = String(s).slice(5, 10).split('-'); return +p[0] + '/' + +p[1]; }
  function kst(s) { return new Date(Date.parse(s) + 9 * 36e5).toISOString(); }
  function hm(s) { var t = kst(s), h = +t.slice(11, 13); return (h < 12 ? '오전 ' : '오후 ') + ((h + 11) % 12 + 1) + ':' + t.slice(14, 16); }
  function unread(c) { return c.last_guest_at && (!c.staff_read_at || Date.parse(c.last_guest_at) > Date.parse(c.staff_read_at)); }
  function chip(c) { var k = CH[c.channel_type] || [c.channel_type || '기타', '#6b7280', '·'], s = el('span', 'ib-c'), m = el('i', '', k[2]); s.style.background = k[1]; if (c.channel_type === 'expedia') s.style.color = '#1a1a1a'; s.append(m, document.createTextNode(k[0])); return s; }


  var head = el('div', 'ib-h'), sub = el('p', '', ''), rf = el('button', '', '새로고침'), bell = el('button', '', '🔔 휴대폰 알림 켜기'), note = el('div', 'ib-note');
  /* 자주 안 쓰는 버튼(알림·집 그림·새로고침)은 점 세 개 메뉴 하나에 모은다 */
  var mn = el('div', 'ib-mn'), mo = el('button'), mp = el('div', 'ib-mp'); mo.type = bell.type = rf.type = 'button'; mp.hidden = true;
  mo.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  mo.setAttribute('aria-label', '상담 설정'); mo.title = '상담 설정'; mo.setAttribute('aria-expanded', 'false');
  function menu(on) { mp.hidden = !on; mo.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  mo.addEventListener('click', function () { menu(mp.hidden); }); mp.addEventListener('click', function () { menu(false); });
  document.addEventListener('click', function (e) { if (!mp.hidden && !mn.contains(e.target)) menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mp.hidden) { menu(false); mo.focus(); } });
  mp.append(rf); // [2026-12-30] 알림은 팀 채팅에서만 켠다 mn.append(mo, mp);
  var tt = el('div'); tt.append(el('div', 'page-title', '상담'), sub); head.append(tt, mn);
  /* ── 집 화면: 지금 묵는·오늘 오는 손님 문의는 방 위 말풍선, 앞으로 올 손님 문의는 우편함 ── */
  var HR = [['301', [32.7, 26.7, 34.7, 20], [67.4, 20, 16.3, 33]], ['201', [11.1, 48.7, 38, 21], [18.3, 20.6, 14.9, 31]], ['202', [51, 48.7, 38, 21], [66.2, 20.6, 14.9, 31]],
    ['101', [11.1, 71.7, 27.3, 20.5], [25.4, 20.2, 20.7, 32]], ['102', [61.7, 71.7, 27.3, 20.5], [53.3, 20.2, 20.7, 32]]];
  var house = el('div', 'ib-hs'), hImg = el('img'); hImg.src = 'inbox-house.jpg?v=1'; hImg.alt = ''; house.append(hImg);
  var BK = [], mailOnly = false, mbox = el('button', 'ib-mb'); mbox.type = 'button'; mbox.title = '앞으로 올 손님 문의';
  mbox.style.cssText = 'left:56.4%;top:81.9%;width:8%;height:16.4%';
  mbox.addEventListener('click', function () { mailOnly = true; filt = 'need'; picked = true; word = qi.value = ''; paint(); });
  function pos(e, a) { e.style.left = a[0] + '%'; e.style.top = a[1] + '%'; e.style.width = a[2] + '%'; e.style.height = a[3] + '%'; }
  function here(c) { return !!(c.room_number && c.checkin_date && c.checkout_date && dd(c.checkin_date) <= 0 && dd(c.checkout_date) >= 0); }
  function isMail(c) { return !here(c) && !gone(c) && (wants(c) || unread(c)) && !(c.checkout_date && dd(c.checkout_date) < 0); }
  function todayMsg(c) { return c.last_sender === 'guest' && c.last_guest_at && kst(c.last_guest_at).slice(0, 10) === today(); }
  function paintHouse() {
    house.querySelectorAll('.ib-rm').forEach(function (x) { x.remove(); });
    HR.forEach(function (h) {
      var r = h[0], bs = BK.filter(function (b) { return b.room === r; });
      var cin = bs.filter(function (b) { return dd(b.checkin_date) === 0; })[0], stay = bs.filter(function (b) { return dd(b.checkin_date) < 0 && dd(b.checkout_date) > 0; })[0], cout = bs.filter(function (b) { return dd(b.checkout_date) === 0; })[0];
      var lit = !!(cin || stay), st = cin ? '오늘 체크인' : stay ? '투숙 중 · ~' + md(stay.checkout_date) : cout ? '오늘 체크아웃' : '오늘 빈 방';
      var cs = L.filter(function (c) { return c.room_number === r && here(c) && !gone(c); });
      var w = cs.filter(wants).sort(function (x, y) { return Date.parse(x.last_guest_at) - Date.parse(y.last_guest_at); }), t = cs.filter(function (c) { return todayMsg(c) && !handled(c); });
      var top = w[0] || t[0] || null, pick = top || cs[0] || null;
      var b = el('button', 'ib-rm' + (lit ? '' : cout ? '' : ' empty') + (cur && pick && cur.id === pick.id ? ' on' : '')); b.type = 'button'; pos(b, h[1]);
      if (lit) { var lw = el('i', 'ib-lw'); pos(lw, h[2]); b.append(lw); }
      b.append(el('b', '', r), el('span', '', st));
      if (top) {
        var k = CH[top.channel_type] || ['', '#6b7280', '·'], bb = el('div', 'ib-bb' + (wants(top) ? ' need' : '')), hd = el('div', 'h'), mk = el('i', '', k[2]);
        mk.style.background = k[1]; if (top.channel_type === 'expedia') mk.style.color = '#1a1a1a';
        hd.append(mk, document.createTextNode(wants(top) ? ago(top.last_guest_at).replace(' 전', '째 기다림') : '오늘 ' + hm(top.last_guest_at)));
        if (w.length > 1) hd.append(el('span', 'n', String(w.length)));
        bb.append(hd, el('div', 'm', '손님: ' + (top.last_message || ''))); b.append(bb);
      }
      b.addEventListener('click', function () { if (pick) { mailOnly = false; open(pick); } else say(r + '호는 지금 묵는 손님·오늘 오는 손님과의 대화가 없습니다.'); });
      house.append(b);
    });
    var n = L.filter(isMail).length; mbox.textContent = '';
    if (n) mbox.append(el('span', 'c', String(n)));
    mbox.append(el('span', 't', '입실 예정 문의')); mbox.classList.toggle('on', mailOnly); house.append(mbox);
  }
  async function loadBk() {
    var r = await db.from('bookings').select('checkin_date,checkout_date,booking_status,review_status,rooms(room_number)').lte('checkin_date', today()).gte('checkout_date', today()).limit(100);
    BK = (r.data || []).filter(function (b) { return b.booking_status !== 'cancelled' && b.review_status !== 'rejected' && b.rooms; }).map(function (b) { return { room: String(b.rooms.room_number), checkin_date: b.checkin_date, checkout_date: b.checkout_date }; });
  }

  var wrap = el('div', 'ib'), left = el('div', 'ib-l'), fl = el('div', 'ib-f'), list = el('div', 'ib-list'), right = el('div', 'ib-r');
  var TABS = [['need', '안 읽음'], ['read', '읽음']], tabBtn = {};
  TABS.forEach(function (x) {
    var b = el('button', '', x[1]); b.type = 'button'; tabBtn[x[0]] = b; b.dataset.k = x[0];
    b.addEventListener('click', function () { filt = x[0]; picked = true; word = qi.value = ''; more = 20; mailOnly = false; list.scrollTop = 0; paint(); }); fl.append(b);
  });
  var qb = el('div', 'ib-q'), qi = el('input'); qi.type = 'search'; qi.placeholder = '호수나 날짜로 찾기 (301, 1/11)'; qi.setAttribute('aria-label', '호수나 날짜로 찾기'); qb.append(qi);
  qi.addEventListener('input', function () { word = qi.value.trim(); more = 20; mailOnly = false; list.scrollTop = 0; paint(); });
  left.append(fl, qb, list); right.append(el('p', 'ib-e', '왼쪽에서 대화를 고르세요.')); wrap.append(left, right); box.append(head, note, house, wrap);
  rf.addEventListener('click', function () { load(); });
  /* 집 그림 켜기·끄기: 기본은 꺼짐(일반 채팅 화면). 고른 상태는 이 기기에 기억한다 */
  var hb = el('button', rf.className); hb.type = 'button'; mp.insertBefore(hb, rf);
  function showHouse(on) { house.style.display = on ? '' : 'none'; hb.textContent = on ? '집 그림 끄기' : '집 그림 켜기'; hb.setAttribute('aria-pressed', on ? 'true' : 'false'); if (!on && mailOnly) { mailOnly = false; paint(); } }
  hb.addEventListener('click', function () { var on = house.style.display === 'none'; mem('ib-house', on ? '1' : '0'); showHouse(on); });
  showHouse(mem('ib-house') === '1');

  /* ── 번역 (DeepL, 상담 권한 계정만) ── 같은 메시지는 한 번만 번역해 이 기기에 기억한다 */
  var LN = { EN: '영어', JA: '일본어', ZH: '중국어', DE: '독일어', FR: '프랑스어', ES: '스페인어', IT: '이탈리아어', RU: '러시아어', ID: '인도네시아어', TH: '태국어', VI: '베트남어', PT: '포르투갈어', NL: '네덜란드어', KO: '한국어' };
  function lname(c) { return LN[String(c || '').slice(0, 2)] || String(c || ''); }
  function hasKo(t) { return /[가-힣]/.test(t || ''); }
  function mem(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  async function tr(text, target) {
    var q = await db.functions.invoke('translate', { body: { text: text, target: target } });
    if (q.error || !q.data || !q.data.ok) throw new Error((q.data && q.data.error) || 'translate_failed');
    return q.data;
  }

  /* ── 휴대폰 알림 ── 아이폰은 홈 화면에 추가한 아이콘으로 열어야 알림을 받을 수 있다 */
  var VAPID = 'BOzFkEreG4snJMYuMHlrz-SB0TJ1WiS0kPh2I7k3WZAkigfA7iO9aef9G-uC02gudKx5WGt2-p75xy9j3ybKrMI';
  function b64(s) { var p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var HOME = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  function say(h) { note.innerHTML = h; }
  async function bellState() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') { bell.textContent = '🔔 알림 안내'; return; }
    try { var reg = await navigator.serviceWorker.getRegistration('/'); var sub = reg && await reg.pushManager.getSubscription(); bell.textContent = sub && Notification.permission === 'granted' ? '🔔 알림 켜짐' : '🔔 휴대폰 알림 켜기'; } catch (e) {}
  }
  bell.addEventListener('click', async function () {
    if (IOS && !HOME) { say('<b>아이폰은 홈 화면에 추가해야 알림이 옵니다.</b><br>① 사파리 아래 <b>공유</b> 버튼(네모에 위 화살표) → ② <b>홈 화면에 추가</b> → ③ 홈 화면의 <b>StayBUT</b> 아이콘으로 열고 → ④ 상담 탭에서 이 버튼을 다시 누르세요.'); return; }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') { say('이 브라우저는 알림을 지원하지 않습니다. 크롬이나 사파리 최신 버전에서 열어주세요.'); return; }
    var p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p !== 'granted') { say('<b>알림이 차단되어 있습니다.</b><br>' + (IOS ? '아이폰 <b>설정 → 알림 → StayBUT</b>에서 알림 허용을 켜주세요.' : '주소창 왼쪽 자물쇠 아이콘 → <b>알림 허용</b>으로 바꿔주세요.')); return; }
    try {
      var reg = await navigator.serviceWorker.register('/sw.js?v=3'); await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
      var j = sub.toJSON(), label = (IOS ? '아이폰' : /Android/.test(navigator.userAgent) ? '안드로이드' : '컴퓨터') + ' · ' + new Date().toISOString().slice(0, 10);
      var r = await db.from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, label: label, kind: 'staff' }, { onConflict: 'endpoint' });
      if (r.error) { say('알림 권한은 받았지만 서버에 등록하지 못했습니다. 상담 권한이 있는 계정인지 확인해 주세요.'); return; }
      say('<b>알림을 켰습니다.</b> 손님이 새 메시지를 보내면 이 기기로 알림이 옵니다 (1분 안).'); bellState();
    } catch (e) { say('알림 등록에 실패했습니다. ' + (IOS ? '홈 화면 아이콘으로 열었는지 확인해 주세요.' : '잠시 뒤 다시 눌러 주세요.')); }
  });
  bellState();

  var WD = '일월화수목금토';
  function today() { return kst(new Date().toISOString()).slice(0, 10); }
  function dd(d) { return Math.round((Date.parse(d) - Date.parse(today())) / 864e5); }
  function wd(d) { return md(d) + '(' + WD[new Date(d + 'T00:00:00Z').getUTCDay()] + ')'; }
  function gone(c) { return /cancel|취소/i.test(c.last_message || '') && c.last_sender !== 'guest'; }
  /* 마무리 인사(감사합니다·알겠습니다·OK 등 짧은 말, 물음표 없음)는 답장이 필요 없다 */
  var BYE = /^(?:[\s!.~^ㅎㅋㅠ😊🙏👍❤️♥︎:)]|감사|고맙|고마워|알겠|알겠습니다|넵|네|예|확인|좋아요|좋습니다|수고|안녕히|ok|okay|okey|thank|thanks|thx|ty|great|perfect|got it|noted|sure|cool|nice|wonderful|see you|bye|merci|danke|gracias|grazie|obrigad|спасибо|ありがとう|了解|わかりました|承知|谢谢|謝謝|好的|收到|cảm ơn|terima kasih|ขอบคุณ)+$/i;
  function bye(t) { t = String(t || '').trim(); return !!t && t.length <= 60 && !/[?？]/.test(t) && BYE.test(t.replace(/[,，、]/g, ' ')); }
  function handled(c) { return c.done_at && c.last_guest_at && Date.parse(c.done_at) >= Date.parse(c.last_guest_at); }
  function wants(c) { return c.last_sender === 'guest' && !gone(c) && !handled(c) && !bye(c.last_message); }
  function need(c) { return !!(unread(c) || wants(c) || (obState(c) || {}).bad); }

  function at(c) { return Date.parse(c.last_message_at || 0) || 0; }
  /* 검색: 띄어 쓴 낱말을 모두 만족해야 한다. 301 = 호수, 1/11·1월 11일 = 그날 묵는 예약, 그 밖은 채널 이름 */
  function hit(c, q) {
    q = q.replace(/(\d{1,2})\s*월\s*(\d{1,2})\s*일?/g, '$1/$2');
    return q.split(/\s+/).every(function (w) {
      var m = /^(\d{1,2})[\/.-](\d{1,2})$/.exec(w);
      if (m) { var x = ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); if (!c.checkin_date || !c.checkout_date) return false; return [c.checkin_date.slice(0, 4), c.checkout_date.slice(0, 4)].some(function (y) { var d = y + '-' + x; return d >= c.checkin_date && d <= c.checkout_date; }); }
      if (/^\d+호?$/.test(w)) return String(c.room_number || '').indexOf(w.replace('호', '')) === 0;
      return (CH[c.channel_type] || [''])[0].indexOf(w) >= 0;
    });
  }
  function when(c) {
    if (!c.checkin_date) return '날짜 없음';
    var i = dd(c.checkin_date), o = dd(c.checkout_date), n = Math.max(1, Math.round((Date.parse(c.checkout_date) - Date.parse(c.checkin_date)) / 864e5));
    var tag = o < 0 ? '퇴실함' : i > 0 ? (i === 1 ? '내일 체크인' : i + '일 뒤 체크인') : i === 0 ? '오늘 체크인' : o === 0 ? '오늘 체크아웃' : '투숙 중';
    return [tag, wd(c.checkin_date) + ' ~ ' + wd(c.checkout_date) + ' · ' + n + '박'];
  }
  function row(c) {
    var b = el('button', 'ib-i' + (unread(c) ? ' new' : '') + (cur && cur.id === c.id ? ' on' : '')); b.type = 'button';
    var t = el('div', 'ib-t'); if (unread(c)) t.append(el('i', 'ib-d'));
    t.append(el('b', '', c.room_number ? c.room_number + '호' : '객실 미정'), chip(c),
      el('span', 'ib-p' + ((obState(c) || {}).bad || wants(c) ? ' need' : gone(c) ? ' x' : ''), (obState(c) || {}).bad ? '답장 못 보냄' : (obState(c) || {}).wait ? '보내는 중' : wants(c) ? '답장 필요' : gone(c) ? '취소됨' : unread(c) ? '새 메시지' : c.last_sender === 'guest' ? (handled(c) ? '해결' : '답장 안 해도 됨') : '답장함'),
      el('time', '', wants(c) && c.last_guest_at ? ago(c.last_guest_at).replace(' 전', '째 기다림') : c.last_message_at ? ago(c.last_message_at) : ''));
    var w = when(c), kk = el('div', 'ib-k');
    if (typeof w === 'string') kk.append(el('span', '', w));
    else kk.append(el('em', '', w[0]), el('span', '', w[1]));
    b.append(t, kk, el('div', 'ib-s', (c.last_sender === 'host' ? '내가 보냄: ' : c.last_sender === 'guest' ? '손님: ' : '') + (c.last_message || '')));
    b.addEventListener('click', function () { open(c); });
    return b;
  }
  function paint() { var y = list.scrollTop; draw(); list.scrollTop = y; }
  /* 읽은 대화의 묶음. 0~3 = 오늘·내일, 4 = 그 뒤에 오는 손님, 5 = 지난 대화(취소 포함) */
  var GR = [['오늘 체크아웃', '#ea580c'], ['오늘 체크인', '#16a34a'], ['투숙 중', '#2563eb'], ['내일 체크인', '#7c3aed'], ['이후 체크인', '#8b93a1'], ['지난 대화', '#8b93a1']];
  function grp(c) {
    if (gone(c) || (c.checkout_date && dd(c.checkout_date) < 0)) return 5;
    if (!c.checkin_date || !c.checkout_date) return 4;
    var i = dd(c.checkin_date), o = dd(c.checkout_date);
    return o === 0 ? 0 : i === 0 ? 1 : i < 0 ? 2 : i === 1 ? 3 : 4;
  }
  function byIn(x, y) { return String(x.checkin_date || '9').localeCompare(String(y.checkin_date || '9')); }
  function put(a) { a.forEach(function (c) { list.append(row(c)); }); }
  function groups(a) {
    a.sort(function (x, y) { var g = grp(x), h = grp(y); return g - h || (g === 5 ? at(y) - at(x) : g === 4 ? byIn(x, y) : String(x.room_number || '9').localeCompare(String(y.room_number || '9'))); });
    var last = -1;
    a.slice(0, more).forEach(function (c) {
      var g = grp(c); if (g !== last) { last = g; var h = el('div', 'ib-gh', GR[g][0]); h.style.setProperty('--gc', GR[g][1]); list.append(h); }
      list.append(row(c));
    });
    if (a.length > more) { var mb = el('button', 'ib-more', '더 보기'); mb.type = 'button'; mb.addEventListener('click', function () { more += 20; paint(); }); list.append(mb); }
  }
  function draw() {
    if (!picked && !word && filt === 'need' && L.length && !L.some(need)) filt = 'read';
    TABS.forEach(function (x) { var on = !word && filt === x[0]; tabBtn[x[0]].classList.toggle('on', on); tabBtn[x[0]].setAttribute('aria-pressed', on ? 'true' : 'false'); });
    list.textContent = ''; paintHouse(); var a;
    if (mailOnly) {
      a = L.filter(isMail).sort(byIn);
      var mf = el('div', 'ib-mf', '📮 앞으로 올 손님 문의만 보는 중'), all = el('button', '', '전체 보기'); all.type = 'button';
      all.addEventListener('click', function () { mailOnly = false; paint(); }); mf.append(all); list.append(mf);
      if (!a.length) { list.append(el('p', 'ib-e', '우편함이 비었습니다. 👍')); return; }
      put(a); return;
    }
    if (word) { a = L.filter(function (c) { return hit(c, word); }); if (a.length) groups(a); else list.append(el('p', 'ib-e', '찾는 대화가 없습니다.')); return; }
    if (filt === 'read') { a = L.filter(function (c) { return !need(c); }); if (a.length) groups(a); else list.append(el('p', 'ib-e', '대화가 없습니다.')); return; }
    a = L.filter(need).sort(function (x, y) { return Date.parse(x.last_guest_at || x.last_message_at) - Date.parse(y.last_guest_at || y.last_message_at); });
    if (a.length) put(a); else list.append(el('p', 'ib-e', '안 읽은 메시지가 없습니다. 👍'));
  }

  async function load() {
    var r = await db.from('hostex_conversations').select('id,channel_type,reservation_code,room_number,checkin_date,checkout_date,last_message_at,last_message,last_sender,last_guest_at,staff_read_at,done_at').order('last_message_at', { ascending: false }).limit(500);
    if (r.error) { list.textContent = ''; list.append(el('p', 'ib-e', '대화를 불러오지 못했습니다. 상담 권한이 있는 계정인지 확인해 주세요.')); return; }
    L = r.data || []; await Promise.all([loadBk(), loadOb()]); var n = L.filter(unread).length;
    sub.textContent = '부킹닷컴 · 에어비앤비 · 아고다 · 익스피디아 손님 메시지를 1분마다 가져옵니다.';
    paint(); badge(n);
    if (cur) { var c = L.filter(function (x) { return x.id === cur.id; })[0]; if (c && c.last_message_at !== cur.last_message_at) open(c, true); }
  }

  async function open(c, keep) {
    cur = c; wrap.classList.add('open'); paint();
    right.textContent = '';
    var h = el('div', 'ib-rh'), bk = el('button', 'ib-back', '‹'); bk.type = 'button'; bk.setAttribute('aria-label', '목록으로');
    bk.addEventListener('click', function () { wrap.classList.remove('open'); cur = null; paint(); });
    h.append(bk, chip(c), el('b', '', c.room_number ? c.room_number + '호' : '객실 미정'), el('span', '', (c.checkin_date ? when(c)[1] : '') + (c.reservation_code ? ' · 예약번호 ' + c.reservation_code : '')));
    if (wants(c) || (todayMsg(c) && !handled(c))) {
      var dn = el('button', 'btn btn-secondary', '해결'); dn.type = 'button'; dn.style.marginLeft = 'auto'; dn.style.whiteSpace = 'nowrap';
      dn.addEventListener('click', async function () {
        dn.disabled = true; var now = new Date().toISOString();
        var r = await db.from('hostex_conversations').update({ done_at: now }).eq('id', c.id);
        if (r.error) { dn.disabled = false; dn.textContent = '저장 실패 · 다시'; return; }
        c.done_at = now; dn.remove(); paint();
      });
      h.append(dn);
    }
    var m = el('div', 'ib-m'); m.append(el('p', 'ib-e', '불러오는 중…'));
    var w = el('div', 'ib-w'), ta = el('textarea'), sb = el('button', '', '보내기'), wm = el('p', 'ib-wm'), tl = el('label', 'ib-tl'), tc = el('input'), pv = el('div', 'ib-pv'); sb.type = 'button'; wm.setAttribute('role', 'status'); tc.type = 'checkbox'; pv.hidden = true;
    var glang = mem('iblang:' + c.id) || '', pend = null;
    function paintTl() { tl.textContent = ''; if (!can || !glang || glang.slice(0, 2) === 'KO') return; tc.checked = mem('ibtx') !== '0'; tl.append(tc, document.createTextNode('한국어로 쓰면 ' + lname(glang) + '로 번역해서 보내기')); }
    tc.addEventListener('change', function () { mem('ibtx', tc.checked ? '1' : '0'); reset(); });
    function reset() { if (sure) { sure = false; sb.textContent = '보내기'; wm.textContent = ''; } pend = null; pv.hidden = true; rid = null; }
    var ag = c.channel_type === 'agoda', can = SEND.indexOf(c.channel_type) >= 0 && (!ag || !!c.last_guest_at), ob = obState(c);
    if (!can) { ta.disabled = sb.disabled = true; ta.placeholder = ag ? '손님이 먼저 메시지를 보내야 답장할 수 있습니다.' : '이 채널은 아직 여기서 보낼 수 없습니다. Hostex에서 보내주세요.'; }
    else { ta.placeholder = ag ? '답장을 쓰세요. 아고다에서는 줄바꿈이 없어지고 한 줄로 이어집니다.' : '답장을 쓰세요. 링크와 메신저 아이디는 보낼 수 없습니다.'; ta.maxLength = 2000; w.classList.add('on'); }
    var sure = false, busy = false, rid = null;
    if (ob && ob.wait) { busy = true; ta.disabled = sb.disabled = true; sb.textContent = '보내는 중'; wm.textContent = ob.msg || '답장을 보내는 중입니다. 1분쯤 걸립니다.'; }
    else if (ob && ob.bad) { wm.className = 'ib-wm up'; wm.textContent = ob.msg; }
    ta.addEventListener('input', reset);
    sb.addEventListener('click', async function () {
      if (!can || busy) return; ta.value = brand(ta.value); var t = ta.value.trim();
      if (!t) { wm.className = 'ib-wm up'; wm.textContent = '보낼 내용을 쓰세요.'; ta.focus(); return; }
      if (hasLink(t)) { wm.className = 'ib-wm up'; wm.textContent = ERRS.blocked; return; }
      if (!sure) {
        if (tl.firstChild && tc.checked) {
          busy = true; sb.disabled = true; sb.textContent = '번역 중';
          try { var o = await tr(t, glang); pend = brand(o.text); } catch (e) { pend = null; }
          busy = false; sb.disabled = false; sb.textContent = '보내기';
          if (!pend) { wm.className = 'ib-wm up'; wm.textContent = '번역하지 못했습니다. 체크를 끄고 직접 쓰거나 잠시 뒤 다시 해주세요.'; return; }
          if (hasLink(pend)) { wm.className = 'ib-wm up'; wm.textContent = ERRS.blocked; pend = null; return; }
          pv.textContent = ''; pv.append(el('b', '', '손님에게 이렇게 갑니다 (' + lname(glang) + ')'), document.createTextNode(pend)); pv.hidden = false;
        }
        sure = true; sb.textContent = '정말 보내기'; wm.className = 'ib-wm'; wm.textContent = (CH[c.channel_type] || [''])[0] + (ag ? ' 손님에게 1분 안에 갑니다. 누르면 취소할 수 없습니다.' : ' 손님에게 바로 갑니다. 보낸 뒤에는 취소할 수 없습니다.'); return;
      }
      var orig = t; if (pend) t = pend;
      busy = true; sb.disabled = ta.disabled = true; sb.textContent = '보내는 중'; rid = rid || uid();
      var x = null, q;
      try { q = await db.functions.invoke('hostex-send', { body: { id: rid, conversation_id: c.id, message: t } }); x = q.data; if (q.error) x = q.error.context && q.error.context.json ? await q.error.context.json().catch(function () { return null; }) : null; } catch (e) { x = null; }
      var st = x && (x.status || (x.dup ? x.status : null));
      if (ag && (st === 'queued' || st === 'sending')) {
        sb.textContent = '보내는 중'; wm.className = 'ib-wm'; wm.textContent = '답장을 보내는 중입니다. 1분쯤 걸립니다. 다른 대화를 봐도 괜찮습니다.'; pv.hidden = true;
        OB[c.id] = { id: rid, conversation_id: c.id, status: 'queued', created_at: new Date().toISOString() }; paint(); watch(c.id, rid, t); return;
      }
      busy = false; sure = false; sb.disabled = ta.disabled = false; sb.textContent = '보내기';
      if (st === 'sent') {
        wm.className = 'ib-wm good'; wm.textContent = '보냈습니다. 1분 안에 대화에 반영됩니다.'; ta.value = ''; rid = null; pv.hidden = true; pend = null;
        var bb = el('div', 'ib-b host', t); if (orig !== t) bb.append(el('span', 'ib-tr', orig)); bb.append(el('small', '', '보냄 · 방금')); m.append(bb); m.scrollTop = m.scrollHeight;
        c.last_sender = 'host'; c.last_message = t.slice(0, 120); paint();
      } else {
        wm.className = 'ib-wm up';
        wm.textContent = !x ? '결과를 확인하지 못했습니다. 다시 누르기 전에 Hostex에서 보내졌는지 먼저 확인하세요.' : x.status === 'unknown' ? '호스텍스 응답이 없었습니다. 보내졌을 수 있으니 Hostex에서 먼저 확인하세요.' : ERRS[x.error] || ERRS[x.status] || '보내지 못했습니다. 잠시 뒤 다시 해주세요.';
        if (x && (x.status === 'failed' || x.error)) rid = null;
      }
    });
    w.append(ta, sb); paintTl();
    right.append(h, m, pv, tl, w, wm);
    var r = await db.from('hostex_messages').select('id,sender,body,has_attachment,created_at').eq('conversation_id', c.id).order('created_at', { ascending: true }).limit(500);
    if (cur !== c) return; m.textContent = '';
    if (r.error) { m.append(el('p', 'ib-e', '메시지를 불러오지 못했습니다.')); return; }
    var last = '', todo = [];
    (r.data || []).forEach(function (x) {
      var d = kst(x.created_at).slice(0, 10); if (d !== last) { last = d; m.append(el('div', 'ib-day', md(d))); }
      var b = el('div', 'ib-b ' + (x.sender === 'guest' || x.sender === 'host' ? x.sender : 'system'), x.body || (x.has_attachment ? '[첨부파일]' : ''));
      if (x.sender === 'guest' && x.body && !hasKo(x.body)) { var got = mem('ibtr:' + x.id); if (got) b.append(el('span', 'ib-tr', got)); else todo.push([x, b]); }
      b.append(el('small', '', (x.sender === 'host' ? '보냄 · ' : '') + hm(x.created_at))); m.append(b);
    });
    if (!(r.data || []).length) m.append(el('p', 'ib-e', '저장된 메시지가 없습니다.'));
    m.scrollTop = m.scrollHeight;
    (async function () {   // 한국어가 아닌 손님 메시지만, 최근 20개까지 번역해서 아래에 붙인다
      var g = (r.data || []).filter(function (x) { return x.sender === 'guest' && x.body; });
      if (!glang && g.length && hasKo(g[g.length - 1].body)) { glang = 'KO'; mem('iblang:' + c.id, 'KO'); }
      for (var i = Math.max(0, todo.length - 20); i < todo.length; i++) {
        if (cur !== c) return;
        try {
          var o = await tr(todo[i][0].body, 'KO'); if (!o.text) continue;
          mem('ibtr:' + todo[i][0].id, o.text);
          var sp = el('span', 'ib-tr', o.text); todo[i][1].insertBefore(sp, todo[i][1].querySelector('small'));
          if (o.detected && i === todo.length - 1) { glang = o.detected; mem('iblang:' + c.id, glang); paintTl(); }
        } catch (e) { break; }
      }
      if (!glang && g.length) { glang = hasKo(g[g.length - 1].body) ? 'KO' : 'EN'; paintTl(); }
    })();
    if (unread(c)) { var now = new Date().toISOString(); c.staff_read_at = now; db.from('hostex_conversations').update({ staff_read_at: now }).eq('id', c.id).then(function () {}); paint(); badge(L.filter(unread).length); }
  }

  // 아고다 답장 결과를 5초마다 확인 (최대 4분). 못 보내면 쓴 글을 되돌려 준다.
  async function watch(cid, id, text) {
    for (var i = 0; i < 48; i++) {
      await new Promise(function (z) { setTimeout(z, 5000); });
      var r = await db.from('hostex_outbox').select('status,error').eq('id', id).maybeSingle();
      if (r.error || !r.data || r.data.status === 'queued' || r.data.status === 'sending') continue;
      break;
    }
    await load(); var n = L.filter(function (x) { return x.id === cid; })[0];
    if (!n || !cur || cur.id !== cid) return;
    await open(n, true); var o = obState(n), ta = right.querySelector('.ib-w textarea'), wm = right.querySelector('.ib-wm');
    if (!o && wm) { wm.className = 'ib-wm good'; wm.textContent = '보냈습니다.'; } else if (o && o.bad && ta && !ta.value) ta.value = text;
  }

  function badge(n) { var e = document.getElementById('chat-tab-badge'); if (!e) return; if (n > 0) { e.textContent = n > 99 ? '99+' : n; e.style.display = 'inline-block'; } else e.style.display = 'none'; }
  window.__inboxBadge = async function () { var r = await db.from('hostex_conversations').select('last_guest_at,staff_read_at'); if (!r.error) badge((r.data || []).filter(unread).length); };

  nav.addEventListener('click', function () { load(); clearInterval(timer); timer = setInterval(function () { if (box.style.display !== 'none' && !document.hidden) load(); }, 60000); });
  var qs = new URLSearchParams(location.search), want = qs.get('c');
  if (qs.get('v') === 'inbox') {
    setTimeout(function () { nav.click(); }, 300);
    if (want) { var tries = 0; (function pick() { var c = L.filter(function (x) { return x.id === want; })[0]; if (c) open(c); else if (++tries < 20) setTimeout(pick, 500); })(); }
    history.replaceState(null, '', location.pathname);
  } else if (box.style.display === 'block') nav.click();
})();
