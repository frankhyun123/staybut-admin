/* [2026-12-17] 어드민 위쪽 'CMS' 버튼. 대표 계정에만 보인다. 실제 잠금은 서버(cms_tenant)가 한다. */
(function () {
  'use strict';
  var bar = document.querySelector('.admin-topbar'), seg = document.getElementById('theme-seg'); if (!bar || !seg || typeof db === 'undefined') return;
  var s = document.createElement('style'); s.textContent = '#cms-go{display:inline-flex;align-items:center;min-height:34px;padding:0 13px;margin-left:auto;margin-right:10px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}#cms-go:hover{background:var(--surface-soft)}#cms-go[hidden],body.cleaner-mode #cms-go{display:none}#cms-go:not([hidden])+#theme-seg{margin-left:0!important}@media(max-width:768px){#cms-go{padding:0 9px;margin-right:0}.admin-topbar:has(#cms-go:not([hidden])) .tb-admin{display:none}.admin-topbar:has(#cms-go:not([hidden])){gap:5px!important}.admin-topbar:has(#cms-go:not([hidden])) :is(#theme-seg,#pk-top,#topbar-logout){margin:0!important}}';
  var a = document.createElement('a'); a.id = 'cms-go'; a.href = '/cms.html'; a.textContent = 'CMS'; a.hidden = true; document.head.append(s); seg.before(a);
  async function check() { var r; try { r = await db.rpc('cms_access'); } catch (e) { return; } a.hidden = !(r && r.data && r.data.owner); }
  db.auth.onAuthStateChange(function (ev, ses) { if (!ses) a.hidden = true; else if (ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') setTimeout(check, 0); });
})();
