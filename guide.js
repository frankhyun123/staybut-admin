/* [2026-12-23] 매뉴얼북을 채팅이 붙은 새 매뉴얼북으로 바꿉니다.
   예전 매뉴얼북(Supabase guidebook 보관함 + iframe)은 guide-legacy.js 에 그대로 남아 있습니다.
   되돌리려면 index.html 의 guide.js 한 줄을 guide-legacy.js 로 바꾸면 됩니다.
   새 매뉴얼북은 보는 사람의 Claude 계정으로 작동하므로 어드민 안에 끼워 넣을 수 없습니다.
   그래서 틀(iframe)이 아니라 새 창으로 엽니다. */
(function () {
  'use strict';
  var GUIDE_URL = 'https://claude.ai/artifact/DKvJ3bdRsDoJFTTsmTdQ1N';
  var seg = document.getElementById('theme-seg'), main = document.querySelector('main');
  if (!seg || !main) return;

  var st = document.createElement('style');
  st.textContent =
    '#view-guide .gb-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}' +
    '#view-guide .gb-top h1{margin:0;font-size:22px;font-weight:700}' +
    '#view-guide .gb-btns{display:flex;gap:8px;flex:none}#view-guide .gb-btns button{min-height:44px}' +
    '#guide-go{display:inline-flex;align-items:center;min-height:34px;padding:0 13px;margin-left:auto;margin-right:8px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer;text-decoration:none}' +
    '#guide-go:hover{background:var(--surface-soft)}body.cleaner-mode #guide-go{display:none}' +
    '#guide-go~#cms-go,#guide-go~#theme-seg{margin-left:0!important}' +
    // 휴대폰은 자리가 좁아 화면 밝기 단추를 하나로 줄입니다 (누르면 반대로 바뀜)
    '@media(max-width:768px){#guide-go{padding:0 6px;margin-right:0}.admin-topbar:has(#guide-go){gap:5px!important}.admin-topbar:has(#guide-go) .tb-admin{display:none}#guide-go~#theme-seg button.on{display:none}#guide-go~#theme-seg{padding:0;border-radius:9px}#guide-go~#theme-seg button{padding:0;width:34px;min-height:34px;justify-content:center}.admin-topbar:has(#guide-go) :is(#theme-seg,#pk-top,#topbar-logout){margin:0!important}}' +
    '#gb-msg{padding:40px 0;text-align:center;font-size:15px;line-height:1.7}' +
    '#gb-open{display:inline-flex;align-items:center;justify-content:center;margin-top:14px;min-height:44px;padding:0 18px;text-decoration:none}';
  document.head.append(st);

  // 맨 위 CMS 옆 '매뉴얼북' 단추. 누르면 새 창에서 열립니다.
  var btn = document.createElement('a');
  btn.id = 'guide-go';
  btn.href = GUIDE_URL;
  btn.target = '_blank';
  btn.rel = 'noopener noreferrer';
  btn.textContent = '매뉴얼북';
  (document.getElementById('cms-go') || seg).before(btn);

  // 주소 뒤에 #guide 를 붙여 들어온 경우에 보여 줄 안내 화면입니다.
  // 예전 매뉴얼북은 열지 않고, 새 매뉴얼북 링크만 보여 줍니다.
  var sec = document.createElement('section');
  sec.id = 'view-guide';
  sec.style.display = 'none';
  sec.innerHTML =
    '<div class="gb-top"><h1>매뉴얼북</h1><div class="gb-btns">' +
    '<button type="button" class="btn btn-secondary" id="gb-close">닫기</button></div></div>' +
    '<div id="gb-msg">매뉴얼북이 새 창으로 옮겨졌습니다.<br>궁금한 점은 매뉴얼북 안의 채팅으로 물어보실 수 있습니다.' +
    '<br><a class="btn btn-primary" id="gb-open" target="_blank" rel="noopener noreferrer">매뉴얼북 열기</a></div>';
  main.append(sec);
  sec.querySelector('#gb-open').href = GUIDE_URL;

  var back = 'dashboard';
  function show() {
    var on = document.querySelector('.sidebar .nav-item.active[data-view]');
    if (on) back = on.dataset.view;
    document.querySelectorAll('.nav-item').forEach(function (i) { i.classList.remove('active'); });
    document.querySelectorAll('section[id^="view-"]').forEach(function (s) {
      s.style.display = s === sec ? 'block' : 'none';
    });
    scrollTo(0, 0);
  }
  function close() {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var n = document.querySelector('.sidebar .nav-item[data-view="' + back + '"]');
    if (n) n.click();
  }
  sec.querySelector('#gb-close').onclick = close;
  addEventListener('hashchange', function () { if (location.hash === '#guide') show(); });

  // 로그인 전에는 뜨지 않게, 예전 파일과 같은 방식으로 기다렸다가 보여 줍니다.
  var first = location.hash === '#guide';
  if (first) {
    if (typeof db !== 'undefined' && db.auth && db.auth.onAuthStateChange) {
      db.auth.onAuthStateChange(function (ev, ses) {
        if (first && ses && (ev === 'INITIAL_SESSION' || ev === 'SIGNED_IN')) {
          first = false; setTimeout(show, 600);
        }
      });
    } else {
      setTimeout(show, 600);
    }
  }
})();
