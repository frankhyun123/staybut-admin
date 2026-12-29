/* 표나 글을 그림으로 그린다. 숫자는 서버가 준 글자 그대로 쓴다. 주간 청소 카드(weekcard.js)와 같은 검정 머리말 */
(function () {
  'use strict';
  var FT = "'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif", P = 20, HEAD = 84;
  function pen() { return document.createElement('canvas').getContext('2d'); }
  function make(W, H) { var c = document.createElement('canvas'); c.width = Math.round(W * 3); c.height = Math.round(H * 3); var x = c.getContext('2d'); x.scale(3, 3); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; return x; }
  function put(x, s, px, y, font, color, al) { x.font = font + ' ' + FT; x.fillStyle = color; x.textAlign = al || 'left'; x.fillText(s, px, y); }
  function wrap(x, s, w) { var L = []; String(s).split('\n').forEach(function (p) { var l = ''; p.split(/( )/).forEach(function (k) { while (x.measureText(l + k).width > w) { if (l.trim() && x.measureText(k).width <= w) { L.push(l.trimEnd()); l = ''; k = k.trimStart(); } else { var i = 1; while (i < k.length && x.measureText(l + k.slice(0, i + 1)).width <= w) i++; L.push(l + k.slice(0, i)); k = k.slice(i); l = ''; } } l += k; }); L.push(l.trimEnd()); }); return L; }
  async function head(x, W, t, s) {
    var im = window.wkLogo ? await window.wkLogo() : null, tx = P; x.fillStyle = '#000'; x.fillRect(0, 0, W, HEAD);
    if (im) { x.drawImage(im, 20, 17, 50, 50); tx = 86; }
    put(x, t, tx, 40, '700 22px', '#fff'); put(x, s || '', tx, 63, '400 14px', '#bdbdb8');
  }
  /* d: 제목 title, 작은 글 sub, 큰 숫자 label·big·bigsub, 표 cols·rows·sum, 아래 글 note */
  window.sheetCard = async function (d) {
    var m = pen(), all = [d.cols].concat(d.rows, d.sum ? [d.sum] : []), G = 22, R = 38;
    m.font = '700 15px ' + FT; var w = d.cols.map(function (_, i) { return Math.max.apply(null, all.map(function (r) { return Math.ceil(m.measureText(r[i] == null ? '' : r[i]).width); })); });
    m.font = '700 22px ' + FT; var tw = m.measureText(d.title).width + 106; m.font = '400 14px ' + FT; tw = Math.max(tw, m.measureText(d.sub || '').width + 106);
    var base = w.reduce(function (a, b) { return a + b; }, 0) + G * (w.length - 1) + P * 2, W = Math.ceil(Math.max(460, base, tw)), gap = G + (W - base) / (w.length - 1);
    m.font = '400 13px ' + FT; var N = d.note ? wrap(m, d.note, W - P * 2) : [], TOP = HEAD + 106, H = TOP + 34 + d.rows.length * R + (d.sum ? 42 : 0) + (N.length ? N.length * 20 + 22 : 0);
    await document.fonts.ready; var x = make(W, H), y = HEAD; await head(x, W, d.title, d.sub);
    put(x, d.label || '', P, y + 28, '400 14px', '#5e5e5e'); put(x, d.big || '', P, y + 62, '700 28px', '#1b1b1b'); put(x, d.bigsub || '', P, y + 88, '400 14px', '#5e5e5e');
    function row(r, yy, font, color) { var px = P; r.forEach(function (s, i) { s = s == null ? '' : s; var c = s === '판매' || s === '확인 전' ? '#767676' : color; if (i) { px += w[i]; put(x, s, px, yy, c === color ? font : '400 14px', c, 'right'); } else { put(x, s, px, yy, font, color); px += w[0]; } px += gap; }); }
    y = TOP; x.fillStyle = '#F4F4F2'; x.fillRect(0, y, W, 34); row(d.cols, y + 22, '400 13px', '#5e5e5e'); y += 34;
    d.rows.forEach(function (r, i) { if (i) { x.fillStyle = '#e6e6e2'; x.fillRect(0, y, W, 1); } row(r, y + 24, '500 15px', '#1b1b1b'); y += R; });
    if (d.sum) { x.fillStyle = '#111'; x.fillRect(0, y, W, 42); row(d.sum, y + 27, '700 15px', '#fff'); y += 42; }
    N.forEach(function (s, i) { put(x, s, P, y + 26 + i * 20, '400 13px', '#5e5e5e'); });
    return x.canvas;
  };
  /* 표로 만들 수 없는 답은 글 그대로 그림에 담는다 */
  window.textCard = async function (title, sub, text) {
    var W = 460, m = pen(); m.font = '500 16px ' + FT; var L = wrap(m, text, W - P * 2), H = HEAD + 44 + L.length * 26; await document.fonts.ready;
    var x = make(W, H); await head(x, W, title, sub); L.forEach(function (s, i) { put(x, s, P, HEAD + 40 + i * 26, '500 16px', '#1b1b1b'); }); return x.canvas;
  };
})();
