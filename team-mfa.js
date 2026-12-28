/* 팀 화면 2단계 인증 (인증 앱 6자리 번호)
   mfaGate(db)  : 등록한 계정이면 번호를 통과해야 true. 등록 전 계정은 그대로 true.
   mfaSetup(db) : 켜기 · 예비 기기 추가 · 끄기
   실제 차단은 DB(public.is_owner)가 합니다. 이 파일은 번호를 입력받는 화면입니다. */
(function () {
  'use strict';
  var css = '.mfa-bg{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,20,35,.55);overflow:auto}' +
    '.mfa-bg.full{background:#f6f7fa}' +
    '.mfa-box{width:100%;max-width:380px;margin:auto;padding:28px 24px;border-radius:16px;background:#fff;color:#151a26;font-size:15px;line-height:1.6;word-break:keep-all;box-sizing:border-box}' +
    '.mfa-box h2{margin:0 0 8px;font-size:21px;line-height:1.35;color:#151a26}.mfa-box p{margin:0 0 14px;color:#4a5262}' +
    '.mfa-box img{display:block;width:190px;height:190px;margin:0 auto 14px;background:#fff}' +
    '.mfa-box input{width:100%;box-sizing:border-box;height:54px;border:1px solid #c5cad4;border-radius:10px;background:#fff;color:#151a26;font-size:24px;letter-spacing:.3em;text-align:center}' +
    '.mfa-box code{display:block;margin:0 0 14px;padding:10px;border-radius:8px;background:#f1f3f7;color:#151a26;font-size:14px;word-break:break-all;user-select:all}' +
    '.mfa-box button,.mfa-box a.b{display:block;width:100%;box-sizing:border-box;min-height:48px;margin-top:10px;padding:12px;border:1px solid #c5cad4;border-radius:10px;background:#fff;color:#151a26;font:inherit;font-weight:600;text-align:center;text-decoration:none;cursor:pointer}' +
    '.mfa-box button.p{border-color:#2f5fe0;background:#2f5fe0;color:#fff}.mfa-box button:disabled{opacity:.55}' +
    '.mfa-box a.b{margin:0 0 14px}.mfa-err{min-height:24px;margin-top:8px;color:#c0322b;font-size:14px}';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function dialog(full) {
    if (!document.getElementById('mfa-css')) { var s = el('style'); s.id = 'mfa-css'; s.textContent = css; document.head.append(s); }
    var bg = el('div', 'mfa-bg' + (full ? ' full' : '')), box = el('div', 'mfa-box');
    bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.append(box); document.body.append(bg);
    return { box: box, close: function () { bg.remove(); } };
  }
  function button(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function reason(e) {
    var m = (e && (e.code || '') + ' ' + (e.message || '')) || '';
    if (/rate|429/i.test(m)) return '여러 번 시도했습니다. 잠시 뒤 다시 해주세요.';
    if (/fetch|network/i.test(m)) return '인터넷 연결을 확인해 주세요.';
    return '번호가 맞지 않습니다. 앱에 지금 보이는 번호를 넣어주세요.';
  }
  /* 6자리 입력칸. check(code) 가 오류를 돌려주면 다시 입력받는다 */
  function codeForm(box, label, check) {
    var f = el('form'), i = el('input'), err = el('div', 'mfa-err'), b = el('button', 'p', label), busy = false;
    i.inputMode = 'numeric'; i.autocomplete = 'one-time-code'; i.maxLength = 6; i.setAttribute('aria-label', '인증번호 6자리'); err.setAttribute('role', 'alert');
    b.type = 'submit'; f.append(i, err, b); box.append(f);
    f.addEventListener('submit', async function (ev) {
      ev.preventDefault(); if (busy) return;
      var code = i.value.replace(/\D/g, '');
      if (code.length !== 6) { err.textContent = '숫자 6자리를 넣어주세요.'; return; }
      busy = b.disabled = true; err.textContent = '';
      var e; try { e = await check(code); } catch (x) { e = x; }
      busy = b.disabled = false;
      if (e) { err.textContent = reason(e); i.value = ''; i.focus(); }
    });
    i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, ''); if (i.value.length === 6) f.requestSubmit(); });
    setTimeout(function () { i.focus(); }, 50);
  }
  async function verified(db) {
    var r = await db.auth.mfa.listFactors(); if (r.error) throw r.error;
    return (r.data.all || []).filter(function (f) { return f.factor_type === 'totp' && f.status === 'verified'; });
  }

  var gate = null;
  window.mfaGate = function (db) { return gate || (gate = run(db).finally(function () { gate = null; })); };
  async function run(db) {
    var a = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a.error || !a.data || a.data.nextLevel !== 'aal2' || a.data.currentLevel === 'aal2') return true;
    var fs = await verified(db);
    if (!fs.length) return true;
    return new Promise(function (done) {
      var d = dialog(true);
      d.box.append(el('h2', '', '인증번호를 입력해 주세요'), el('p', '', '휴대폰 인증 앱에 보이는 STAY BUT 숫자 6자리입니다.'));
      codeForm(d.box, '확인', async function (code) {
        var e;
        for (var k = 0; k < fs.length; k++) {
          var r = await db.auth.mfa.challengeAndVerify({ factorId: fs[k].id, code: code });
          if (!r.error) { d.close(); done(true); return null; }
          e = r.error;
        }
        return e;
      });
      d.box.append(button('로그아웃', '', async function () { await db.auth.signOut({ scope: 'local' }); location.reload(); }));
    });
  }

  window.mfaSetup = async function (db) {
    var d = dialog(false), fs;
    try { fs = await verified(db); } catch (e) { d.box.append(el('h2', '', '불러오지 못했습니다'), el('p', '', '인터넷 연결을 확인하고 다시 눌러주세요.'), button('닫기', '', d.close)); return; }
    if (!fs.length) return enroll(db, d, false);
    d.box.append(el('h2', '', '2단계 인증이 켜져 있습니다'), el('p', '', '등록된 기기 ' + fs.length + '대. 휴대폰을 잃어버릴 때를 대비해 예비 기기를 하나 더 등록해 두면 좋습니다.'),
      button('예비 기기 추가', 'p', function () { enroll(db, d, true); }),
      button('2단계 인증 끄기', '', async function () {
        var b = this;
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '한 번 더 누르면 꺼집니다'; return; }
        b.disabled = true;
        for (var k = 0; k < fs.length; k++) { var r = await db.auth.mfa.unenroll({ factorId: fs[k].id }); if (r.error) { b.disabled = false; b.textContent = '끄지 못했습니다. 다시 눌러주세요'; return; } }
        await db.auth.refreshSession(); d.close();
      }), button('닫기', '', d.close));
  };
  async function enroll(db, d, extra) {
    var box = d.box; box.textContent = ''; box.append(el('p', '', '준비 중…'));
    var l = await db.auth.mfa.listFactors();
    var old = ((l.data && l.data.all) || []).filter(function (f) { return f.status === 'unverified'; });
    for (var k = 0; k < old.length; k++) await db.auth.mfa.unenroll({ factorId: old[k].id });
    var r = await db.auth.mfa.enroll({ factorType: 'totp', issuer: 'STAY BUT', friendlyName: 'admin-' + Date.now() });
    box.textContent = '';
    if (r.error) { box.append(el('h2', '', '시작하지 못했습니다'), el('p', '', '로그아웃했다가 다시 로그인한 뒤 눌러주세요.'), button('닫기', '', d.close)); return; }
    var id = r.data.id, img = el('img'), link = el('a', 'b', '이 휴대폰의 인증 앱에 바로 추가'); img.alt = '인증 앱 등록용 QR 코드'; img.src = r.data.totp.qr_code; link.href = r.data.totp.uri;
    box.append(el('h2', '', extra ? '예비 기기 추가' : '2단계 인증 켜기'),
      el('p', '', '휴대폰의 인증 앱(Google Authenticator 등)으로 아래 QR을 찍고, 앱에 나온 숫자 6자리를 넣어주세요.'), img, link,
      el('p', '', 'QR을 찍을 수 없으면 앱에 이 키를 직접 넣으세요. 다른 사람에게 보여주지 마세요.'), el('code', '', r.data.totp.secret));
    codeForm(box, '등록하기', async function (code) {
      var v = await db.auth.mfa.challengeAndVerify({ factorId: id, code: code });
      if (v.error) return v.error;
      box.textContent = '';
      box.append(el('h2', '', extra ? '예비 기기를 등록했습니다' : '2단계 인증이 켜졌습니다'), el('p', '', '다음 로그인부터 비밀번호와 인증번호를 함께 확인합니다. 다른 기기에서는 다시 로그인해야 할 수 있습니다.'), button('완료', 'p', function () { d.close(); if (window.mfaDone) window.mfaDone(); }));
      return null;
    });
    box.append(button('취소', '', async function () { this.disabled = true; await db.auth.mfa.unenroll({ factorId: id }); d.close(); }));
  }
})();
