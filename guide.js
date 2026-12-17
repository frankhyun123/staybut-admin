/* [2026-12-17] 맨 위 CMS 옆 '매뉴얼북' 버튼. 내용은 이 파일에 없습니다.
   Supabase 비공개 보관함(guidebook)에서 로그인한 계정으로만 받아 옵니다.
   화면은 별도 틀(iframe) 안에 그려서 어드민과 CSS·스크립트가 섞이지 않습니다.
   이 파일과 index.html 의 한 줄을 빼면 예전 화면으로 돌아갑니다. */
(function () {
  'use strict';
  var seg = document.getElementById('theme-seg'), main = document.querySelector('main');
  if (!seg || !main || typeof db === 'undefined') return;
  var BUCKET = 'guidebook', ready = false, busy = false, frameUrl = '';

  var st = document.createElement('style');
  st.textContent =
    '#view-guide .gb-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}' +
    '#view-guide .gb-top h1{margin:0;font-size:22px;font-weight:700}' +
    '#view-guide .gb-btns{display:flex;gap:8px;flex:none}#view-guide .gb-btns button{min-height:44px}' +
    '#guide-go{display:inline-flex;align-items:center;min-height:34px;padding:0 13px;margin-left:auto;margin-right:8px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}' +
    '#guide-go:hover{background:var(--surface-soft)}#guide-go[aria-pressed=true]{background:var(--text);color:var(--bg);border-color:var(--text)}body.cleaner-mode #guide-go{display:none}' +
    '#guide-go~#cms-go,#guide-go~#theme-seg{margin-left:0!important}' +
    // 휴대폰은 자리가 좁아 화면 밝기 단추를 하나로 줄입니다 (누르면 반대로 바뀜)
    '@media(max-width:768px){#guide-go{padding:0 6px;margin-right:0}.admin-topbar:has(#guide-go){gap:5px!important}.admin-topbar:has(#guide-go) .tb-admin{display:none}#guide-go~#theme-seg button.on{display:none}#guide-go~#theme-seg{padding:0;border-radius:9px}#guide-go~#theme-seg button{padding:0;width:34px;min-height:34px;justify-content:center}.admin-topbar:has(#guide-go) :is(#theme-seg,#pk-top,#topbar-logout){margin:0!important}}' +
    '#gb-frame{display:block;width:100%;border:1px solid var(--border);border-radius:10px;background:#fff;height:400px}' +
    '#gb-msg{padding:40px 0;text-align:center;font-size:15px;line-height:1.7}#gb-msg button{margin-top:12px;min-height:44px}' +
    '#view-guide [hidden]{display:none!important}' +
    '@media(max-width:768px){#view-guide .gb-top{margin-bottom:10px}html:has(#guide-go[aria-pressed=true]),html:has(#guide-go[aria-pressed=true]) body{height:100%;overflow:hidden!important}#view-guide:not([style*="none"]){position:fixed;left:0;right:0;display:flex!important;flex-direction:column;background:var(--bg);z-index:5}#view-guide .gb-top{margin:0;padding:4px 14px 10px}#gb-frame{flex:1;min-height:0;height:auto;border-width:1px 0;border-radius:0}}';
  document.head.append(st);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'guide-go'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '매뉴얼북';
  (document.getElementById('cms-go') || seg).before(btn);

  var sec = document.createElement('section');
  sec.id = 'view-guide'; sec.style.display = 'none';
  sec.innerHTML = '<div class="gb-top"><h1>매뉴얼북</h1><div class="gb-btns"><button type="button" class="btn btn-secondary" id="gb-pdf">PDF 받기</button><button type="button" class="btn btn-secondary" id="gb-close">닫기</button></div></div><div id="gb-msg"></div><iframe id="gb-frame" title="StayBUT 매뉴얼북" hidden></iframe>';
  main.append(sec);
  var msg = sec.querySelector('#gb-msg'), frame = sec.querySelector('#gb-frame'), pdf = sec.querySelector('#gb-pdf');

  // 틀 높이를 화면에 남은 만큼으로 맞춥니다 (휴대폰은 아래 메뉴만큼 뺌)
  function fit() {
    if (sec.style.display === 'none') return;
    if (matchMedia('(max-width:768px)').matches) {   // 휴대폰: 위 단추와 아래 메뉴 사이에 고정
      scrollTo(0, 0);
      sec.style.top = document.querySelector('.admin-topbar').getBoundingClientRect().bottom + 'px';
      sec.style.bottom = document.querySelector('.sidebar').offsetHeight + 'px';
      frame.style.height = ''; sec.style.marginBottom = ''; return;
    }
    sec.style.marginBottom = '0px';
    frame.style.height = Math.max(320, Math.floor(innerHeight - frame.getBoundingClientRect().top - scrollY - 24)) + 'px';
    var over = document.documentElement.scrollHeight - innerHeight;   // 바깥 화면은 움직이지 않게
    if (over > 0 && over < 120) sec.style.marginBottom = -over + 'px';
  }
  addEventListener('resize', fit);
  addEventListener('scroll', function () {   // 아이폰에서 목차를 누를 때 바깥 화면이 밀리는 것을 되돌립니다
    if (scrollY && sec.style.display !== 'none' && matchMedia('(max-width:768px)').matches) scrollTo(0, 0);
  }, { passive: true });

  async function get(name) {
    var r = await db.storage.from(BUCKET).download(name);
    if (r.error || !r.data) throw r.error || new Error('empty');
    return r.data;
  }
  async function load() {
    if (ready || busy) { fit(); return; }
    busy = true; frame.hidden = true; msg.hidden = false; msg.textContent = '매뉴얼북을 불러오는 중입니다.';
    try {
      var html = await (await get('guidebook.html')).text();
      frameUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      frame.onload = function () {
        // 바깥 사이트 링크는 새 창으로 엽니다
        try {
          frame.contentDocument.addEventListener('click', function (e) {
            var a = e.target.closest && e.target.closest('a[href^="http"]');
            if (a) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); }
          });
        } catch (x) {}
      };
      frame.src = frameUrl; msg.hidden = true; frame.hidden = false; ready = true;
    } catch (e) {
      msg.innerHTML = '매뉴얼북을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.<br><button type="button" class="btn btn-secondary">다시 불러오기</button>';
      msg.querySelector('button').onclick = load;
    }
    busy = false; fit();
  }
  pdf.onclick = async function () {
    if (pdf.disabled) return;
    pdf.disabled = true; pdf.textContent = '받는 중';
    var label = 'PDF 받기';
    try {
      var u = URL.createObjectURL(new Blob([await get('guidebook.pdf')], { type: 'application/pdf' }));
      var a = document.createElement('a'); a.href = u; a.download = 'StayBUT_매뉴얼북.pdf';
      document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    } catch (e) { label = '다시 받기'; }
    pdf.disabled = false; pdf.textContent = label;
  };

  var back = 'dashboard';
  function show() {
    var on = document.querySelector('.sidebar .nav-item.active[data-view]'); if (on) back = on.dataset.view;
    try { history.replaceState(null, '', '#guide'); } catch (e) {}
    document.querySelectorAll('.nav-item').forEach(function (i) { i.classList.remove('active'); });
    document.querySelectorAll('section[id^="view-"]').forEach(function (s) { s.style.display = s === sec ? 'block' : 'none'; });
    btn.setAttribute('aria-pressed', 'true'); scrollTo(0, 0); fit(); load();
  }
  function close() { var n = document.querySelector('.sidebar .nav-item[data-view="' + back + '"]'); if (n) n.click(); }
  btn.onclick = function () { if (sec.style.display === 'none') show(); else close(); };
  sec.querySelector('#gb-close').onclick = close;
  new MutationObserver(function () { if (sec.style.display === 'none') btn.setAttribute('aria-pressed', 'false'); }).observe(sec, { attributes: true, attributeFilter: ['style'] });
  addEventListener('hashchange', function () { if (location.hash === '#guide') show(); });
  var first = location.hash === '#guide';   // 매뉴얼북을 보다가 새로고침하면 그대로 다시 엽니다

  // 로그아웃하면 받아 둔 내용도 지웁니다
  db.auth.onAuthStateChange(function (ev, ses) {
    if (first && ses && (ev === 'INITIAL_SESSION' || ev === 'SIGNED_IN')) { first = false; setTimeout(show, 600); }
    if (ev !== 'SIGNED_OUT') return;
    frame.removeAttribute('src'); frame.hidden = true; ready = false;
    if (frameUrl) { URL.revokeObjectURL(frameUrl); frameUrl = ''; }
  });
})();
