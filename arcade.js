/* ══════════════════════════════════════════════════════════════════
   STAY BUT · ARCADE 모드 — 운영 현황 게임 보드
   [2026-12-10] staybut_arcade_ocean.html 시안을 실제 운영 데이터로 연결했습니다.

   켜지는 조건  상단 토글에서 「아케이드」 → <html data-skin="arcade">
               라이트 / 다크에서는 이 파일이 아무것도 그리지 않습니다.
   데이터      기존 어드민과 같은 Supabase 클라이언트(db)·같은 표를 읽기만 합니다.
               bookings · rooms · cleaning_tasks · app_settings(revenue_targets)
               매출 = 게스트 결제액(gross_amount) · 체크인 기준 · 취소 제외
               (목표 관리 탭의 goalCompute_ 를 그대로 써서 숫자가 같게 나옵니다)
   쓰는 곳     딱 하나 — TARGET CHECK 과녁 기록(app_settings: arcade_target_checks).
               예약 표(bookings)의 상태·체크인·체크아웃은 절대 바꾸지 않습니다.

   보드 위치   운영 현황  배너·핵심 지표 · 02 STAY BUT HOTEL · 03 TARGET CHECK + STATION
               매출 분석  01 OCEAN RUN
               예약 관리  04 STAY CINEMA (2박 이상은 띠로 이어지고 IN·OUT 표시)
               청소 관리  05 CLEANING QUEST
               목표 관리  06 FINAL STAGE (위에서 고른 달 기준)
               각 탭 제목 바로 아래에 arcade.js 가 자리(.arcade-board)를 만들어 넣습니다.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const TEN = '00000000-0000-0000-0000-000000000001';   // 성수 tenant (Desert 지점 데이터와 섞이지 않게)
  const CHECKIN_TIME = '16:00';                          // 기본 입실 시각
  const CHECKOUT_TIME = '11:00';                         // 기본 퇴실 시각 (어드민 「오늘」 카드 표기와 같게)
  const CHECKS_KEY = 'arcade_target_checks';             // 과녁 기록 — app_settings 한 줄
  const CINEMA_DAYS = 14;
  const DW = ['일', '월', '화', '수', '목', '금', '토'];
  const CH_STYLE = {                                     // 시안의 채널 색 그대로
    booking: { label: '부킹닷컴', color: '#79acff' },
    airbnb: { label: '에어비앤비', color: '#ff8c9c' },
    expedia: { label: '익스피디아', color: '#ffc66e' },
    agoda: { label: '아고다', color: '#b39af8' },
    other: { label: '직접예약', color: '#69d9ad' },
  };
  const CH_ORDER = ['booking', 'airbnb', 'expedia', 'agoda', 'other'];

  // ── 작은 도구들 ─────────────────────────────────────────────────
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '₩' + Math.round(Number(n) || 0).toLocaleString('ko-KR');
  const man = (n) => { const v = Math.round((Number(n) || 0) / 10000); return v.toLocaleString('ko-KR') + '만'; };
  const pct1 = (n) => (Math.round(n * 10) / 10).toFixed(1) + '%';
  const p2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const md = (s) => `${Number(s.slice(5, 7))}.${p2(Number(s.slice(8, 10)))}`;
  const chKey = (name) => (typeof channelBadge_ === 'function' ? channelBadge_(name).key : 'other');
  const roomNo = (r) => String((r && r.room_number) || '');
  const isActive = () => document.documentElement.getAttribute('data-skin') === 'arcade';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 성수 객실만 (rooms 표에 Desert 지점 객실도 있습니다)
  function seongsuRooms() {
    const all = (typeof cachedRooms !== 'undefined' && cachedRooms) ? cachedRooms : [];
    return all.filter(r => r.is_active !== false && (!r.tenant_id || r.tenant_id === TEN))
      .sort((a, b) => roomNo(a).localeCompare(roomNo(b)));
  }

  // ── 그림 조각 (시안의 SVG 그대로 · 외부 이미지 없음) ───────────────
  const SYMBOLS = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><symbol id="ab-sym-boat" viewBox="0 0 48 32"><g shape-rendering="crispEdges"><path fill="#061121" d="M1 21h5v-4h7v-5h9V6h13v6h5v5h7v7h-6v4H12v-3H1z"/><path fill="#e9faff" d="M5 20h38v3h-4v3H13v-3H5z"/><path fill="currentColor" d="M9 21h32v3h-4v2H14v-2H9zM16 14h25v5H16zM23 7h12v3H23z"/><path fill="#a3e9ff" d="M24 10h11v6H24zM36 14h4v2h-4z"/><path fill="#0b385b" d="M29 11h5v5h-5z"/><path fill="#fff" d="M12 17h9v3h-9zM39 19h4v2h-4z"/><path fill="#66e9ff" d="M1 27h9v2H1zM12 29h13v2H12zM32 28h11v2H32z"/><rect x="25" y="3" width="2" height="4" fill="#e7faff"/><rect x="27" y="3" width="6" height="2" fill="currentColor"/></g></symbol><symbol id="ab-sym-seat" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="12" rx="3" fill="currentColor" fill-opacity="var(--fill,.86)" stroke="currentColor" stroke-width="1.3"/><path d="M4 10h2v6h12v-6h2v9H4z" fill="currentColor" fill-opacity="var(--fill,.86)" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2"/><path d="M7 19v3m10-3v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol></svg>`;
  const OCEAN = `<div class="ab-ocean-scape" aria-hidden="true"><svg viewBox="0 0 620 90" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="620" height="90" fill="#07142d"/><g fill="#5078a3"><path d="M20 10h2v2h-2zm85 12h3v3h-3zm136-14h2v2h-2zm108 14h3v3h-3zm65-15h2v2h-2zm165 8h2v2h-2z"/></g><path fill="#e7f6c4" d="M73 8h13v5h5v15h-5v5H73v-5h-5V13h5z"/><path fill="#102d45" d="M0 51h30v-9h20v-6h25v8h21v7h70v-5h32v-8h30v6h25v7h54v-8h30v-7h27v9h44v6h212v39H0z"/><path fill="#173b50" d="M0 60h620v30H0z"/><g fill="#246783"><path d="M12 67h54v2H12zm103 9h75v2h-75zm95-12h45v2h-45zm130 13h93v2h-93zm109-10h36v2h-36z"/></g><path fill="#1d5360" d="M497 68h123v22H497z"/><path fill="#12283b" d="M530 70h90v6h-90z"/><path fill="#d2e4e5" d="M556 27h16l5 41h-26z"/><path fill="#ed626c" d="M553 44h22v8h-22zM551 60h26v8h-26z"/><path fill="#ffe195" d="M550 20h27v10h-27z"/><path fill="#e86876" d="M548 19h31v-4h-6v-5h-19v5h-6z"/><path fill="#ffe195" opacity=".20" d="M550 22 363 0h-74l261 29z"/><path fill="#75f5e2" d="M588 64h16v3h-16z"/><rect x="585" y="50" width="22" height="13" fill="#142c4f" stroke="#65d4df"/><text x="596" y="59" text-anchor="middle" font-size="7" font-weight="bold" font-family="monospace" fill="#fff">PORT</text></svg><span>STAY BUT HARBOR</span><b>MONTHLY VOYAGE</b></div>`;
  const RAIL = `<div class="ab-rail-scene" aria-hidden="true"><svg viewBox="0 0 440 250" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="440" height="250" fill="#0a1737"/><path d="M0 60h440v116H0z" fill="#142a4e"/><path d="M0 0h440v22L0 77z" fill="#25385d"/><path d="M0 20 440 0M0 49 440 13M0 76 440 34" stroke="#49688e" stroke-width="4"/><g fill="#49678d"><path d="M16 58h8v138h-8zm111-18h7v129h-7zm290-27h8v145h-8z"/></g><path d="M0 180h440v70H0z" fill="#172a4b"/><path d="M0 205 440 160v90H0z" fill="#394d68"/><path d="M0 213 440 166" stroke="#f4d078" stroke-width="6" stroke-dasharray="9 5"/><path d="M0 243 440 187M0 225 440 174" stroke="#8ba5bc" stroke-width="3"/><path d="M0 234 440 181" stroke="#263248" stroke-width="8" stroke-dasharray="4 16"/><rect x="32" y="62" width="146" height="42" fill="#06172c" stroke="#6de6ff" stroke-width="2"/><text x="105" y="78" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="12" fill="#e3fcff">STAY BUT</text><text x="105" y="94" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="13" fill="#e3fcff">STATION</text><g fill="#ffcf79"><rect x="39" y="33" width="18" height="5"/><rect x="238" y="15" width="22" height="5"/></g><g class="ab-pixel-train"><path d="M0 111h234l49 12 17 22v44l-33 9H0z" fill="#cbd9ef" stroke="#071225" stroke-width="3"/><path d="M0 115h232l37 12 14 17H0z" fill="#ecf5ff"/><path d="M0 145h300v14H0z" fill="#6c80ed"/><path d="M0 163h300v18H0z" fill="#354ca4"/><path d="M0 183h300l-25 11H0z" fill="#182947"/><g fill="#132c52" stroke="#8cb9e8" stroke-width="2"><rect x="12" y="126" width="36" height="19"/><rect x="58" y="126" width="36" height="19"/><rect x="104" y="126" width="36" height="19"/><rect x="150" y="126" width="36" height="19"/><rect x="196" y="126" width="31" height="19"/><path d="M235 130h30l19 17h-49z"/></g><g fill="#f8d885"><rect x="16" y="130" width="13" height="12"/><rect x="62" y="130" width="13" height="12"/><rect x="108" y="130" width="13" height="12"/><rect x="154" y="130" width="13" height="12"/><rect x="200" y="130" width="13" height="12"/></g><path d="M235 151h65v36l-25 8h-40z" fill="#203d81"/><path d="M241 154h48v15h-48z" fill="#10233f"/><rect x="242" y="177" width="11" height="6" fill="#ffe4a0"/><rect x="283" y="177" width="11" height="6" fill="#ffe4a0"/><path d="M12 191h27v8H12zm172 0h27v8h-27zm72 1h20v8h-20z" fill="#080e22"/></g><rect x="345" y="75" width="71" height="34" fill="#0a1730" stroke="#e9bc6d"/><text x="381" y="88" text-anchor="middle" fill="#f9d78f" font-family="monospace" font-weight="bold" font-size="9">PLATFORM</text><text x="381" y="102" text-anchor="middle" fill="#f9d78f" font-family="monospace" font-weight="bold" font-size="13">01</text><path d="M353 109h5v64h-5zm50 0h5v59h-5z" fill="#7896b5"/><g fill="#f5e0ac"><path d="M329 160h12v12h-12z"/><path d="M324 155h22v6h-22z" fill="#ee6f81"/><path d="M328 172h14v17h-14z" fill="#77a0ec"/><path d="M328 189h5v10h-5zm9 0h5v10h-5z" fill="#10182e"/><path d="M342 177h9v13h-9z" fill="#e8ba78"/></g></svg><span class="ab-rail-label">SEONGSU LINE · 01</span></div>`;
  const PLAYER = `<div class="ab-stage-player"><svg viewBox="0 0 24 28" shape-rendering="crispEdges"><path fill="#d9fa77" d="M8 0h8v4h4v4H4V4h4z"/><path fill="#f5d6aa" d="M6 8h12v8H6z"/><path fill="#18243a" d="M9 10h2v2H9zm5 0h2v2h-2z"/><path fill="#79acff" d="M4 16h16v8H4z"/><path fill="#e9f3ff" d="M5 24h6v4H5zm8 0h6v4h-6z"/></svg></div>`;
  const TARGET_SVG = '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="4"/><path d="M14 0v6m0 16v6M0 14h6m16 0h6"/><path class="ab-hit" d="m8 14 4 4 8-9"/></svg>';
  const SOLD_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const FREE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ab-sym-seat"/></svg>';

  // ── 데이터 읽기 ──────────────────────────────────────────────────
  async function fetchAll() {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const today = ymd(t0);
    const mStart = new Date(t0.getFullYear(), t0.getMonth(), 1);
    const mEnd = new Date(t0.getFullYear(), t0.getMonth() + 1, 0);
    const ym = `${t0.getFullYear()}-${p2(t0.getMonth() + 1)}`;
    const winEnd = ymd(addDays(t0, CINEMA_DAYS));
    const wkS = addDays(t0, -((t0.getDay() + 6) % 7));
    const wkE = addDays(wkS, 6);

    const [monthRes, winRes, clRes, goal, checks] = await Promise.all([
      db.from('bookings')
        .select('id, checkin_date, gross_amount, channels(name)')
        .eq('tenant_id', TEN).neq('booking_status', 'cancelled')
        .gte('checkin_date', ymd(mStart)).lte('checkin_date', ymd(mEnd)),
      db.from('bookings')
        .select('id, room_id, checkin_date, checkout_date, nights, num_guests, guest_code, rooms(room_number), channels(name)')
        .eq('tenant_id', TEN).neq('booking_status', 'cancelled')
        .lt('checkin_date', winEnd).gte('checkout_date', today),
      db.from('cleaning_tasks')
        .select('id, status, assigned_to, payout_amount, extra_pay, scheduled_date, room_id, rooms(room_number), staff:assigned_to(name)')
        .eq('tenant_id', TEN).neq('status', 'not_needed')
        .gte('scheduled_date', ymd(wkS)).lte('scheduled_date', ymd(wkE)),
      (typeof goalCompute_ === 'function' ? goalCompute_(ym, 'rev').catch(() => null) : Promise.resolve(null)),
      readChecks(),
    ]);
    if (monthRes.error) throw monthRes.error;
    if (winRes.error) throw winRes.error;
    return {
      t0, today, ym, mStart, mEnd, wkS, wkE,
      month: monthRes.data || [], win: winRes.data || [],
      cleaning: clRes.error ? null : (clRes.data || []),
      goal, checks,
    };
  }

  async function readChecks() {
    try {
      const { data } = await db.from('app_settings').select('value').eq('key', CHECKS_KEY).maybeSingle();
      return JSON.parse((data && data.value) || '{}') || {};
    } catch (e) { return {}; }
  }
  // 과녁 기록만 저장합니다. 예약 상태는 건드리지 않습니다. 7일 지난 기록은 지웁니다.
  async function writeChecks(all) {
    const keep = {}; const cut = ymd(addDays(new Date(), -7));
    Object.keys(all).sort().forEach(k => { if (k >= cut && all[k] && all[k].length) keep[k] = all[k]; });
    const { error } = await db.from('app_settings').upsert({
      key: CHECKS_KEY, value: JSON.stringify(keep), updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return keep;
  }

  // ── 계산 ─────────────────────────────────────────────────────────
  function compute(D) {
    const rooms = seongsuRooms();
    const nowH = new Date().getHours() + new Date().getMinutes() / 60;
    const revenue = D.month.reduce((a, b) => a + (Number(b.gross_amount) || 0), 0);
    const g = D.goal || {};
    const target = Number(g.target || 0);
    const forecastExtra = Math.max(0, Number(g.forecast || 0) - Number(g.secured || 0));
    const forecast = revenue + forecastExtra;
    const daysLeft = Number(g.daysLeft || Math.round((D.mEnd - D.t0) / 86400000) + 1);

    // 채널별
    const byCh = {};
    D.month.forEach(b => {
      const k = chKey(b.channels && b.channels.name);
      (byCh[k] = byCh[k] || { val: 0, n: 0 }); byCh[k].val += Number(b.gross_amount) || 0; byCh[k].n++;
    });
    const known = new Set(((typeof cachedChannels !== 'undefined' && cachedChannels) || []).map(c => chKey(c.name)));
    const lanes = CH_ORDER.filter(k => known.has(k) || byCh[k]).map(k => ({
      key: k, ...CH_STYLE[k], val: (byCh[k] || {}).val || 0, n: (byCh[k] || {}).n || 0,
    }));

    // 오늘 객실 상태 — 어드민 「오늘」 카드와 같은 규칙 (중간일 재실 / 퇴실일 12시까지 / 입실일 16시부터)
    const T = D.today;
    const todayBk = D.win.filter(b => b.checkin_date <= T && b.checkout_date >= T);
    const clToday = (D.cleaning || []).filter(t => t.scheduled_date === T);
    const roomState = rooms.map(r => {
      const mine = todayBk.filter(b => b.room_id === r.id);
      const staying = mine.some(b => (b.checkin_date < T && b.checkout_date > T)
        || (b.checkout_date === T && b.checkin_date < T && nowH < 12)
        || (b.checkin_date === T && b.checkout_date > T && nowH >= 16));
      const arrival = mine.some(b => b.checkin_date === T);
      const departed = mine.some(b => b.checkout_date === T && b.checkin_date < T) && nowH >= 12;
      const cleanTask = clToday.find(t => t.room_id === r.id);
      const cleanDone = cleanTask && (cleanTask.status === 'completed' || cleanTask.status === 'done');
      let st = 'empty', label = '빈방';
      if (staying) { st = 'occupied'; label = '숙박중'; }
      else if (departed && !cleanDone && (cleanTask || arrival)) { st = 'cleaning'; label = '청소중'; }
      else if (arrival) { st = 'waiting'; label = '입실 대기'; }
      return { room: r, st, label };
    });

    // 입실·퇴실
    const arrivals = D.win.filter(b => b.checkin_date === T).sort((a, b) => roomNo(a.rooms).localeCompare(roomNo(b.rooms)));
    const departures = D.win.filter(b => b.checkout_date === T && b.checkin_date < T).sort((a, b) => roomNo(a.rooms).localeCompare(roomNo(b.rooms)));

    // 2주 좌석표
    const days = []; for (let i = 0; i < CINEMA_DAYS; i++) days.push(addDays(D.t0, i));
    const seat = {};
    rooms.forEach(r => {
      seat[r.id] = days.map(d => {
        const s = ymd(d);
        return D.win.find(b => b.room_id === r.id && b.checkin_date <= s && b.checkout_date > s) || null;
      });
    });
    let sold = 0, free = 0, hot = 0;
    rooms.forEach(r => seat[r.id].forEach((b, i) => {
      if (b) sold++; else { free++; const w = days[i].getDay(); if (w === 5 || w === 6) hot++; }
    }));

    return { rooms, nowH, revenue, target, forecast, daysLeft, lanes, roomState, arrivals, departures, days, seat, sold, free, hot, isPast: g.isPast };
  }

  // ── 그리기 ───────────────────────────────────────────────────────
  function section(id, wide, gameid, title, sub, tag, body, bodyCls) {
    return `<section class="ab-card${wide ? ' ab-wide' : ''}" id="ab-${id}"><header class="ab-head"><div><div class="ab-gameid">${gameid}</div><h2>${title}</h2>${sub ? `<div class="ab-muted ab-head-sub">${sub}</div>` : ''}</div>${tag ? `<span class="ab-tag">${tag}</span>` : ''}</header><div class="ab-body${bodyCls ? ' ' + bodyCls : ''}">${body}</div></section>`;
  }

  // ══ [2026-12-10 v2] 시안 이미지 기준으로 다시 그린 카드 ═══════════════
  //   객실 상태 · 예약 확인 미션 · STAY CINEMA · 청소 미션 · 월 목표 챌린지
  //   그림은 모두 아래 ART 의 문자 지도를 SVG 사각형으로 바꿔 그립니다 (외부 이미지 없음).
  const ART = {"staff": {"pal": {"R": "#e23b3b", "r": "#9e1f2a", "W": "#ffffff", "h": "#4a2a1a", "s": "#f5c9a0", "k": "#1a1a2e", "p": "#c8615a", "c": "#8b5a2b", "y": "#ffd23f", "n": "#26355e", "b": "#3b82f6"}, "rows": ["....RRRRRRR.......", "...RRRRRRRRR......", "...RRRyyRRRR......", "..rrrrrrrrrrrr....", "....hsssssssh.....", "....hskssksh......", "....sssssssss.....", "....sssppssss.....", ".....sssssss......", "...RRRRWWWRRRR....", "..RRRRRWbWRRRRR...", "..RRRRRWbWRRRccc..", "..RRRRRWbWRRcWWWc.", "..ssRRRRRRRRcWkWc.", "..ssRRRRRRRRcWWWc.", "....RRRRRRRRcWkWc.", "....RRRRyRRRcWWWc.", "....nnnnnnnnsccc..", "....nnnnnnnn......", "....nnnn.nnnn.....", "....nnnn.nnnn.....", "....nnnn.nnnn.....", "....nnnn.nnnn.....", "...kkkkk.kkkkk...."]}, "maid": {"pal": {"W": "#ffffff", "w": "#cfd8ea", "h": "#6b3a1e", "s": "#f5c9a0", "k": "#1a1a2e", "p": "#c8615a", "n": "#2b3a7a", "b": "#a0662b", "y": "#ffd23f", "Y": "#e0a72a"}, "rows": [".....wWWWWWw..........", "....WWWWWWWWW.........", "...hWWwWWwWWWh........", "...hhsssssssshh.......", "...hsskssskssh........", "...hsssssssssh........", "....sssppssss.........", ".....sssssss..........", "....nnnWWWnnn.....b...", "...nnnnWWWWnnn...b....", "..ssnnWWWWWWnnssb.....", "..ss.nWWWWWWnn.sb.....", ".....nWWWWWWn..b......", "....nnWWWWWWnnb.......", "....nnnWWWWnnbn.......", "...nnnnnnnnnbnnn......", "...nnnnnnnnbnnnn......", "..nnnnnnnnbnnnnnn.....", "..nnnnnnnbnnnnnnn.....", "......ss.b..ss........", "......ssb...ss........", "......sb....ss........", ".....kbkk..kkkk.......", "...yYyYy..............", "..yYyYyYy.............", "..YyYyYyY............."]}, "boss": {"pal": {"o": "#1d0b3a", "P": "#7b3fd1", "L": "#a46cf5", "D": "#5a2aa8", "S": "#14102e", "W": "#ffffff", "k": "#120818", "m": "#2a0a2a", "y": "#ffd23f", "F": "#c77dff", "f": "#8d4fe0", "r": "#ff4d6d", "g": "#ffe08a"}, "rows": ["..............oo..............", ".............oyyo.............", "..............oo..............", "...............o..............", ".....oooooooooooooooooooo.....", ".....oLLLLLLLLLLLLLLLLLLo.....", ".....oLSSSSSSSSSSSSSSSSLo.....", ".....oLSSSSSSSSSSSSSSSSLo.....", ".....oLSSSSSSSSSSSSSSSSLo.....", ".....oLLLLLLLLLLLLLLLLLLo.....", ".....oPPPPPPPPPPPPPPPPPPo.....", ".....oPkkPPPPPPPPPPPPkkPo.....", ".....oPPkkkPPPPPPPPkkkPPo.....", ".....oPPPkkkPPPPPPkkkPPPo.....", ".....oPWWWWrPPPPPPrWWWWPo.....", ".....oPWWWkkPPPPPPkkWWWPo.....", ".....oPWWWkkPPPPPPkkWWWPo.....", ".....oPPWWWPPPPPPPPWWWPPo.....", "..FF.oPPPPPPPPPPPPPPPPPPo.FF..", ".FFFFoPPmmmmmmmmmmmmmmPPoFFFF.", "FFfFFoPPmWmWmWmWmWmWmmPPoFFfFF", "FFfFFoPPmmmmmmmmmmmmmmPPoFFfFF", "FFFFFoPPmmWmWmWmWmWmWmPPoFFFFF", ".FFFoPPPPPPPPPPPPPPPPPPPPoFFF.", "....oPPyyPPyyPPyyPPyyPPPPo....", "....oPPyyPPyyPPyyPPyyPPPPo....", "....oPPPPPPPPPPPPPPPPPPPPo....", "....oPPyyPPyyPPyyPPyyPPPPo....", "....oPPyyPPyyPPyyPPyyPPPPo....", "....oPPPPPPPPPPPPPPPPPPPPo....", "....oDDDDDDDDggggDDDDDDDDo....", "....oDDDDDDDDggggDDDDDDDDo....", "....oooooooooooooooooooooo...."]}, "camera": {"pal": {"k": "#4a5070", "G": "#c9cede", "g": "#8d93a8", "y": "#ffd23f", "b": "#3b5bdb", "W": "#e8ecf7", "o": "#ff9f1c"}, "rows": ["..kkkk..kkkk......", ".kGGGGkkGGGGk.....", ".kGWWGkkGWWGk.....", ".kGGGGkkGGGGk.....", "..kkkk..kkkk......", "kkkkkkkkkkkkkk....", "kyyyyyyyyyyyykkk..", "kyggggggggggykbbk.", "kyggogggggggyykbbk", "kyggggggggggykbbk.", "kyyyyyyyyyyyykkk..", "kkkkkkkkkkkkkk....", ".....k..k.........", "....k....k........", "...k......k......."]}, "reel": {"pal": {"k": "#1a1a2e", "y": "#ffd23f", "Y": "#c9971b", "o": "#ff9f1c"}, "rows": ["....kkkkkk....", "..kkyyyyyykk..", ".kyyYYyyYYyyk.", ".kyYkkyykkYyk.", "kyyYkkyykkYyyk", "kyyyyyokyyyyyk", "kyyyyokkoyyyyk", "kyyyyyokyyyyyk", "kyyYkkyykkYyyk", ".kyYkkyykkYyk.", ".kyyYYyyYYyyk.", "..kkyyyyyykk..", "....kkkkkk...."]}, "i_building": {"pal": {"b": "#5cd9ff", "y": "#ffd23f", "k": "#0b1530"}, "rows": ["...bbbbbb...", "...byybyb...", "...bbbbbb...", "bbbbyybybbbb", "byybbbbbbyyb", "bbbbyybybbbb", "byybbbbbbyyb", "bbbbyybybbbb", "byybbkkbbyyb", "bbbbbkkbbbbb"]}, "i_target": {"pal": {"r": "#ff5c8a", "W": "#ffffff"}, "rows": [".....rr.....", "...rrrrrr...", "..rr....rr..", ".r...rr...r.", ".r..r..r..r.", "rr.r.WW.r.rr", "rr.r.WW.r.rr", ".r..r..r..r.", ".r...rr...r.", "..rr....rr..", "...rrrrrr...", ".....rr....."]}, "i_popcorn": {"pal": {"W": "#ffffff", "y": "#ffe08a", "r": "#e23b3b"}, "rows": ["..WyW.WyW...", ".WWWWWWWWW..", "WyWWyWWyWW..", ".WWWWWWWWW..", ".rWrWrWrWr..", ".rWrWrWrWr..", "..WrWrWrW...", "..rWrWrWr...", "..WrWrWrW...", "...rWrWr...."]}, "i_broom": {"pal": {"b": "#c08040", "y": "#ffd23f", "Y": "#d99a1e", "g": "#7cfc9a"}, "rows": ["..........b.", ".........b..", "........b...", ".......b....", "......b.....", "....yyb.....", "...yYyYy....", "..yYyYyYy...", ".yYyYyYy....", "yYyYyYy.....", ".yYyY......."]}, "i_trophy": {"pal": {"y": "#ffd23f", "Y": "#d99a1e", "k": "#6b4a10"}, "rows": ["yyyyyyyyyyyy", "yYyyyyyyyyYy", "y.yyyyyyyy.y", "y.yyyyyyyy.y", ".yyyyyyyyyy.", "...yyyyyy...", "....yYYy....", ".....yy.....", ".....yy.....", "...kkkkkk...", "..kkkkkkkk.."]}, "crown": {"pal": {"y": "#ffd23f", "Y": "#d99a1e", "r": "#ff4d6d"}, "rows": ["y....y....y", "yy..yyy..yy", "yyy.yry.yyy", "yyyyyyyyyyy", "yYyYyYyYyYy", "yyyyyyyyyyy"]}, "moon": {"pal": {"y": "#ffe9a8", "Y": "#f5c84b"}, "rows": ["...yyyy.", ".yyyy...", "yyyy....", "yyyY....", "yyyY....", "yyyyY...", ".yyyyyy.", "...yyyy."]}, "st_sparkle": {"pal": {"c": "currentColor"}, "rows": ["...c.......", "...c.......", ".ccccc..c..", "...c...ccc.", "...c....c..", "......c....", ".....ccc...", "......c...."]}, "st_clock": {"pal": {"c": "currentColor"}, "rows": ["..ccccc..", ".c.....c.", "c...c...c", "c...c...c", "c...ccc.c", "c.......c", ".c.....c.", "..ccccc.."]}, "st_bed": {"pal": {"c": "currentColor"}, "rows": ["c..........", "c.cc.......", "c.cc.ccccc.", "ccccccccccc", "ccccccccccc", "c.........c"]}, "st_bedo": {"pal": {"c": "currentColor"}, "rows": ["...........", ".ccccccccc.", ".c.......c.", "ccccccccccc", "c.........c", "c.........c"]}, "guest": {"pal": {"k": "#3a1f10"}, "rows": ["..kkk..", "..kkk..", "...k...", ".kkkkk.", "k.kkk.k", "..kkk..", "..k.k.."]}, "bus": {"pal": {"y": "#ffd23f"}, "rows": [".yyyyyyyyyy.", "yy.yy.yy.yyy", "yy.yy.yy.yyy", "yyyyyyyyyyyy", "yyyyyyyyyyyy", ".yy......yy."]}};
  function pixRects(name) {
    const a = ART[name]; let r = '';
    a.rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        if (c === '.') { x++; continue; }
        let w = 1; while (row[x + w] === c) w++;
        r += `<rect x="${x}" y="${y}" width="${w}" height="1.02" fill="${a.pal[c]}"/>`;
        x += w;
      }
    });
    return r;
  }
  function pix(name, cls) {
    const a = ART[name];
    return `<svg class="${cls || ''}" viewBox="0 0 ${a.rows[0].length} ${a.rows.length}" shape-rendering="crispEdges" aria-hidden="true">${pixRects(name)}</svg>`;
  }
  function pixAt(name, x, y, s) { return `<g transform="translate(${x} ${y}) scale(${s})">${pixRects(name)}</g>`; }

  function card2(id, icon, title, sub, right, body, opts) {
    const o = opts || {};
    return `<section class="ab-card ab2-card${o.wide ? ' ab-wide' : ''} ${o.cls || ''}" id="ab-${id}"><header class="ab2-head">${icon ? `<span class="ab2-hicon">${icon}</span>` : ''}<div class="ab2-ht"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="ab2-hr">${right}</div>` : ''}</header><div class="ab2-body">${body}</div></section>`;
  }

  const ST_ICON = { cleaning: 'st_sparkle', waiting: 'st_clock', occupied: 'st_bed', empty: 'st_bedo' };

  // ── 객실 상태 — 건물 앞면에 객실 창문 5개를 한 줄로 ───────────────────
  function hotel2(C) {
    const rooms = C.roomState.map(s => {
      const n = esc(roomNo(s.room));
      return `<div class="ab2-room ab2-${s.st}" title="${n}호 · ${s.label}"><b class="ab2-plate">${n}</b><div class="ab2-win"><i></i><i></i>${s.st === 'occupied' ? pix('guest', 'ab2-guest') : ''}</div><span class="ab2-badge">${pix(ST_ICON[s.st], 'ab2-bicon')}<em>${s.label}</em></span></div>`;
    }).join('');
    const cnt = (st) => C.roomState.filter(s => s.st === st).length;
    const city = (side) => `<div class="ab2-city ab2-city-${side}" aria-hidden="true">${[62, 88, 48, 74, 56].map(h => `<i style="--h:${h}%"></i>`).join('')}</div>`;
    const body = `<div class="ab2-hotel">
        <div class="ab2-stars" aria-hidden="true"></div>${pix('moon', 'ab2-moon')}${city('l')}${city('r')}
        <div class="ab2-bldg">
          <div class="ab2-roofline"></div>
          <div class="ab2-sign">STAY BUT 성수</div>
          <div class="ab2-rooms">${rooms || '<div class="ab-empty">객실 정보를 불러오지 못했습니다</div>'}</div>
          <div class="ab2-lobby"><i></i><i class="ab2-door"></i><i></i></div>
        </div>
        <div class="ab2-tree ab2-tree-l" aria-hidden="true"></div><div class="ab2-tree ab2-tree-r" aria-hidden="true"></div>
        <div class="ab2-ground"></div>
      </div>
      <div class="ab2-legend"><span class="ab2-occupied">숙박중 ${cnt('occupied')}</span><span class="ab2-waiting">입실 대기 ${cnt('waiting')}</span><span class="ab2-cleaning">청소중 ${cnt('cleaning')}</span><span class="ab2-empty">빈방 ${cnt('empty')}</span></div>`;
    return card2('rooms', pix('i_building'), '객실 상태', '우리 숙소, 지금 객실 상황은?', '', body);
  }

  // ── 예약 확인 미션 — 역 그림 + 도착·출발 전광판 ───────────────────────
  const STATION_SCENE = (() => {
    const tiles = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 21}" y="232" width="20" height="10" fill="${i % 2 ? '#2f3b5c' : '#34416a'}"/>`).join('');
    return `<svg viewBox="0 0 160 260" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="160" height="260" fill="#0b1433"/>
      <rect y="0" width="160" height="18" fill="#1a2550"/>
      <path d="M0 18 L160 4 M0 32 L160 16 M0 46 L160 28" stroke="#3a4d82" stroke-width="3"/>
      <rect x="0" y="58" width="160" height="150" fill="#121d45"/>
      <g fill="#27407a">${[6, 46, 86, 126].map(x => `<rect x="${x}" y="64" width="26" height="14"/>`).join('')}</g>
      <g fill="#ffd96b" opacity=".5">${[9, 49, 89, 129].map(x => `<rect x="${x}" y="67" width="7" height="8"/>`).join('')}</g>
      <rect x="140" y="18" width="5" height="96" fill="#53618c"/><rect x="134" y="18" width="17" height="9" fill="#7b88b3"/>
      <circle cx="142" cy="36" r="15" fill="#ffd96b" opacity=".18"/><rect x="136" y="28" width="12" height="9" fill="#ffe7a0"/>
      <rect x="10" y="90" width="112" height="46" fill="#071030" stroke="#5cd9ff" stroke-width="3"/>
      <rect x="15" y="95" width="102" height="36" fill="none" stroke="#1f6fa8" stroke-width="1"/>
      <text x="66" y="110" text-anchor="middle" font-family="ui-monospace,monospace" font-weight="900" font-size="14" fill="#c9f6ff">STAY BUT</text>
      <text x="66" y="127" text-anchor="middle" font-family="ui-monospace,monospace" font-weight="900" font-size="14" fill="#c9f6ff">STATION</text>
      <g>
        <path d="M100 150 h44 l16 12 v64 h-74 v-62 z" fill="#dfe8f7"/>
        <rect x="90" y="166" width="70" height="26" fill="#1b2a55"/><rect x="94" y="170" width="28" height="18" fill="#2e4a8f"/><rect x="128" y="170" width="30" height="18" fill="#2e4a8f"/>
        <rect x="96" y="172" width="8" height="6" fill="#8fb5ff" opacity=".7"/>
        <rect x="86" y="196" width="74" height="8" fill="#3b5bdb"/><rect x="86" y="206" width="74" height="4" fill="#e23b3b"/>
        <rect x="94" y="214" width="10" height="6" fill="#ffe7a0"/><rect x="146" y="214" width="10" height="6" fill="#ffe7a0"/>
        <rect x="84" y="224" width="76" height="6" fill="#273050"/>
      </g>
      <rect x="0" y="226" width="160" height="34" fill="#28324f"/>${tiles}
      <rect x="0" y="226" width="160" height="4" fill="#ffd23f"/>
      ${pixAt('staff', 12, 170, 2.4)}
    </svg>`;
  })();

  function station2(D, C) {
    const checked = new Set((D.checks[D.today] || []));
    const row = (b, kind) => {
      const k = `${b.id}:${kind}`;
      const on = checked.has(k);
      const ch = CH_STYLE[chKey(b.channels && b.channels.name)] || CH_STYLE.other;
      const chName = (b.channels && b.channels.name) ? ch.label : '채널 미상';
      let status, cls;
      if (kind === 'in') { status = C.nowH >= 16 ? '입실 가능' : '입실 예정'; cls = C.nowH >= 16 ? 'ab2-pill-go' : 'ab2-pill-wait'; }
      else { const done = C.nowH >= 12; status = done ? '완료 ✓' : '퇴실 예정'; cls = done ? 'ab2-pill-done' : 'ab2-pill-wait'; }
      const room = roomNo(b.rooms) ? roomNo(b.rooms) + '호' : '객실 미정';
      const chTxt = kind === 'in' ? `${chName}${b.nights ? ' · ' + b.nights + '박' : ''}` : '체크아웃';
      return `<div class="ab-station-row ab2-row" data-bid="${esc(b.id)}" title="예약 상세 열기"><span class="ab2-time">${kind === 'in' ? CHECKIN_TIME : CHECKOUT_TIME}</span><span class="ab2-room-no">${esc(room)}</span><span class="ab2-ch">${esc(chTxt)}</span><span class="ab2-pill ${cls}">${status}</span><button type="button" class="ab-target-btn" data-key="${esc(k)}" aria-pressed="${on}" aria-label="${esc(room)} ${kind === 'in' ? '입실' : '퇴실'} 예약 확인 표시 전환">${TARGET_SVG}<span>${on ? '완료' : '확인'}</span></button></div>`;
    };
    const total = C.arrivals.length + C.departures.length;
    const nChecked = [...C.arrivals.map(b => `${b.id}:in`), ...C.departures.map(b => `${b.id}:out`)].filter(k => checked.has(k)).length;
    const all = total && nChecked === total;
    const body = `<div class="ab2-station">
        <div class="ab2-st-scene">${STATION_SCENE}</div>
        <div class="ab2-board">
          <div class="ab2-board-h">${pix('bus', 'ab2-bus')}<span>ARRIVALS &amp; DEPARTURES</span><b>도착 ${C.arrivals.length} / 출발 ${C.departures.length}</b></div>
          <div class="ab-mission-hud ab2-hud${all ? ' ab-cleared' : ''}"><div><b>${all ? '★ MISSION CLEAR!' : '◎ TARGET CHECK'}</b><small>${total ? '예약을 확인하면 과녁을 누르세요' : '오늘은 확인할 입실·퇴실이 없습니다'}</small></div><strong id="ab-missionCount">${nChecked} / ${total}</strong></div>
          <div class="ab-mission-meter ab2-meter"><i id="ab-missionFill" style="width:${total ? nChecked / total * 100 : 0}%"></i></div>
          <div class="ab2-sub">↓ 도착 ARRIVALS</div>
          ${C.arrivals.map(b => row(b, 'in')).join('') || '<div class="ab2-none">오늘 도착하는 손님이 없습니다</div>'}
          <div class="ab2-sub">↑ 출발 DEPARTURES</div>
          ${C.departures.map(b => row(b, 'out')).join('') || '<div class="ab2-none">오늘 출발하는 손님이 없습니다</div>'}
        </div>
      </div>
      <div class="ab-note">상태는 기본 체크인 ${CHECKIN_TIME} · 체크아웃 ${CHECKOUT_TIME} 기준입니다. 과녁은 「확인했다」는 기록만 남기며 실제 예약·체크인·체크아웃 상태는 바꾸지 않습니다. 줄을 누르면 예약 상세가 열립니다.</div>`;
    const title = `예약 확인 미션 <span class="ab2-tsub">/ TARGET CHECK</span>`;
    return card2('station', pix('i_target'), title, '오늘의 입실·퇴실 예약을 확인하세요!', '', body);
  }

  // ── STAY CINEMA — 커튼 · 카메라 · 필름 릴 · 좌석표 ───────────────────
  function cinema2(C) {
    const first = ymd(C.days[0]), last = ymd(C.days[C.days.length - 1]);
    const totalNights = C.rooms.length * C.days.length;
    const sellPct = totalNights ? C.sold / totalNights * 100 : 0;
    const body = `<div class="ab2-cinema">
        <div class="ab2-stage">
          <div class="ab2-curtain ab2-curtain-l"></div><div class="ab2-curtain ab2-curtain-r"></div>
          <div class="ab2-lamp ab2-lamp-l"></div><div class="ab2-lamp ab2-lamp-r"></div>
          <div class="ab2-screen">
            ${pix('camera', 'ab2-camera')}
            <div class="ab2-marquee"><span>STAY CINEMA</span><small>NOW SHOWING · ${md(first)} — ${md(last)}</small></div>
            ${pix('reel', 'ab2-reel')}
          </div>
        </div>
        <div class="ab2-seat-table">
          <div class="ab-seat-grid ab-seat-grid-full" id="ab-seats" role="group" aria-label="${CINEMA_DAYS}일 객실 판매 현황"></div>
          <div class="ab-mobile-seats" id="ab-mobileSeats"></div>
        </div>
        <div class="ab2-rowseats" aria-hidden="true"></div>
      </div>
      <div class="ab2-cine-foot">
        <span>판매 <b>${C.sold}</b></span><span>빈 객실박 <b>${C.free}</b></span><span>금·토 공실 <b class="ab2-orange">${C.hot}</b></span><span>판매율 <b>${pct1(sellPct)}</b></span>
        <span class="ab2-sep"></span>
        <span><b class="ab-legend-x">×</b> 예약 완료</span><span><svg width="17" height="17" viewBox="0 0 24 24" style="color:var(--text);--fill:0"><use href="#ab-sym-seat"/></svg> 예약 가능</span><span><i class="ab-legend-band"><em>IN</em><em>OUT</em></i> 한 예약 (입실 → 퇴실)</span>
      </div>
      <div class="ab-seat-detail ab-seatDetail" id="ab-seatDetail" aria-live="polite">좌석을 선택하면 날짜, 객실 번호, 입실·퇴실 일정이 표시됩니다.</div>`;
    return card2('theater', pix('i_popcorn'), '앞으로 2주 객실 좌석표', '', '향후 2주간 객실 예약 현황을 한눈에!', body, { wide: true });
  }

  // ── 청소 미션 — 오늘 목표 → 완료 · 진행률, 아래에 이번 주 게이지 ─────────
  function cleaning2(D) {
    const wk = `${md(ymd(D.wkS))}–${md(ymd(D.wkE))}`;
    if (!D.cleaning) return card2('clean', pix('i_broom'), '청소 미션', '', '', '<div class="ab-empty ab-error">청소 정보를 불러오지 못했습니다</div>', { wide: true });
    const rows = D.cleaning;
    const isDone = (r) => r.status === 'completed' || r.status === 'done';
    const today = rows.filter(r => r.scheduled_date === D.today);
    const tDone = today.filter(isDone).length;
    const tPct = today.length ? tDone / today.length * 100 : 0;
    const clear = today.length && tDone === today.length;
    const seg = Array.from({ length: 10 }, (_, i) => `<i class="${tPct >= (i + 1) * 10 - 0.001 ? 'ab2-on' : ''}"></i>`).join('');
    const sparkle = (x, y, c) => `<i class="ab2-spark" style="left:${x}%;top:${y}%;--c:${c}"></i>`;
    const top = `<div class="ab2-clean">
        <div class="ab2-maid">${pix('maid', 'ab2-maid-svg')}${sparkle(6, 14, '#ffd23f')}${sparkle(78, 6, '#5cd9ff')}${sparkle(86, 46, '#ffd23f')}</div>
        <div class="ab2-cbox"><span>오늘 청소 목표</span><b>${today.length}개 객실</b></div>
        <div class="ab2-carrow" aria-hidden="true">›</div>
        <div class="ab2-cbox ab2-cbox-done"><span>완료</span><b>${tDone}개 객실</b></div>
        <div class="ab2-cprog"><span>진행률</span><b>${Math.round(tPct)}%</b><div class="ab2-seg">${seg}</div></div>
      </div>`;
    // 이번 주 (월~일) — 실장님별
    const fee = (r) => Number(r.payout_amount != null ? r.payout_amount : (typeof roomCleaningFee === 'function' ? roomCleaningFee(r.rooms && r.rooms.room_number) : 0) || 0) + Number(r.extra_pay || 0);
    const done = rows.filter(isDone).length, total = rows.length;
    const amt = rows.reduce((a, r) => a + fee(r), 0);
    const staff = {};
    rows.forEach(r => {
      const nm = (r.staff && r.staff.name) || '미배정';
      (staff[nm] = staff[nm] || { n: 0, done: 0, amt: 0 }); staff[nm].n++; staff[nm].amt += fee(r); if (isDone(r)) staff[nm].done++;
    });
    const staffHtml = Object.entries(staff)
      .sort((a, b) => (a[0] === '미배정' ? 1 : b[0] === '미배정' ? -1 : b[1].n - a[1].n))
      .map(([nm, v]) => `<div class="ab-task${nm === '미배정' ? ' ab-unassigned' : ''}"><div><strong>${esc(nm === '미배정' ? '담당 미정' : (/실장님$/.test(nm) ? nm : nm + ' 실장님'))}</strong><small>완료 ${v.done} / ${v.n}건</small><div class="ab-task-meter" style="--p:${v.n ? v.done / v.n * 100 : 0}%"><i></i></div></div><b>${money(v.amt)}</b></div>`).join('');
    const sorted = rows.slice().sort((a, b) => (isDone(b) - isDone(a)) || String(a.scheduled_date).localeCompare(String(b.scheduled_date)));
    const blocks = sorted.map(r => `<i class="${isDone(r) ? 'ab-done' : ''}" title="${esc(md(String(r.scheduled_date)))} · ${esc(roomNo(r.rooms))}호 · ${isDone(r) ? '완료' : '예정'}"></i>`).join('');
    const week = total ? `<div class="ab2-week"><div class="ab2-week-h"><b>이번 주 미션</b><span>${wk} · 예정 ${total - done}건 · 완료 ${done}건 · 정산 예정 ${money(amt)}</span></div>
        <div class="ab-quest-gauge"><div class="ab-quest-cap"><span>MISSION GAUGE</span><b>${done} / ${total}</b></div><div class="ab-quest-blocks" style="--n:${Math.min(total, 14)}">${blocks}</div></div>
        <div class="ab-tasks ab2-tasks">${staffHtml}</div></div>`
      : `<div class="ab2-none">이번 주(${wk})에 잡힌 청소가 없습니다</div>`;
    const right = clear ? '<span class="ab2-clear">★★ MISSION CLEAR! ★★</span>' : (today.length ? `<span class="ab2-going">MISSION ${tDone} / ${today.length}</span>` : '');
    return card2('clean', pix('i_broom'), '청소 미션', '오늘의 청소를 완료하고 숙소 컨디션을 유지하세요!', right, top + week + '<div class="ab-note">한 칸이 청소 한 건입니다. 완료 전 금액은 객실 기본 단가로 잡은 예정 금액입니다.</div>', { wide: true });
  }

  // ── 월 목표 챌린지 — 보스 + 레벨 (25 · 50 · 75 · 90 · 100%, 목표 관리 산길과 같은 구간) ──
  const LEVELS = [25, 50, 75, 90, 100];
  // 레벨 점은 같은 간격으로 놓고, 선은 실제 달성률이 두 점 사이 어디쯤인지에 맞춰 채웁니다
  function lvPos(p) {
    if (p <= LEVELS[0]) return 0;
    for (let i = 0; i < LEVELS.length - 1; i++) {
      if (p <= LEVELS[i + 1]) return (i + (p - LEVELS[i]) / (LEVELS[i + 1] - LEVELS[i])) / (LEVELS.length - 1) * 100;
    }
    return 100;
  }
  function goal2(g) {
    const T = Number(g.target || 0), has = T > 0;
    const rev = Number(g.secured || 0), fc = Number(g.forecast || rev);
    const pct = has ? rev / T * 100 : 0;
    const M = Number(g.M) || (new Date().getMonth() + 1);
    const left = Math.max(0, T - rev);
    const daysLeft = Number(g.daysLeft || 0);
    const need = daysLeft > 0 ? left / daysLeft : left;
    const short = T - fc;
    const cleared = has && pct >= 100;
    const curIdx = LEVELS.findIndex(t => pct < t);           // 지금 도전 중인 레벨 (0부터)
    const lvChip = cleared ? 'CLEAR' : `Lv.${curIdx + 1}`;
    const nodes = LEVELS.map((t, i) => {
      const pos = i / (LEVELS.length - 1) * 100;
      const st = pct >= t ? 'ab2-lv-done' : (i === curIdx ? 'ab2-lv-cur' : '');
      const mark = i === LEVELS.length - 1 ? pix('crown', 'ab2-crown') : '<i></i>';
      const lab = i === curIdx ? `<b>Lv.${i + 1}</b><small>(현재)</small><em>${pct1(pct)}</em>` : `<b>Lv.${i + 1}</b><em>${t}%</em>`;
      return `<div class="ab2-lv ${st}" style="left:${pos}%">${mark}<div class="ab2-lv-l">${lab}</div></div>`;
    }).join('');
    const boss = `<div class="ab2-boss${cleared ? ' ab2-ko' : ''}"><div class="ab2-boss-city" aria-hidden="true"></div>${pix('boss', 'ab2-boss-svg')}<span class="ab2-boss-sign">STAY BUT</span>${cleared ? '<span class="ab2-ko-t">K.O.</span>' : ''}</div>`;
    const body = has ? `<div class="ab2-goal">${boss}
        <div class="ab2-chal">
          <div class="ab2-chal-top"><span class="ab2-lvchip">${lvChip}</span><b>${M}월 매출 챌린지</b><em class="ab2-pct">${pct1(pct)}</em></div>
          <div class="ab2-chal-val"><strong>${Math.round(rev).toLocaleString('ko-KR')}</strong> / ${Math.round(T).toLocaleString('ko-KR')}</div>
          <div class="ab2-chal-bar" role="progressbar" aria-label="월 매출 목표" aria-valuenow="${pct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${clamp(pct, 0, 100)}%"></i><u style="left:${clamp(pct, 0, 100)}%;width:${Math.max(0, clamp(fc / T * 100, 0, 100) - clamp(pct, 0, 100))}%"></u></div>
          <div class="ab2-levels"><div class="ab2-lv-line"><i style="width:${lvPos(pct)}%"></i></div>${nodes}</div>
        </div>
      </div>
      <div class="ab2-plan"><div>목표까지 남은 금액<b>${money(left)}</b></div><div>남은 기간<b>${g.isPast ? '마감' : daysLeft + '일'}</b></div><div>하루 필요 매출<b>${money(need)}</b></div><div>월말 예상 <small>(빗금)</small><b>${money(fc)}</b></div>${short > 0 ? `<div>예상 부족액<b class="ab-warn">${money(short)}</b></div>` : `<div>예상 초과<b class="ab-good">${money(-short)}</b></div>`}</div>`
      : `<div class="ab2-none">${M}월 매출 목표가 아직 없습니다. 목표를 정하면 보스 스테이지가 열립니다.<button type="button" class="ab-link" data-go="goals">목표 설정</button></div>`;
    return `<div class="ab-grid ab-grid-one">${card2('goal', pix('i_trophy'), '월 목표 챌린지', '월 매출 목표를 달성하고 보스를 물리치세요!', '<span class="ab2-bossbadge">BOSS STAGE</span>', body, { wide: true })}</div>`;
  }

  function renderBoard(D, C) {
    const T = C.target;
    const has = T > 0;
    const pct = has ? C.revenue / T * 100 : 0;
    const left = Math.max(0, T - C.revenue);
    const M = D.t0.getMonth() + 1;
    const totalNights = C.rooms.length * C.days.length;
    const sellPct = totalNights ? C.sold / totalNights * 100 : 0;
    const noGoal = has ? '' : `<button type="button" class="ab-link" data-go="goals">목표 설정</button>`;

    const banner = `<div class="ab-arcade-banner"><div class="ab-pixel-mark" aria-hidden="true">${'<i></i>'.repeat(9)}</div><div><b>STAY BUT ARCADE</b><small>${D.t0.toLocaleString('en-US', { month: 'long' }).toUpperCase()} · OPERATION GAME</small></div><div class="ab-arcade-score"><span>MONTHLY SCORE</span><strong>${Math.round(C.revenue).toLocaleString('ko-KR')}</strong></div><div class="ab-arcade-level"><span>STAGE ${M}</span><b>${has ? pct1(pct) + ' CLEAR' : 'NO GOAL'}</b></div></div>`;

    const kpis = `<section class="ab-kpis" aria-label="핵심 지표">
      <div class="ab-kpi"><div class="ab-label">${M}월 누적 매출</div><strong>${money(C.revenue)}</strong><small>게스트 결제액 · 체크인 기준</small></div>
      <div class="ab-kpi"><div class="ab-label">월 목표 달성률</div><strong class="ab-lime">${has ? pct1(pct) : '—'}</strong><div class="ab-mini" style="--p:${clamp(pct, 0, 100)}%"><i></i></div><small>${has ? '목표 ' + money(T) : '이번 달 목표 미설정'}</small></div>
      <div class="ab-kpi"><div class="ab-label">목표까지 남은 금액</div><strong>${has ? money(left) : '—'}</strong><small>남은 기간 ${C.daysLeft}일 기준</small></div>
      <div class="ab-kpi"><div class="ab-label">앞으로 2주 판매율</div><strong>${pct1(sellPct)}</strong><small>${C.sold} / ${totalNights} 객실박 판매</small></div>
    </section>`;

    // 01 OCEAN RUN — 경주·순위·배당 같은 요소 없이 「목표 항구까지 얼마나 왔나」만 봅니다
    const scaleBase = has ? T : Math.max(C.revenue, 1);
    const lanesHtml = C.lanes.length ? C.lanes.map(l => {
      const p = clamp(l.val / scaleBase * 100, 0, 100);
      return `<div class="ab-lane"><div class="ab-name">${esc(l.label)}<small>${l.n}건</small></div><div class="ab-course" style="--p:${p}%;--boat:${l.color}" aria-label="${esc(l.label)} 월 목표 대비 ${p.toFixed(1)}%"><div class="ab-trail"></div><svg class="ab-boat" viewBox="0 0 48 32" aria-hidden="true"><use href="#ab-sym-boat"/></svg></div><div class="ab-value">${money(l.val)}</div></div>`;
    }).join('') + `<div class="ab-race-scale"><span></span><div class="ab-scale">${[0, .25, .5, .75, 1].map(f => `<span>${f ? man(scaleBase * f) : 0}</span>`).join('')}</div><span></span></div>`
      : '<div class="ab-empty">이번 달 예약이 아직 없습니다</div>';
    const ocean = section('race', true, '01 / OCEAN RUN', '채널별 매출 항해', `${M}월 · 게스트 결제액 · 체크인 기준`, has ? `PORT ₩${man(T)}` : 'PORT 미설정',
      `<div class="ab-game-scene"><div class="ab-race-top"><span>${C.lanes.length}개 채널 · ${D.month.length}건</span><b>${has ? 'GOAL / ' + money(T) : 'GOAL / 목표 미설정'}</b></div>${OCEAN}<div class="ab-race-table">${lanesHtml}</div><div class="ab-race-grandstand" aria-hidden="true"><span>OCEAN RUN</span><span>✦ 항해 중 · VOYAGE ✦</span><span>목표 항구 →</span></div></div>
       <div class="ab-overall"><span>전체 매출 합산 · 목표 달성률</span><strong>${has ? pct1(pct) : '—'}</strong>${noGoal}</div>
       <div class="ab-bar" role="progressbar" aria-label="전체 매출 달성률" aria-valuenow="${pct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100" style="--p:${clamp(pct, 0, 100)}%"><span></span></div>
       <div class="ab-note">각 보트 위치는 채널별 매출 ÷ 월 목표 금액입니다. 전체 항해율은 모든 채널의 합산 매출 기준입니다.${has ? '' : ' 목표가 없어서 이번 달 합계를 끝점으로 그렸습니다.'}</div>`);

    // 02 STAY BUT HOTEL — 실제 층 구조 그대로 (3F 301 / 2F 201·202 / 1F 101·102)
    const floors = {};
    C.roomState.forEach(s => { const f = roomNo(s.room).charAt(0) || '?'; (floors[f] = floors[f] || []).push(s); });
    const floorKeys = Object.keys(floors).sort().reverse();
    const cols = Math.max(2, ...floorKeys.map(f => floors[f].length));
    const floorHtml = floorKeys.map(f => {
      const cells = floors[f].map(s => `<div class="ab-window${s.st === 'empty' ? '' : ' ab-' + s.st}" title="${esc(roomNo(s.room))}호 · ${s.label}"><b>${esc(roomNo(s.room))}</b><small>${s.label}</small></div>`);
      while (cells.length < cols) cells.push('<div class="ab-window ab-blank"></div>');
      return `<div class="ab-floor" style="grid-template-columns:23px repeat(${cols},1fr)"><small>${esc(f)}F</small>${cells.join('')}</div>`;
    }).join('');
    const cnt = (st) => C.roomState.filter(s => s.st === st).length;
    const hotel = section('rooms', false, '02 / STAY BUT HOTEL', '오늘의 객실 상태', '창문마다 한 개의 객실', `${C.rooms.length} ROOMS`,
      `<div class="ab-building-scene ab-game-scene"><div class="ab-stars"></div><div class="ab-cityscape" aria-hidden="true">${'<i></i>'.repeat(5)}</div><span class="ab-scene-caption">STAY TOWER</span><div class="ab-moon" aria-hidden="true"></div><div class="ab-building"><div class="ab-roof">STAY BUT · SEONGSU</div>${floorHtml || '<div class="ab-empty">객실 정보를 불러오지 못했습니다</div>'}<div class="ab-lobby"><span>▥</span><b>LOBBY</b><span>▥</span></div><div class="ab-ground"></div></div></div>
       <div class="ab-legend"><span><i class="ab-dot" style="--c:var(--green)"></i>숙박중 ${cnt('occupied')}</span><span><i class="ab-dot" style="--c:var(--orange)"></i>입실 대기 ${cnt('waiting')}</span><span><i class="ab-dot" style="--c:var(--blue)"></i>청소중 ${cnt('cleaning')}</span><span><i class="ab-dot" style="--c:var(--muted)"></i>빈방 ${cnt('empty')}</span></div>`);

    // 03 TARGET CHECK · STATION
    const checked = new Set((D.checks[D.today] || []));
    const row = (b, kind) => {
      const k = `${b.id}:${kind}`;
      const on = checked.has(k);
      const ch = CH_STYLE[chKey(b.channels && b.channels.name)] || CH_STYLE.other;
      const chName = (b.channels && b.channels.name) ? ch.label : '채널 미상';
      let status, done = false;
      if (kind === 'in') { status = C.nowH >= 16 ? '입실 가능' : '입실 예정'; }
      else { done = C.nowH >= 12; status = done ? '퇴실 완료 ✓' : '퇴실 예정'; }
      const room = roomNo(b.rooms) ? roomNo(b.rooms) + '호' : '객실 미정';
      return `<div class="ab-station-row" data-bid="${esc(b.id)}" title="예약 상세 열기"><span class="ab-time">${kind === 'in' ? CHECKIN_TIME : CHECKOUT_TIME}</span><span class="ab-room">${esc(room)}</span><span class="ab-channel">${esc(chName)}${kind === 'in' && b.nights ? ' · ' + b.nights + '박' : ''}</span><span class="ab-status${done ? ' ab-done' : ''}">${status}</span><button type="button" class="ab-target-btn" data-key="${esc(k)}" aria-pressed="${on}" aria-label="${esc(room)} ${kind === 'in' ? '입실' : '퇴실'} 예약 확인 표시 전환">${TARGET_SVG}<span>${on ? '완료' : '확인'}</span></button></div>`;
    };
    const total = C.arrivals.length + C.departures.length;
    const nChecked = [...C.arrivals.map(b => `${b.id}:in`), ...C.departures.map(b => `${b.id}:out`)].filter(k => checked.has(k)).length;
    const dLabel = `${p2(D.t0.getMonth() + 1)}.${p2(D.t0.getDate())} ${D.t0.toLocaleString('en-US', { weekday: 'short' }).toUpperCase()}`;
    const station = section('station', false, '03 / TARGET CHECK · STATION', '예약 확인 미션 · 입실·퇴실', '', dLabel,
      `${RAIL}<div class="ab-station">
        <div class="ab-mission-hud${total && nChecked === total ? ' ab-cleared' : ''}"><div><b>${total && nChecked === total ? '★ MISSION CLEAR!' : '◎ TARGET CHECK'}</b><small>${total ? '예약 확인 후 과녁을 누르세요' : '오늘은 확인할 입실·퇴실이 없습니다'}</small></div><strong id="ab-missionCount">${nChecked} / ${total}</strong></div>
        <div class="ab-mission-meter"><i id="ab-missionFill" style="width:${total ? nChecked / total * 100 : 0}%"></i></div>
        <div class="ab-mission-clear" role="status">MISSION CLEAR</div>
        <div class="ab-station-header"><span>STAY BUT STATION</span><span>도착 ${C.arrivals.length} / 출발 ${C.departures.length}</span></div>
        <div class="ab-station-sub"><span class="ab-station-icon">↓</span> 도착 ARRIVALS <b>${p2(C.arrivals.length)}</b></div>
        ${C.arrivals.map(b => row(b, 'in')).join('') || '<div class="ab-empty">오늘 도착하는 손님이 없습니다</div>'}
        <div class="ab-station-sub ab-depart"><span class="ab-station-icon">↑</span> 출발 DEPARTURES <b>${p2(C.departures.length)}</b></div>
        ${C.departures.map(b => row(b, 'out')).join('') || '<div class="ab-empty">오늘 출발하는 손님이 없습니다</div>'}
      </div><div class="ab-note">입실·퇴실 상태는 기본 체크인 ${CHECKIN_TIME} · 체크아웃 ${CHECKOUT_TIME} 시각 기준입니다. 과녁은 「확인했다」는 기록만 남기며 실제 예약·체크인·체크아웃 상태는 바꾸지 않습니다. 줄을 누르면 예약 상세가 열립니다.</div>`);

    // 04 STAY CINEMA
    const first = ymd(C.days[0]), last = ymd(C.days[C.days.length - 1]);
    const cinema = section('theater', true, '04 / STAY CINEMA', `앞으로 2주 객실 좌석표`, '좌석 하나 = 객실 1박 · 좌석을 누르면 상세 상태 표시', `${md(first)}–${md(last)}`,
      `<div class="ab-seat-summary"><div>판매 객실박<b>${C.sold}</b></div><div>빈 객실박<b>${C.free}</b></div><div class="ab-weekend">금·토 빈 객실박<b>${C.hot}</b></div><div>판매율<b>${pct1(sellPct)}</b></div></div>
       <div class="ab-cinema-stage"><div class="ab-screenline"><span>STAY CINEMA</span><small>NOW SHOWING · ${md(first)} — ${md(last)}</small></div></div>
       <div class="ab-seat-grid ab-seat-grid-full" id="ab-seats" role="group" aria-label="${CINEMA_DAYS}일 객실 판매 현황"></div>
       <div class="ab-mobile-seats" id="ab-mobileSeats"></div>
       <div class="ab-legend"><span><b class="ab-legend-x">×</b> 예약 완료</span><span><svg width="19" height="19" viewBox="0 0 24 24" style="color:var(--text);--fill:0"><use href="#ab-sym-seat"/></svg> 예약 가능</span><span><i class="ab-legend-band"><em>IN</em><em>OUT</em></i> 한 예약 (입실 → 퇴실)</span><span>금·토는 날짜만 강조</span></div>
       <div class="ab-seat-detail ab-seatDetail" id="ab-seatDetail" aria-live="polite">좌석을 선택하면 날짜, 객실 번호, 입실·퇴실 일정이 표시됩니다.</div>`);

    return {
      dashboard: `${banner}${kpis}<div class="ab-grid ab-grid-ops">${hotel2(C)}${station2(D, C)}</div>`,
      analysis: `<div class="ab-grid ab-grid-one">${ocean}</div>`,
      bookings: `<div class="ab-grid ab-grid-one">${cinema2(C)}</div>`,
      cleaning: `<div class="ab-grid ab-grid-one">${cleaning2(D)}</div>`,
    };
  }



  // 06 FINAL STAGE — 목표 관리 탭에서 고른 달 기준 (목표 관리와 같은 계산 goalCompute_)
  function renderGoal(g) {
    const T = Number(g.target || 0), has = T > 0;
    const rev = Number(g.secured || 0), fc = Number(g.forecast || rev);
    const pct = has ? rev / T * 100 : 0;
    const left = Math.max(0, T - rev);
    const M = Number(g.M) || (new Date().getMonth() + 1);
    const C = { revenue: rev, forecast: fc, daysLeft: Number(g.daysLeft || 0) };
    const fcPct = has ? C.forecast / T * 100 : 0;
    const need = C.daysLeft > 0 ? left / C.daysLeft : left;
    const short = T - C.forecast;
    const cps = [0, .25, .5, .75, 1];
    const goalBody = has ? `<div><div class="ab-challenge-top"><div><div class="ab-muted" style="font-size:11px;margin-bottom:5px">CURRENT SCORE</div><strong>${money(C.revenue)}</strong></div><div class="ab-pct">${pct1(pct)}</div></div>
        <div class="ab-bar" style="--p:${clamp(pct, 0, 100)}%;--fl:${clamp(pct, 0, 100)}%;--fw:${clamp(fcPct, 0, 100) - clamp(pct, 0, 100)}%" role="progressbar" aria-label="월 매출 목표" aria-valuenow="${pct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100"><span></span><i class="ab-forecast"></i></div>
        <div class="ab-stage-path" aria-hidden="true"><div class="ab-stage-points">${cps.slice(1).map((f, i) => `<i class="${pct >= f * 100 ? 'ab-on' : 'ab-off'}${i === 3 ? ' ab-star' : ''}">${i === 3 ? '★' : (pct >= f * 100 ? '✓' : i + 1)}</i>`).join('').replace(/^/, `<i class="ab-on">▶</i>`)}</div>${PLAYER.replace('class="ab-stage-player"', `class="ab-stage-player" style="--p:${clamp(pct, 0, 100)}%;left:${clamp(pct, 0, 100)}%"`)}</div>
        <div class="ab-checkpoints">${cps.map(f => `<span><b>${f === 0 ? 'START' : Math.round(f * 100) + '%'}</b>${f === 0 ? 0 : man(T * f)}</span>`).join('')}</div>
        <div class="ab-legend"><span><i class="ab-dot" style="--c:var(--accent)"></i>현재 매출</span><span><i class="ab-dot" style="--c:var(--blue)"></i>예상 추가 매출 (목표 관리와 같은 계산)</span></div></div>
      <div class="ab-plan"><div>목표까지 남은 금액 <b>${money(left)}</b></div><div>남은 기간 <b>${g.isPast ? '마감' : C.daysLeft + '일'}</b></div><div>하루 필요 매출 <b>${money(need)}</b></div><div>월말 예상 <b>${money(C.forecast)}</b></div>${short > 0 ? `<div>예상 부족액 <b class="ab-warn">${money(short)}</b></div>` : `<div>예상 초과 <b class="ab-good">${money(-short)}</b></div>`}</div>`
      : `<div class="ab-empty" style="grid-column:1/-1">${M}월 매출 목표가 아직 없습니다. 목표를 정하면 단계별 진행률이 표시됩니다.<button type="button" class="ab-link" data-go="goals">목표 설정</button></div>`;
    return `<div class="ab-grid ab-grid-one">${section('goal', true, '06 / FINAL STAGE', `${M}월 매출 목표 챌린지`, '', has ? `LEVEL ${M} · ${money(T)}` : `LEVEL ${M}`, goalBody, 'ab-challenge')}</div>`;

  }

  function renderCleaning(D) {
    const wk = `${md(ymd(D.wkS))}–${md(ymd(D.wkE))}`;
    if (!D.cleaning) {
      return section('clean', true, '05 / CLEANING QUEST', '이번 주 청소 미션', '', wk, '<div class="ab-empty ab-error">청소 정보를 불러오지 못했습니다</div>');
    }
    const rows = D.cleaning;
    const isDone = (r) => r.status === 'completed' || r.status === 'done';
    const fee = (r) => Number(r.payout_amount != null ? r.payout_amount : (typeof roomCleaningFee === 'function' ? roomCleaningFee(r.rooms && r.rooms.room_number) : 0) || 0) + Number(r.extra_pay || 0);
    const done = rows.filter(isDone).length;
    const total = rows.length;
    const planned = total - done;
    const amt = rows.reduce((a, r) => a + fee(r), 0);
    const p = total ? done / total * 100 : 0;
    const staff = {};
    rows.forEach(r => {
      const nm = (r.staff && r.staff.name) || '미배정';
      (staff[nm] = staff[nm] || { n: 0, done: 0, amt: 0 }); staff[nm].n++; staff[nm].amt += fee(r); if (isDone(r)) staff[nm].done++;
    });
    const staffHtml = Object.entries(staff)
      .sort((a, b) => (a[0] === '미배정' ? 1 : b[0] === '미배정' ? -1 : b[1].n - a[1].n))
      .map(([nm, v]) => `<div class="ab-task${nm === '미배정' ? ' ab-unassigned' : ''}"><div><strong>${esc(nm === '미배정' ? '담당 미정' : (/실장님$/.test(nm) ? nm : nm + ' 실장님'))}</strong><small>완료 ${v.done} / ${v.n}건</small><div class="ab-task-meter" style="--p:${v.n ? v.done / v.n * 100 : 0}%"><i></i></div></div><b>${money(v.amt)}</b></div>`).join('');
    const sorted = rows.slice().sort((a, b) => (isDone(b) - isDone(a)) || String(a.scheduled_date).localeCompare(String(b.scheduled_date)));
    const blocks = sorted.map(r => `<i class="${isDone(r) ? 'ab-done' : ''}" title="${esc(md(String(r.scheduled_date)))} · ${esc(roomNo(r.rooms))}호 · ${isDone(r) ? '완료' : '예정'}"></i>`).join('');
    const body = total ? `<div><div class="ab-mission-progress"><div class="ab-ring" style="--p:${p}%" aria-label="청소 완료율 ${p.toFixed(1)}%"><b>${Math.round(p)}%</b></div><div><h3>${done} / ${total} 미션 완료</h3><p>예정 ${planned}건 · 완료 ${done}건</p><p>정산 예정 ${money(amt)}</p></div></div>
        <div class="ab-quest-gauge"><div class="ab-quest-cap"><span>MISSION GAUGE</span><b>${done} / ${total}</b></div><div class="ab-quest-blocks" style="--n:${Math.min(total, 14)}">${blocks}</div></div></div>
      <div class="ab-tasks">${staffHtml}</div><div class="ab-note">한 칸이 청소 한 건입니다. 완료 전 금액은 객실 기본 단가로 잡은 예정 금액입니다.</div>`
      : '<div class="ab-empty" style="grid-column:1/-1">이번 주에 잡힌 청소가 없습니다</div>';
    return section('clean', true, '05 / CLEANING QUEST', '이번 주 청소 미션', '', wk, body);
  }

  // 좌석표 — 시안의 renderSeats 와 같은 방식 (PC 14일 한 줄 / 폰은 7일씩 두 묶음)
  // [2026-12-10] 2박 이상은 칸 아래 띠로 이어 붙입니다. 띠는 입실일 칸 가운데(IN)에서 시작해
  //              퇴실일 칸 가운데(OUT)에서 끝납니다 — 타임라인과 같은 「밤」 기준입니다.
  function renderSeats(grid, D, C, from, to) {
    const room = C.rooms;
    const hot = (d) => d.getDay() === 5 || d.getDay() === 6;
    const chOf = (bk) => CH_STYLE[chKey(bk.channels && bk.channels.name)] || CH_STYLE.other;
    const chName = (bk) => (bk.channels && bk.channels.name) ? chOf(bk).label : '채널 미상';
    const stayTxt = (bk) => `${chName(bk)} · ${md(bk.checkin_date)} 입실 → ${md(bk.checkout_date)} 퇴실 · ${bk.nights || Math.round((new Date(bk.checkout_date) - new Date(bk.checkin_date)) / 864e5)}박`;
    grid.innerHTML = '<div class="ab-room-head">객실</div>' + C.days.slice(from, to).map(d => `<div class="ab-date${hot(d) ? ' ab-weekend' : ''}"><b>${d.getMonth() + 1}/${d.getDate()}</b>(${DW[d.getDay()]})</div>`).join('');
    room.forEach(r => {
      grid.insertAdjacentHTML('beforeend', `<div class="ab-room-label">${esc(roomNo(r))}</div>`);
      for (let i = from; i < to; i++) {
        const d = C.days[i]; const ds = ymd(d);
        const bk = C.seat[r.id][i]; const sold = !!bk;
        const out = D.win.find(b => b.room_id === r.id && b.checkout_date === ds && b.checkin_date < ds) || null;
        const isIn = sold && bk.checkin_date === ds;
        // 띠 조각: 퇴실(왼쪽 절반) · 숙박(가득) · 입실(오른쪽 절반)
        let bands = '';
        if (out) bands += `<i class="ab-band ab-b-out" style="--bc:${chOf(out).color}"><em>OUT</em></i>`;
        if (sold) bands += `<i class="ab-band ${isIn ? 'ab-b-in' : 'ab-b-mid'}${!isIn && i === from ? ' ab-b-cut' : ''}" style="--bc:${chOf(bk).color}">${isIn ? '<em>IN</em>' : ''}</i>`;
        const parts = [`${d.getMonth() + 1}/${d.getDate()}(${DW[d.getDay()]}) · ${roomNo(r)}호`];
        if (out) parts.push(`퇴실 ${chName(out)}`);
        if (sold) parts.push(`${isIn ? '입실' : '숙박중'} ${stayTxt(bk)}`);
        else parts.push('예약 가능' + (hot(d) ? ' · 금·토 공실' : ''));
        const label = parts.join(' · ');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ab-seat ' + (sold ? 'ab-sold' : 'ab-free') + (isIn ? ' ab-in' : '') + (out ? ' ab-out' : '');
        b.setAttribute('aria-label', label); b.title = label;
        b.innerHTML = bands + (sold ? SOLD_SVG : FREE_SVG);
        b.addEventListener('click', () => {
          document.querySelectorAll('.arcade-board .ab-seatDetail').forEach(x => { x.textContent = label; });
          document.querySelectorAll('.arcade-board .ab-seat.ab-selected').forEach(x => x.classList.remove('ab-selected'));
          b.classList.add('ab-selected');
        });
        grid.append(b);
      }
    });
  }

  function wireCommon(box) {
    box.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.go;
      const sec = document.getElementById('view-' + v);
      if (sec && sec.style.display !== 'none') { const inp = document.getElementById('goal-target-input'); if (inp) inp.focus(); return; }
      if (typeof navigateToView === 'function') navigateToView(v);
    }));
  }

  function wireCinema(box, D, C) {
    const g = box.querySelector('.ab-seat-grid-full');
    if (!g) return;
    renderSeats(g, D, C, 0, CINEMA_DAYS);
    const mob = box.querySelector('.ab-mobile-seats');
    for (let w = 0; w < CINEMA_DAYS / 7; w++) {
      const a = C.days[w * 7], z = C.days[w * 7 + 6];
      const block = document.createElement('div');
      block.innerHTML = `<div class="ab-week-caption">${a.getMonth() + 1}/${a.getDate()} – ${z.getMonth() + 1}/${z.getDate()}</div><div class="ab-seat-grid ab-week-grid"></div>`;
      mob.append(block);
      renderSeats($('.ab-week-grid', block), D, C, w * 7, w * 7 + 7);
    }
  }

  function wireStation(box, D) {
    // 줄을 누르면 기존 예약 상세(editBooking)를 엽니다 — 수정·체크인 처리는 거기서 합니다
    box.querySelectorAll('.ab-station-row[data-bid]').forEach(r => r.addEventListener('click', (e) => {
      if (e.target.closest('.ab-target-btn')) return;
      if (typeof editBooking === 'function') editBooking(r.dataset.bid);
    }));
    // TARGET CHECK — 확인 기록만 저장
    const btns = [...box.querySelectorAll('.ab-target-btn')];
    const hud = () => {
      const n = btns.filter(b => b.getAttribute('aria-pressed') === 'true').length;
      const all = btns.length && n === btns.length;
      $('#ab-missionCount', box).textContent = `${n} / ${btns.length}`;
      $('#ab-missionFill', box).style.width = `${btns.length ? n / btns.length * 100 : 0}%`;
      const h = $('.ab-mission-hud', box);
      h.classList.toggle('ab-cleared', !!all);
      $('b', h).textContent = all ? '★ MISSION CLEAR!' : '◎ TARGET CHECK';
    };
    btns.forEach(b => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const key = b.dataset.key;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      $('span', b).textContent = on ? '완료' : '확인';
      if (on) burst(b);
      hud();
      b.disabled = true;
      try {
        const all = await readChecks();               // 다른 기기에서 누른 것도 합칩니다
        const set = new Set(all[D.today] || []);
        on ? set.add(key) : set.delete(key);
        all[D.today] = [...set];
        D.checks = await writeChecks(all);
      } catch (err) {
        console.error('[arcade] target check save', err);
        b.setAttribute('aria-pressed', String(!on));
        $('span', b).textContent = !on ? '완료' : '확인';
        hud();
        alert('확인 기록을 저장하지 못했습니다: ' + (err.message || err));
      } finally { b.disabled = false; }
    }));
  }

  function burst(btn) {
    const s = document.createElement('span'); s.className = 'ab-burst';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2; const r = 16 + (i % 2) * 6;
      const d = document.createElement('i');
      d.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
      d.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
      s.append(d);
    }
    btn.append(s); setTimeout(() => s.remove(), 600);
  }

  function celebrate(card) {
    if (!card || card.querySelector('.ab-celebrate')) return;
    const c = document.createElement('div'); c.className = 'ab-celebrate'; c.setAttribute('aria-hidden', 'true');
    const cols = ['#c8ff59', '#5cd9ff', '#a54dff', '#ff83a5', '#ffc976'];
    let html = '';
    for (let i = 0; i < 46; i++) {
      html += `<i style="left:${(i * 37) % 100}%;--c:${cols[i % cols.length]};--d:${(i % 9) * 0.12}s;--t:${1.8 + (i % 5) * 0.25}s;--dx:${((i * 13) % 60) - 30}px"></i>`;
    }
    c.innerHTML = html + '<b>★ STAGE CLEAR ★</b>';
    card.append(c);
    setTimeout(() => c.remove(), 4200);
  }

  // ── 진입점 ───────────────────────────────────────────────────────
  // 각 탭 제목 바로 아래에 아케이드 자리를 만듭니다 (아케이드가 아니면 CSS 로 숨겨져 있습니다)
  const SLOTS = {
    dashboard: { view: 'view-dashboard', after: '#needs-attention' },
    analysis: { view: 'view-analysis', before: '#m-insight' },
    bookings: { view: 'view-bookings', after: '.page-header' },
    cleaning: { view: 'view-cleaning', after: '.page-header' },
    goals: { view: 'view-goals', after: '.goal-head' },
  };
  function slot(name) {
    const id = 'arcade-' + name;
    let el = document.getElementById(id);
    if (el) return el;
    const cfg = SLOTS[name]; const sec = document.getElementById(cfg.view);
    if (!sec) return null;
    el = document.createElement('div'); el.id = id; el.className = 'arcade-board arcade-' + name;
    const ref = sec.querySelector(cfg.after || cfg.before);
    if (ref && cfg.after) ref.after(el); else if (ref) ref.before(el); else sec.prepend(el);
    return el;
  }
  function ensureSymbols() {
    if (document.getElementById('ab-symbols')) return;
    const w = document.createElement('div'); w.id = 'ab-symbols'; w.innerHTML = SYMBOLS; document.body.append(w);
  }

  let busy = false, again = false;
  async function render() {
    if (!isActive()) return;
    if (typeof db === 'undefined' || !seongsuRooms().length) return;   // 로그인·객실 로드 전
    if (busy) { again = true; return; }
    busy = true;
    ensureSymbols();
    const boxes = {}; Object.keys(SLOTS).forEach(k => { boxes[k] = slot(k); });
    Object.values(boxes).forEach(b => { if (b && !b.innerHTML.trim()) b.innerHTML = '<div class="ab-loading">LOADING STAGE…</div>'; });
    try {
      const D = await fetchAll();
      const C = compute(D);
      const html = renderBoard(D, C);
      ['dashboard', 'analysis', 'bookings', 'cleaning'].forEach(k => {
        const b = boxes[k]; if (!b) return;
        b.innerHTML = html[k]; wireCommon(b);
      });
      if (boxes.dashboard) wireStation(boxes.dashboard, D);
      if (boxes.bookings) wireCinema(boxes.bookings, D, C);
      await renderGoals();
    } catch (e) {
      console.error('[arcade]', e);
      Object.values(boxes).forEach(b => { if (b) b.innerHTML = `<div class="ab-empty ab-error">아케이드 보드를 불러오지 못했습니다 — ${esc(e.message || e)}</div>`; });
    } finally {
      busy = false;
      if (again) { again = false; render(); }
    }
  }
  // 목표 관리 탭 — 위 「목표 월」에서 고른 달로 그립니다
  async function renderGoals() {
    if (!isActive()) return;
    const box = slot('goals'); if (!box || typeof goalCompute_ !== 'function') return;
    const sel = document.getElementById('goal-month');
    const t = new Date();
    const ym = (sel && sel.value) || `${t.getFullYear()}-${p2(t.getMonth() + 1)}`;
    try {
      const g = await goalCompute_(ym, 'rev');
      g.M = Number(ym.slice(5, 7));
      box.innerHTML = goal2(g);
      wireCommon(box);
      if (g.target > 0 && g.secured >= g.target) celebrate($('#ab-goal', box));
    } catch (e) {
      box.innerHTML = `<div class="ab-empty ab-error">목표 정보를 불러오지 못했습니다 — ${esc(e.message || e)}</div>`;
    }
  }
  window.renderArcadeBoard = render;

  // 기존 화면이 새로 그려질 때 같이 그립니다
  function after(name, fn) {
    if (typeof window[name] !== 'function') return;
    const orig = window[name];
    window[name] = function () {
      const r = orig.apply(this, arguments);
      Promise.resolve(r).finally(() => { if (isActive()) fn(); });
      return r;
    };
  }
  after('loadDashboard', render);          // 첫 로드 · 운영 현황 새로고침
  after('loadGoals', renderGoals);         // 목표 월을 바꾸거나 저장했을 때
  window.addEventListener('staybut:theme', () => { if (isActive()) render(); });
  // 입실·퇴실 상태는 시각에 따라 바뀌므로, 보이는 동안 5분마다 다시 그립니다
  setInterval(() => { if (isActive() && !document.hidden) render(); }, 5 * 60 * 1000);
  // 첫 화면: 로그인·객실 목록이 준비될 때까지 잠깐 기다렸다가 그립니다
  let tries = 0;
  const boot = setInterval(() => {
    tries++;
    const box = document.getElementById('arcade-dashboard');
    if (box && box.querySelector('.ab-grid')) { clearInterval(boot); return; }
    if (isActive() && seongsuRooms().length) { clearInterval(boot); render(); }
    if (tries > 60) clearInterval(boot);
  }, 1000);
})();
