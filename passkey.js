/* [2026-12-17] 얼굴·지문 로그인 (패스키)
   - 로그인 화면: '얼굴·지문으로 로그인' 버튼. 비밀번호 칸은 숨기고, 등록 전인 새 계정만 펼쳐서 쓴다.
   - 로그인 후: '얼굴·지문 로그인' 메뉴에서 이 기기 등록, 등록된 기기 확인·삭제.
   얼굴·지문 정보는 기기 밖으로 나가지 않는다. 서버에는 공개 열쇠만 남는다.
   Supabase 에서 패스키를 켜지 않았으면 아무것도 보이지 않는다.
   되돌리기: index.html 에서 이 파일의 script 줄을 빼면 된다. */
(function () {
  'use strict';
  if (!window.PublicKeyCredential || !navigator.credentials) return;
  var ASKED = 'staybut_pk_asked';
  var css = '.pk-bg{position:fixed;inset:0;z-index:960;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,20,35,.5);overflow:auto}' +
    '.pk-box{width:100%;max-width:400px;margin:auto;padding:26px 22px;border-radius:16px;background:var(--surface,#fff);color:var(--text,#151a26);font-size:15px;line-height:1.6;word-break:keep-all;box-sizing:border-box}' +
    '.pk-box h2{margin:0 0 8px;font-size:20px;line-height:1.35}.pk-box p{margin:0 0 14px;color:var(--text-soft,#4a5262)}' +
    '.pk-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;min-height:48px;margin-top:10px;padding:10px 14px;border:1px solid var(--border,#c5cad4);border-radius:10px;background:var(--surface,#fff);color:var(--text,#151a26);font:inherit;font-weight:600;cursor:pointer}' +
    '.pk-b.p{border-color:#2f5fe0;background:#2f5fe0;color:#fff}.pk-b:disabled{opacity:.55}.pk-b:focus-visible,.pk-del:focus-visible{outline:3px solid #8fb0ff;outline-offset:2px}' +
    '.pk-msg{min-height:22px;margin-top:8px;font-size:14px;color:var(--text-soft,#4a5262)}.pk-msg.bad{color:#c0322b}' +
    '.pk-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--border,#e3e6ec)}.pk-row>div{flex:1;min-width:0}.pk-row small{display:block;color:var(--text-soft,#4a5262)}' +
    '.pk-del{min-height:44px;padding:0 12px;border:1px solid var(--border,#c5cad4);border-radius:9px;background:none;color:#c0322b;font:inherit;font-size:14px;cursor:pointer}' +
    '.pk-first{display:block;margin:14px auto 6px;min-height:44px;padding:0 12px;border:0;background:none;color:#6b7280;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}#login-form[hidden]{display:none!important}' +
    '#pk-top{display:none;margin-left:auto;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);border-radius:9px;padding:6px 8px;align-items:center}#pk-top+#topbar-logout{margin-left:6px}' +
    '@media(max-width:768px){#pk-top{display:inline-flex}#pk-menu{display:none!important}}body.cleaner-mode #pk-top,body.cleaner-mode #pk-menu{display:none!important}';
  var FACE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 10v1M15 10v1M9 15c1.8 1.4 4.2 1.4 6 0"/></svg>';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function why(e) {
    var m = String((e && e.code) || '') + ' ' + String((e && e.name) || '') + ' ' + String((e && e.message) || '') + ' ' + String((e && e.cause && e.cause.name) || '');
    if (/NotAllowed|AbortError|CEREMONY_ABORTED|timed out|not allowed/i.test(m)) return '취소되었거나 시간이 지났습니다. 다시 눌러주세요. 얼굴이나 지문이 안 되면 기기 잠금번호로 확인할 수 있습니다.';
    if (/credential_exists|PREVIOUSLY_REGISTERED|InvalidState/i.test(m)) return '이 기기는 이미 등록되어 있습니다.';
    if (/credential_not_found/i.test(m)) return '등록되지 않은 기기입니다. 처음이면 아래에서 비밀번호로 로그인한 뒤 등록해 주세요.';
    if (/too_many/i.test(m)) return '등록할 수 있는 기기 수를 넘었습니다. 안 쓰는 기기를 먼저 삭제해 주세요.';
    if (/banned/i.test(m)) return '사용이 중지된 계정입니다.';
    if (/rate|429/i.test(m)) return '여러 번 시도했습니다. 잠시 뒤 다시 해주세요.';
    if (/fetch|network/i.test(m)) return '인터넷 연결을 확인해 주세요.';
    return '되지 않았습니다. 잠시 뒤 다시 눌러주세요.';
  }
  async function call(fn) { try { return await fn(); } catch (e) { return { data: null, error: e }; } }
  function day(s) { var d = new Date(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }

  function sheet(title) {
    var from = document.activeElement, bg = el('div', 'pk-bg'), box = el('div', 'pk-box'), h = el('h2', '', title);
    function close() { document.removeEventListener('keydown', key); bg.remove(); if (from && from.focus) from.focus(); }
    function key(e) {
      if (e.key === 'Escape') return close();
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button:not(:disabled)'), a = f[0], z = f[f.length - 1];
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === a || document.activeElement === h)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    h.id = 'pk-h'; h.tabIndex = -1; h.style.outline = 'none';
    bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', 'pk-h');
    box.append(h); bg.append(box); document.body.append(bg); document.addEventListener('keydown', key); h.focus();
    return { box: box, close: close };
  }
  function addButton(box, msg, done) {
    var b = btn('이 기기 등록하기', 'pk-b p', async function () {
      b.disabled = true; msg.className = 'pk-msg'; msg.textContent = '화면에 뜨는 안내를 따라 얼굴이나 지문을 확인해 주세요.';
      var r = await call(function () { return db.auth.registerPasskey(); });
      b.disabled = false;
      if (r.error) { msg.className = 'pk-msg bad'; msg.textContent = why(r.error); return; }
      try { localStorage.setItem(ASKED, '1'); logEvent('passkey_add', '얼굴·지문 로그인 기기 등록', { actor: cachedUserEmail }); } catch (e) {}
      done();
    });
    box.append(b);
  }
  function message() { var m = el('div', 'pk-msg'); m.setAttribute('role', 'status'); return m; }

  async function manage(justAdded) {
    var d = sheet(justAdded ? '등록했습니다' : '얼굴·지문 로그인'), msg = message();
    d.box.append(el('p', '', justAdded ? '다음부터 로그인 화면에서 \'얼굴·지문으로 로그인\'을 누르면 됩니다.' : '등록한 기기에서는 비밀번호 없이 로그인합니다. 얼굴과 지문 정보는 기기 밖으로 나가지 않습니다.'));
    var list = el('div'); list.append(el('div', 'pk-msg', '등록된 기기를 불러오는 중입니다.')); d.box.append(list);
    var r = await call(function () { return db.auth.passkey.list(); });
    list.textContent = '';
    if (r.error) list.append(el('div', 'pk-msg bad', '등록된 기기를 불러오지 못했습니다. 잠시 뒤 다시 열어주세요.'));
    (r.data || []).forEach(function (k) {
      var row = el('div', 'pk-row'), t = el('div', '', k.friendly_name || '이름 없는 기기');
      t.append(el('small', '', day(k.created_at) + ' 등록' + (k.last_used_at ? ' · ' + day(k.last_used_at) + ' 마지막 사용' : '')));
      var del = btn('삭제', 'pk-del', async function () {
        if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '정말 삭제'; return; }
        del.disabled = true;
        var x = await call(function () { return db.auth.passkey.delete({ passkeyId: k.id }); });
        if (x.error) { del.disabled = false; msg.className = 'pk-msg bad'; msg.textContent = '삭제하지 못했습니다. 다시 눌러주세요.'; return; }
        try { logEvent('passkey_remove', '얼굴·지문 로그인 기기 삭제', { actor: cachedUserEmail }); } catch (e) {}
        row.remove();
      });
      del.setAttribute('aria-label', (k.friendly_name || '이름 없는 기기') + ' 삭제');
      row.append(t, del); list.append(row);
    });
    if (!justAdded) addButton(d.box, msg, function () { d.close(); manage(true); });
    d.box.append(msg, btn('닫기', 'pk-b', d.close));
  }
  async function offer() {
    if (localStorage.getItem(ASKED) || document.body.classList.contains('cleaner-mode')) return;
    var r = await call(function () { return db.auth.passkey.list(); });
    if (r.error || (r.data || []).length) return;
    var d = sheet('다음부터 얼굴이나 지문으로 로그인할까요?'), msg = message();
    d.box.append(el('p', '', '비밀번호를 넣지 않아도 됩니다. 본인만 쓰는 휴대폰과 컴퓨터에만 등록해 주세요.'));
    addButton(d.box, msg, function () { d.close(); manage(true); });
    d.box.append(msg, btn('나중에', 'pk-b', function () { localStorage.setItem(ASKED, '1'); d.close(); }));
  }

  function loginButton() {
    var form = document.getElementById('login-form'); if (!form || document.getElementById('pk-login')) return;
    var msg = message(), b = btn('', 'pk-b p', async function () {
      b.disabled = true; msg.className = 'pk-msg'; msg.textContent = '';
      var r = await call(function () { return db.auth.signInWithPasskey(); });
      b.disabled = false;
      if (r.error || !r.data || !r.data.user) { msg.className = 'pk-msg bad'; msg.textContent = why(r.error); return; }
      var u = r.data.user;
      recordLoginSession(u.email); cachedUserEmail = u.email || null;
      logEvent('login', '얼굴·지문 로그인 (' + (u.email || '?') + ')', { actor: u.email });
      showApp(u);
    });
    b.id = 'pk-login'; b.innerHTML = FACE + '<span>얼굴·지문으로 로그인</span>';
    /* 비밀번호 칸은 숨긴다. 얼굴·지문을 아직 등록하지 않은 새 계정만 처음 한 번 쓴다 */
    var first = btn('아직 등록 안 했어요 · 비밀번호로 로그인', 'pk-first', function () { form.hidden = !form.hidden; first.setAttribute('aria-expanded', String(!form.hidden)); if (!form.hidden) document.getElementById('login-email').focus(); });
    first.setAttribute('aria-expanded', 'false'); form.hidden = true;
    var hint = document.querySelector('.login-form-hint'); if (hint) hint.textContent = '등록한 기기에서 얼굴이나 지문으로 로그인합니다';
    form.before(b, msg, first);
  }
  function menus() {
    var out = document.getElementById('logout-btn'), top = document.getElementById('topbar-logout');
    if (out && !document.getElementById('pk-menu')) {
      var m = el('div', 'nav-item'); m.id = 'pk-menu'; m.tabIndex = 0; m.setAttribute('role', 'button'); m.innerHTML = FACE.replace('<svg', '<svg class="nav-ico"') + '<span>얼굴·지문 로그인</span>';
      m.addEventListener('click', function () { manage(false); });
      m.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); manage(false); } });
      out.before(m);
    }
    if (top && !document.getElementById('pk-top')) {
      var t = btn('', '', function () { manage(false); }); t.id = 'pk-top'; t.innerHTML = FACE; t.title = '얼굴·지문 로그인'; t.setAttribute('aria-label', '얼굴·지문 로그인 설정'); top.before(t);
    }
  }
  (async function () {
    try {
      var r = await fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_ANON_KEY } });
      if (!(await r.json()).passkeys_enabled) return;
    } catch (e) { return; }
    if (!db.auth.signInWithPasskey || !db.auth.passkey) return;
    var s = el('style'); s.textContent = css; document.head.append(s);
    loginButton(); menus();
    /* 비밀번호로 막 로그인했을 때만 한 번 권한다 */
    db.auth.onAuthStateChange(function (ev, ses) {
      if (ev !== 'SIGNED_IN' || !ses) return;
      var lv = document.getElementById('login-view'); if (!lv || lv.style.display === 'none') return;
      setTimeout(function () { if (lv.style.display === 'none') offer(); }, 1500);
    });
  })();
})();
