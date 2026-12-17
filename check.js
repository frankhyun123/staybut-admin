/* [2026-12-17] 예약 점검 버튼 — 누르면 호스택스와 어드민 예약을 대조합니다. 읽기만 하고 아무것도 바꾸지 않습니다.
   비교는 DB 함수 hostex_check() 가 합니다 (hostex_compare 뷰 + 마지막 확인 시각). */
(function () {
  'use strict';
  var CH = { 'booking.com': '부킹닷컴', booking: '부킹닷컴', airbnb: '에어비앤비', agoda: '아고다', expedia: '익스피디아', hostex_direct: '호스택스 직접 입력' };
  var HOW = {
    '어드민에 없음': '호스택스에는 있는데 어드민에 없습니다. 어드민에 예약을 등록해 주세요.',
    '호스택스만 취소': '호스택스에서 취소됐는데 어드민에는 살아 있습니다. 어드민에서 취소해 주세요.',
    '어드민만 취소': '어드민에서는 취소인데 호스택스에는 살아 있습니다. 실제 취소됐는지 확인해 주세요.',
    '호스택스에 없음': '어드민에는 있는데 호스택스에 없습니다. 채널에서 예약이 살아 있는지 확인해 주세요.',
    '여러 객실 예약 확인': '방을 여러 개 잡은 예약입니다. 객실별로 등록됐는지 확인해 주세요.',
    '날짜 다름': '체크인·체크아웃 날짜가 다릅니다.', '객실 다름': '배정된 객실이 다릅니다.',
    '호스택스 객실 확인': '호스택스에 객실이 정해지지 않았습니다.', '금액 다름': '금액이 다릅니다.'
  };
  var css = '.rck-bg{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,20,35,.5)}' +
    '.rck{display:flex;flex-direction:column;width:100%;max-width:560px;max-height:88vh;border-radius:14px;background:var(--surface);color:var(--text);overflow:hidden;word-break:keep-all}' +
    '.rck-h{display:flex;align-items:center;padding:14px 18px;border-bottom:1px solid var(--border);font-size:17px;font-weight:700}.rck-h button{margin-left:auto;min-width:44px;min-height:40px;border:0;background:none;color:var(--text-soft);font:inherit;font-size:14px;cursor:pointer}' +
    '.rck-b{padding:18px;overflow-y:auto;font-size:14.5px;line-height:1.6}.rck-s{font-size:19px;font-weight:700;line-height:1.4}.rck-s.ok{color:#15803D}.rck-s.bad{color:#B42318}html[data-theme="dark"] .rck-s.ok{color:#7fc06c}html[data-theme="dark"] .rck-s.bad{color:#ff9a8d}' +
    '.rck-m{margin-top:2px;color:var(--text-soft);font-size:13.5px}.rck-i{border-top:1px solid var(--border);padding-bottom:2px}.rck-i:first-of-type{margin-top:14px}.rck-i[open]{padding-bottom:16px}.rck-l{flex:none}.rck-t{font-weight:700}.rck-k{margin-left:auto;color:#B42318;font-size:13.5px;font-weight:600}html[data-theme="dark"] .rck-k{color:#ff9a8d}.rck-x{flex:none;width:22px;height:22px;border-radius:50%;background:#B42318;color:#fff;font-size:14px;font-weight:800;line-height:22px;text-align:center}.rck-go{display:inline-flex;align-items:center;min-height:44px;margin-top:12px;padding:0 16px;border-radius:9px;background:#1D4ED8;color:#fff;font-weight:700;text-decoration:none}' +
    '.rck summary{min-height:56px;padding:12px 0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;cursor:pointer;list-style:none}.rck summary::-webkit-details-marker{display:none}' +
    '#rck-btn{flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin:-8px -8px -8px 0;padding:0;border:0;border-radius:50%;background:none;color:var(--text);cursor:pointer}#rck-btn:hover{background:rgba(127,127,127,.14)}#rck-btn:focus-visible{outline:2px solid #2563EB;outline-offset:-4px}' +
    '#rck-btn svg{width:22px;height:22px}#rck-btn:disabled svg{animation:rck-spin .9s linear infinite}@keyframes rck-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#rck-btn:disabled svg{animation:none;opacity:.4}}';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function won(n) { return n == null ? '없음' : Math.round(n).toLocaleString('ko-KR') + '원'; }
  function md(d) { return d ? d.slice(5).replace('-', '/') : '?'; }

  var card = document.querySelector('#new-arrivals-card .data-card-header');
  if (!card || typeof db === 'undefined') return;
  var st = el('style'); st.textContent = css; document.head.append(st);
  var btn = el('button'); btn.title = '예약 점검'; btn.setAttribute('aria-label', '예약 점검');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4L4 9"/><path d="M4 4.5V9h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4l1.7-2"/><path d="M20 19.5V15h-4.5"/></svg>';
  btn.id = 'rck-btn'; btn.type = 'button'; card.append(btn);
  btn.addEventListener('click', async function () {
    btn.disabled = true;
    var r; try { r = await db.rpc('hostex_check'); } catch (e) { r = { error: e }; }
    btn.disabled = false;
    show(r.error ? null : r.data);
  });

  function show(d) {
    var bg = el('div', 'rck-bg'), box = el('div', 'rck'), h = el('div', 'rck-h', '예약 점검 결과'), b = el('div', 'rck-b'), x = el('button', '', '닫기');
    bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-label', '예약 점검');
    function close() { bg.remove(); document.removeEventListener('keydown', esc); btn.focus(); }
    function esc(e) { if (e.key === 'Escape') close(); }
    x.type = 'button'; x.addEventListener('click', close); bg.addEventListener('click', function (e) { if (e.target === bg) close(); }); document.addEventListener('keydown', esc);
    h.append(x); box.append(h, b); bg.append(box);
    if (!d || !d.last_sync) b.append(el('div', 'rck-s bad', '점검하지 못했습니다'), el('div', 'rck-m', '인터넷 연결을 확인하고 다시 눌러주세요.'));
    else {
      var min = Math.max(0, Math.floor((Date.now() - Date.parse(d.last_sync)) / 60000)), stale = min > 10, bad = d.issues.length;
      b.append(stale ? el('div', 'rck-s bad', '호스택스 연결이 ' + (min < 120 ? min + '분' : Math.floor(min / 60) + '시간') + '째 멈췄습니다')
        : bad ? el('div', 'rck-s bad', bad + '건 확인이 필요합니다') : el('div', 'rck-s ok', '총 ' + d.checked + '건 일치'));
      if (stale) b.append(el('div', 'rck-m', '아래 결과는 멈추기 전 기준입니다. 그 뒤 들어온 예약은 빠져 있을 수 있습니다.'));
      /* 안 맞는 예약만: 채널 · 느낌표. 누르면 이유가 열리고 호스택스로 바로 간다 */
      d.issues.forEach(function (i) {
        var k = i.issue, code = i.channel_booking_code, g = el('details', 'rck-i'), u = el('summary'), w = el('span', 'rck-l'), q = el('span', 'rck-x', '!'), t = '';
        if (typeof channelLogo_ === 'function') w.innerHTML = channelLogo_(CH[i.channel_type] || ''); else w.textContent = CH[i.channel_type] || '';
        q.setAttribute('aria-hidden', 'true'); u.append(w, el('span', 'rck-t', (i.room ? i.room + '호 · ' : '') + md(i.checkin_date) + ' ~ ' + md(i.checkout_date)), el('span', 'rck-k', k), q);
        if (k === '객실 다름') t = '호스택스 ' + (i.hostex_room || '미정') + ' / 어드민 ' + (i.admin_room || '미정');
        if (k === '날짜 다름') t = '위 날짜는 호스택스 기준입니다.';
        if (k === '금액 다름') t = '호스택스 ' + won(i.hostex_amount) + ' / 어드민 ' + won(i.admin_amount);
        var go = el('a', 'rck-go', '호스택스에서 확인'); go.href = 'https://hostex.io/app/reservations'; go.target = '_blank'; go.rel = 'noopener noreferrer';
        g.append(u, el('div', 'rck-m', HOW[k] || ''));
        if (t) g.append(el('div', 'rck-m', t));
        if (code) { g.append(el('div', 'rck-m', '예약번호 ' + code + ' (버튼을 누르면 복사됩니다)')); go.addEventListener('click', function () { try { navigator.clipboard.writeText(code); } catch (e) {} }); }
        g.append(go); b.append(g);
      });
    }
    document.body.append(bg); x.focus();
  }
})();
