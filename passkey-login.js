/* [2026-12-17] 상담(console.html) · 청소 사진(cleaning-photos.html) 로그인 창의 얼굴·지문 버튼.
   기기 등록과 삭제는 어드민(index.html, passkey.js)에서 한다. */
(function () {
  'use strict';
  var box = document.getElementById('login'), pw = document.getElementById('pw');
  var go = box && box.querySelector('button');
  if (!go || !pw || !window.PublicKeyCredential || typeof db === 'undefined' || !db.auth.signInWithPasskey) return;
  var b = document.createElement('button'), m = document.createElement('div');
  b.type = 'button'; b.id = 'pk-login'; b.className = go.className; b.textContent = '얼굴·지문으로 로그인';
  b.style.cssText = 'width:100%;min-height:46px;margin:10px 0 4px;background:#2f5fe0;color:#fff;border-color:#2f5fe0';
  m.setAttribute('role', 'status'); m.style.cssText = 'min-height:20px;margin-bottom:8px;font-size:13px;color:#c0322b;word-break:keep-all';
  b.addEventListener('click', async function () {
    b.disabled = true; m.textContent = ''; var r;
    try { r = await db.auth.signInWithPasskey(); } catch (e) { r = { error: e }; }
    if (!r.error) { location.reload(); return; }
    b.disabled = false;
    m.textContent = /credential_not_found/.test(r.error.code || '') ? '등록되지 않은 기기입니다. 처음이면 아래에서 비밀번호로 로그인한 뒤 등록해 주세요.' : '되지 않았습니다. 다시 눌러주세요. 얼굴이나 지문이 안 되면 기기 잠금번호로 확인할 수 있습니다.';
  });
  var old = [].concat([].slice.call(box.querySelectorAll('input')), go), n = document.createElement('button');
  box.querySelector('input').before(b, m);
  old.forEach(function (e) { e.style.display = 'none'; });
  n.type = 'button'; n.textContent = '아직 등록 안 했어요 · 비밀번호로 로그인'; n.setAttribute('aria-expanded', 'false');
  n.style.cssText = 'display:block;width:100%;min-height:44px;margin:4px 0;border:0;background:none;color:#6b7280;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer';
  n.addEventListener('click', function () { var on = n.getAttribute('aria-expanded') !== 'true'; n.setAttribute('aria-expanded', String(on)); old.forEach(function (e) { e.style.display = on ? '' : 'none'; }); });
  m.after(n);
})();
