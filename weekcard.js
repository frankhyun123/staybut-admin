/* 주간 청소 카드. 어드민(index.html)의 그림 코드를 그대로 옮긴 파일이다.
   카드 모양을 바꿀 때는 index.html 을 고치고 이 파일도 같이 다시 만든다. */
(function () {
'use strict';
let cachedStaff = [], cleaningTasksByDate = {};
function RH(x){x=(x==null?'':String(x)).trim();return /^\d+$/.test(x)?x+'호':x;}
function ymd_(d) {
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function gcOf_(b) {
  if (!b) return null;
  const c = Number(b.guest_headcount || 0);
  if (c > 0) return { n: c, confirmed: true };
  const m = Number(b.num_guests || 0);
  return m > 0 ? { n: m, confirmed: false } : null;
}
function roomBaseGuests_(room) {
  return room === '301' ? 4 : room === '201' ? 3 : 2;
}
function cleaningShareSupplies(task) {
  const room = task.rooms?.room_number || '';
  const nb = task.next_booking;
  const coDate = task.scheduled_date; // 청소일 = 직전 예약 체크아웃일
  // [규칙] 다음 예약이 '당일 바로' 이어질 때만 그 예약 인원수에 맞춰 세팅.
  //  공실(다음 예약이 없거나 며칠 뒤)이면 급박한 당일예약 대비해 방별 넉넉한 기본세팅(방 최대인원 × 2박).
  const nbGC = gcOf_(nb);
  const immediate = !!(nb && nbGC && nb.checkin_date && nb.checkin_date === coDate);
  // ① 다음 예약이 '당일 바로' 이어짐 → 그 예약 인원·박수에 맞춤
  //    손님이 직접 확인한 인원이 있으면 그 값을 쓴다.
  if (immediate) {
    const guests = nbGC.n;
    const nights = nb.nights || 1;
    return {
      guests,
      nights,
      towels: Math.min(Math.max(6, guests * nights * 2), 15),
      water: Math.max(2, guests),
      /* [2026-08-27] 여유 이불 · 101·201·301 만 엑스트라베드가 있어 기준을 넘으면 이불이 따로 필요합니다. · 기준인원 : 101→2 · 201→3 · 301→4 (아래 공실 기본세팅과 같은 값) · 카드는 보내는 시점에 만들어지므로, 그 사이 예약이 바뀌어도 · 이 숫자는 항상 그때의 최신 인원을 따라갑니다. */
      bedding: Math.max(0, guests - roomBaseGuests_(room)),
      basis: 'next',
      confirmed: !!nbGC.confirmed,
    };
  }
  // ② 공실(하루라도 텀 있음) → 방별 고정 기본세팅 (당일 워크인 대비, 인원 무관)
  //    301호 수건8·생수4 / 201호 수건6·생수3 / 나머지(101·102·202) 수건6·생수2
  const fx = (room === '301') ? { g: 4, t: 8, w: 4 }
           : (room === '201') ? { g: 3, t: 6, w: 3 }
           : { g: 2, t: 6, w: 2 };
  /* 공실 기본세팅은 기준인원과 같은 수라 여유 이불은 없습니다. · 이 뒤에 기준을 넘는 당일예약이 들어오면, 그때 카드를 다시 보내시면 · 위쪽 계산으로 넘어가 「차렵이불」이 붙습니다. */
  return { guests: fx.g, nights: 2, towels: fx.t, water: fx.w, bedding: 0, basis: 'default' };
}
function shareLangOf_(manager){
  const n = String(manager||'').trim();
  if (!n) return 'ko';
  const pick = (name, lang) => (name && lang && (n === name || n.includes(name) || name.includes(n))) ? lang : null;
  for (const s of (cachedStaff || [])) { const v = pick(s.name, s.lang); if (v) return v; }
  const m = window.__staffLang || {};
  if (m[n]) return m[n];
  const hit = Object.keys(m).find(k => k && (n.includes(k) || k.includes(n)));
  return hit ? m[hit] : 'ko';
}
function roundRect_(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function drawTowelIcon_(ctx,cx,y){ const w=22,h=26,x=cx-w/2; ctx.save(); roundRect_(ctx,x,y,w,h,3); ctx.fillStyle='#ededed'; ctx.fill(); ctx.lineWidth=1.4; ctx.strokeStyle='#333'; ctx.stroke(); ctx.strokeStyle='rgba(51,51,51,0.45)'; ctx.lineWidth=1.1; ctx.beginPath(); ctx.moveTo(x+5,y); ctx.lineTo(x+5,y+h); ctx.stroke(); ctx.strokeStyle='rgba(51,51,51,0.4)'; ctx.beginPath(); ctx.moveTo(x+9,y+7); ctx.lineTo(x+w-3,y+7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x+9,y+11); ctx.lineTo(x+w-3,y+11); ctx.stroke(); ctx.restore(); }
function drawWaterIcon_(ctx,cx,y){ ctx.save(); ctx.fillStyle='#3B9AE1'; roundRect_(ctx,cx-4,y,8,5,1.2); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx-5,y+5); ctx.lineTo(cx+5,y+5); ctx.lineTo(cx+5,y+8); ctx.lineTo(cx+7,y+12); ctx.lineTo(cx+7,y+24); ctx.arcTo(cx+7,y+26,cx+5,y+26,2); ctx.lineTo(cx-5,y+26); ctx.arcTo(cx-7,y+26,cx-7,y+24,2); ctx.lineTo(cx-7,y+12); ctx.lineTo(cx-5,y+8); ctx.closePath(); ctx.fillStyle='#dbeeff'; ctx.fill(); ctx.lineWidth=1.3; ctx.strokeStyle='#3B9AE1'; ctx.stroke(); ctx.restore(); }
function drawBeddingIcon_(ctx,cx,y){
  ctx.save();
  ctx.fillStyle='#f3ece1'; ctx.strokeStyle='#8a7a63'; ctx.lineWidth=1.3;
  roundRect_(ctx,cx-11,y+6,22,11,2.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#fff';
  roundRect_(ctx,cx-7,y+1,14,7,2); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#efe6d8';
  roundRect_(ctx,cx-12,y+17,24,5,1.8); ctx.fill(); ctx.stroke();
  ctx.restore();
}
const WK_DOW = ['월','화','수','목','금','토','일'];
/* [2026-11-04] 주말에도 일하시는 실장님(staff.notes 에 「주말」)은 월~일 7칸으로 그립니다.
   그 주에 토·일 청소가 배정돼 있어도 7칸으로 그립니다 — 빠뜨리지 않으려고. */
/* [2026-12-29] 그 주에 토·일 청소만 있는 분은 토·일 두 칸만 그립니다(평일 빈칸을 없앰).
   평일 청소가 하나라도 있으면 빠지지 않게 월~일을 다 그립니다. 돌려주는 값은 그릴 요일 번호(0=월)입니다. */
function wkDaysFor_(staffName, monDs){
  const st = (cachedStaff || []).find(s => (s.name || '').trim() === (staffName || '').trim());
  const all = [0, 1, 2, 3, 4, 5, 6], mon = new Date(monDs + 'T00:00:00');
  if (st && /주말/.test(st.notes || '')) return all;
  const on = all.filter(i => {
    const ds = ymd_(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
    return (cleaningTasksByDate[ds] || []).some(t => t.status !== 'not_needed' && (t.assigned_staff?.name || '') === staffName);
  });
  if (!on.some(i => i > 4)) return all.slice(0, 5);
  return on.some(i => i < 5) ? all : [5, 6];
}
/* [2026-11-02] 로고를 카드 머리말에 넣습니다. 파일을 불러오면 느리고 실패할 수 있어서
   이미지 자체를 코드에 박아 둡니다(5KB). 못 그려도 카드는 그대로 나옵니다. */
const WK_LOGO_B64 = 'data:image/png;base64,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';
let WK_LOGO_IMG = null;
function wkLoadLogo_(){
  return new Promise(res => {
    if (WK_LOGO_IMG) return res(WK_LOGO_IMG);
    const im = new Image();
    im.onload  = () => { WK_LOGO_IMG = im; res(im); };
    im.onerror = () => res(null);
    im.src = WK_LOGO_B64;
  });
}
/* 실장님 언어에 맞춘 말. 일별 카드와 같은 기준(staff.lang)을 씁니다. */
const WK_L = {
  ko: { title: '주간 청소 작업표', towel: '수건', water: '생수', note: '숫자는  수건 · 생수', dow: ['월','화','수','목','금','토','일'] },
  ja: { title: '週間清掃予定表',   towel: 'タオル', water: '飲料水', note: '数字は  タオル・飲料水', dow: ['月','火','水','木','金','土','日'] },
  en: { title: 'Weekly Cleaning',  towel: 'Towels', water: 'Water',  note: 'Numbers: towels · water', dow: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] }
};
const WK_FT  = "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',-apple-system,sans-serif";
/* 그 주 월요일부터 금요일까지, 이 실장님 몫만 요일별로 모읍니다. */
function weekCardDays_(staffName, monDs){
  const mon = new Date(monDs + 'T00:00:00');
  return wkDaysFor_(staffName, monDs).map(i => {
    const dow = WK_DOW[i];
    const d  = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    const ds = ymd_(d);
    const tasks = (cleaningTasksByDate[ds] || [])
      .filter(t => t.status !== 'not_needed' && (t.assigned_staff?.name || '') === staffName)
      .map(t => ({ room: t.rooms?.room_number || '?', sup: cleaningShareSupplies(t), xbed: memoExtraBedding_(t.memo) }));
    return { dow, di: i, md: `${d.getMonth()+1}/${d.getDate()}`, tasks };
  });
}
/* [2026-12-24] 메모에 「이불 … 추가」라고 적으면 주간 카드에도 이불 그림과 느낌표를 띄웁니다.
   주간 카드에는 메모가 안 나와서, 주간 카드만 받으신 분은 추가 이불을 놓칠 수 있었습니다.
   개수를 안 적으면 1개로 봅니다. 「이불 폐기물 처리」처럼 추가가 아닌 메모는 세지 않습니다. */
function memoExtraBedding_(memo){
  const s = String(memo || '');
  if (!/이불/.test(s) || !/추가/.test(s)) return 0;
  const m = s.match(/이불\s*(?:세트)?\s*(\d{1,2})/);
  return m ? Number(m[1]) : 1;
}
function renderWeekCardCanvas_(staffName, monDs){
  const days = weekCardDays_(staffName, monDs);
  const maxRooms = Math.max(1, ...days.map(d => d.tasks.length));
  /* [2026-11-02] 담는 것은 객실 · 수건 · 생수뿐입니다.
     인원·박수·금액은 넣지 않습니다 — 실장님이 챙기실 건 개수라서.
     폰에서 보시는 걸 전제로 칸을 넓히고 글씨를 키웠습니다. 가로 5칸이라
     폰 화면에서는 한 칸이 손가락 하나 폭밖에 안 됩니다. */
  const L = WK_L[shareLangOf_(staffName)] || WK_L.ko;
  /* [2026-11-02] 가로 660×세로 344라 폰에서 띠처럼 보였습니다.
     칸을 132→120으로 좁히고 줄 높이·글씨를 키워 세로를 벌렸습니다(600×408).
     최소 3줄을 잡아 두는 이유: 방이 하나뿐인 주에도 카드 모양이 같아야
     매주 받으시는 분이 같은 자리에서 같은 걸 찾습니다. */
  const ND = days.length;                      // 5 = 월~금, 7 = 월~일, 2 = 토·일
  const COLW = ND === 7 ? 110 : ND === 2 ? 180 : 120, W = COLW * ND, SC = 3;
  const HEAD = 84, DOWH = 48, CNTH = 30, ROOM = 38, SUP = 40, PADT = 18, PADB = 24;
  const bodyH = PADT + Math.max(maxRooms, 3) * (ROOM + SUP) + PADB;
  const NOTEH = 0;
  const H = HEAD + DOWH + CNTH + bodyH;
  const cv = document.createElement('canvas');
  cv.width = W * SC; cv.height = H * SC;
  const ctx = cv.getContext('2d'); ctx.scale(SC, SC);

  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

  /* [2026-11-02] 머리말: 로고 · 실장님 · 기간을 한 덩어리로 왼쪽에 모읍니다.
     색은 쓰지 않습니다 — 검정 바탕에 흰 글씨, 크기로만 구분합니다. */
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, HEAD);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  let tx = 20;
  if (WK_LOGO_IMG) { ctx.drawImage(WK_LOGO_IMG, 20, 17, 50, 50); tx = 20 + 50 + 16; }
  /* [2026-11-02] 받으시는 분 호칭입니다. 일본어·영어 카드에서도 호칭은 한국어로 둡니다. */
  const who = staffName ? (/실장님\s*$/.test(staffName) ? staffName : staffName + ' 실장님') : '미배정';
  ctx.fillStyle = '#ffffff'; ctx.font = '700 22px ' + WK_FT;
  ctx.fillText(who, tx, 40);
  const last = days[ND - 1];
  ctx.fillStyle = '#bdbdb8'; ctx.font = '700 19px ' + WK_FT;
  ctx.fillText(`${days[0].md} ~ ${last.md}`, tx, 66);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9a9a96'; ctx.font = '400 13px ' + WK_FT;
  ctx.fillText(L.title, W - 20, 64);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#F4F4F2'; ctx.fillRect(0, HEAD, W, DOWH);
  days.forEach((d, i) => {
    const cx = i * COLW + COLW / 2;
    ctx.textAlign = 'center';
    /* [2026-11-02] 요일보다 날짜가 먼저 눈에 들어와야 해서 「11/3(월)」 한 줄로 둡니다.
       크기 순서는 날짜 > 객실 > 비품입니다. 날짜가 기준이라 제일 커야 합니다. */
    ctx.fillStyle = '#1b1b1b'; ctx.font = '700 17px ' + WK_FT;
    ctx.fillText(`${d.md}(${L.dow[d.di]})`, cx, HEAD + 29);
    /* [2026-11-02] 그날 몇 실인지, 날짜 줄 아래에 줄을 하나 더 두고 숫자만 적습니다.
       날짜에 붙이면 날짜의 일부처럼 읽혀서 따로 떼었습니다.
       청소가 없는 날은 비워 둡니다 — 0을 적으면 괜히 눈에 걸립니다. */
    if (d.tasks.length) {
      ctx.fillStyle = '#1b1b1b'; ctx.font = '700 15px ' + WK_FT;
      ctx.fillText(String(d.tasks.length), cx, HEAD + DOWH + 21);
    }
  });
  ctx.textAlign = 'left';

  /* [2026-11-02] 세로줄을 더 연하게. 선이 셀수록 표가 빽빽해 보입니다. */
  ctx.strokeStyle = '#E6E6E2'; ctx.lineWidth = 1;
  for (let i = 1; i < ND; i++){
    ctx.beginPath(); ctx.moveTo(i * COLW + 0.5, HEAD); ctx.lineTo(i * COLW + 0.5, H - NOTEH); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, HEAD + DOWH + 0.5); ctx.lineTo(W, HEAD + DOWH + 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, HEAD + DOWH + CNTH + 0.5); ctx.lineTo(W, HEAD + DOWH + CNTH + 0.5); ctx.stroke();

  days.forEach((d, i) => {
    const x0 = i * COLW, cx = x0 + COLW / 2;
    let y = HEAD + DOWH + CNTH + PADT;
    d.tasks.forEach(t => {
      /* [2026-11-02] 객실 띠는 검정 반전. 색을 호실별로 넣어 봤지만 다섯 색이 한꺼번에
         보여 오히려 난잡했고, 카톡 압축·흑백 인쇄·햇빛 아래에서는 연한 색이 다 사라집니다.
         검정 한 가지면 어느 조건에서도 띠가 남습니다. */
      ctx.fillStyle = '#111111'; ctx.fillRect(x0 + 1, y, COLW - 2, ROOM);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff'; ctx.font = '700 16px ' + WK_FT;
      /* [2026-11-19] 주간 카드에도 차렵이불 표시 — 필요할 때만 객실 띠 오른쪽에 이불 아이콘과 개수.
         전에는 일별 카드에만 있어서 주간 카드로 받으신 날은 이불을 못 챙길 수 있었습니다. */
      const _xb = t.xbed || 0;
      const _bd = ((t.sup && t.sup.bedding > 0) ? t.sup.bedding : 0) + _xb;
      ctx.fillText(RH(t.room), _xb ? cx - 22 : _bd ? cx - 12 : cx, y + 26);
      if (_bd) {
        const bx = x0 + COLW - (_xb ? 44 : 30);
        ctx.save(); ctx.translate(bx, y + 8); ctx.scale(0.62, 0.62); drawBeddingIcon_(ctx, 0, 0); ctx.restore();
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = '700 13px ' + WK_FT;
        ctx.fillText(String(_bd), bx + (_xb ? 27 : 9), y + 25);
        if (_xb) {   /* 따로 요청한 이불 — 빨간 동그라미 느낌표 */
          ctx.beginPath(); ctx.arc(bx + 17, y + 19, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = '#e5372a'; ctx.fill();
          ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '800 12px ' + WK_FT;
          ctx.fillText('!', bx + 17, y + 23.5);
        }
        ctx.textAlign = 'center';
      }
      /* [2026-11-02] 연한 회색이라 폰에서 안 읽혀서 진하게·굵게 바꿨습니다.
         실장님이 실제로 챙기시는 숫자라 객실번호 다음으로 잘 보여야 합니다. */
      /* [2026-11-02] 「수건 6 · 생수 2」를 칸마다 적으니 같은 글자가 아홉 번 반복돼
         표가 빽빽해 보였습니다. 일별 카드에서 쓰던 수건·생수 아이콘을 그대로 가져와
         글자를 지웠습니다 — 말이 필요 없고, 언어가 달라도 그림은 그대로입니다. */
      const ICS = 0.8, ICT = 22 * ICS, ICW = 14 * ICS, GAPI = 5, MIDI = 12;
      const tTxt = String(t.sup.towels), wTxt = String(t.sup.water);
      ctx.font = '700 17px ' + WK_FT;
      const tW = ctx.measureText(tTxt).width, wW = ctx.measureText(wTxt).width;
      let px = cx - (ICT + GAPI + tW + MIDI + ICW + GAPI + wW) / 2;
      const iy = y + ROOM + 7;
      ctx.save(); ctx.translate(px + ICT / 2, iy); ctx.scale(ICS, ICS);
      drawTowelIcon_(ctx, 0, 0); ctx.restore();
      px += ICT + GAPI;
      ctx.textAlign = 'left'; ctx.fillStyle = '#1b1b1b';
      ctx.fillText(tTxt, px, iy + 16);
      px += tW + MIDI;
      ctx.save(); ctx.translate(px + ICW / 2, iy); ctx.scale(ICS, ICS);
      drawWaterIcon_(ctx, 0, 0); ctx.restore();
      px += ICW + GAPI;
      ctx.fillText(wTxt, px, iy + 16);
      ctx.textAlign = 'center';
      ctx.textAlign = 'left';
      y += ROOM + SUP;
    });
  });
  return cv;
}

/* 실장님 이름, 그 주 월요일(YYYY-MM-DD), 청소 목록, 실장님 목록 → 그림 */
window.wkLogo = wkLoadLogo_;
window.weekCard = async function (name, mon, tasks, staff) {
  await wkLoadLogo_();
  cachedStaff = staff || []; cleaningTasksByDate = {};
  (tasks || []).slice().sort((a, b) => String(a.rooms?.room_number || '').localeCompare(String(b.rooms?.room_number || ''))).forEach(t => { (cleaningTasksByDate[t.scheduled_date] = cleaningTasksByDate[t.scheduled_date] || []).push(t); });
  return renderWeekCardCanvas_(name, mon);
};
})();
