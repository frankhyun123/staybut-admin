/* 스테이봇 응답기 — 매뉴얼북 안의 스테이봇이 묻는 네 가지에만 답합니다.
   [보안] 물어볼 수 있는 종류는 아래 HANDLERS 에 적힌 네 가지뿐입니다.
          질의문은 전부 이 파일에서 만들고, 바깥에서 받은 글자는 날짜 해석에만 씁니다.
          rooms 에서 door_code · wifi_password 같은 칸은 아예 가져오지 않습니다.
   2026-12-24 */
(function () {
  'use strict';
  var URL_ = 'https://ijvfwajtotbqfxpdlcal.supabase.co';
  var TENANT = '00000000-0000-0000-0000-000000000001';
  var sb = null;

  function client() {
    if (sb) return sb;
    var lib = window.supabase;
    if (!lib || !lib.createClient) return null;
    var key = document.documentElement.innerHTML.match(/sb_publishable_[A-Za-z0-9_-]+/);
    if (!key) return null;
    sb = lib.createClient(URL_, key[0], {
      auth: { storageKey: 'sb-ijvfwajtotbqfxpdlcal-auth-token', persistSession: true, autoRefreshToken: false }
    });
    return sb;
  }

  // ── 날짜 (한국 시간) ──────────────────────────────────
  function kst(d) { return new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10); }
  function today() { return kst(new Date()); }
  function shift(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function monthRange(iso, back) {
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 - (back || 0);
    var a = new Date(Date.UTC(y, m, 1)), b = new Date(Date.UTC(y, m + 1, 0));
    return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)];
  }
  function pickDay(q) {
    var t = today();
    if (/모레/.test(q)) return [shift(t, 2), '모레'];
    if (/내일/.test(q)) return [shift(t, 1), '내일'];
    if (/주말/.test(q)) { var d = new Date(t + 'T00:00:00Z'), g = (6 - d.getUTCDay() + 7) % 7; return [shift(t, g), '이번 주말(토)']; }
    return [t, '오늘'];
  }

  // ── 공통 조회 ────────────────────────────────────────
  function rooms(db) {
    return db.from('rooms').select('id,room_number,is_active').eq('tenant_id', TENANT).order('room_number');
  }
  var LIVE = 'booking_status.not.ilike.%cancel%,booking_status.is.null';

  var HANDLERS = {
    // 오늘 예약·체크인
    today: function (db, q) {
      var dd = pickDay(q), d = dd[0], label = dd[1];
      return Promise.all([
        db.from('bookings').select('room_id,checkin_date,checkout_date,num_guests,booking_status,channel_id')
          .eq('tenant_id', TENANT).lte('checkin_date', d).gte('checkout_date', d).or(LIVE),
        rooms(db),
        db.from('channels').select('id,name')
      ]).then(function (r) {
        if (r[0].error) throw r[0].error;
        var bk = r[0].data || [], rm = (r[1].data || []).filter(function (x) { return x.is_active !== false; });
        var ch = {}; (r[2].data || []).forEach(function (c) { ch[c.id] = c.name; });
        var name = {}; rm.forEach(function (x) { name[x.id] = x.room_number + '호'; });
        var out = 0, inn = 0, stay = 0, occ = 0, rows = [], used = {};
        bk.forEach(function (b) {
          var what = b.checkout_date === d ? '퇴실' : (b.checkin_date === d ? '입실' : '숙박중');
          if (what === '퇴실') out++; else if (what === '입실') inn++; else stay++;
          if (b.checkout_date !== d) { occ++; used[b.room_id] = 1; }
          rows.push({ room: name[b.room_id] || '?', what: what, ch: ch[b.channel_id] || '-' });
        });
        rows.sort(function (a, b) { return a.room < b.room ? -1 : 1; });
        var free = rm.filter(function (x) { return !used[x.id]; }).map(function (x) { return x.room_number + '호'; });
        return { label: label, out: out, in: inn, stay: stay, occ: occ, rooms: rm.length, rows: rows, free: free };
      });
    },

    // 청소 일정·배정
    cleaning: function (db, q) {
      var dd = pickDay(q), d = dd[0], label = dd[1], to = d;
      if (/이번\s*주|주간|이번주/.test(q)) { to = shift(d, 6); label = '이번 주'; }
      return Promise.all([
        db.from('cleaning_tasks').select('room_id,scheduled_date,assigned_to,status')
          .eq('tenant_id', TENANT).gte('scheduled_date', d).lte('scheduled_date', to).order('scheduled_date'),
        rooms(db),
        db.from('staff').select('id,name').eq('tenant_id', TENANT)
      ]).then(function (r) {
        if (r[0].error) throw r[0].error;
        var name = {}; (r[1].data || []).forEach(function (x) { name[x.id] = x.room_number + '호'; });
        var who = {}; (r[2].data || []).forEach(function (x) { who[x.id] = x.name; });
        var rows = (r[0].data || []).map(function (t) {
          return { room: (d === to ? '' : t.scheduled_date.slice(5) + ' ') + (name[t.room_id] || '?'),
                   who: who[t.assigned_to] || '', done: t.status === 'done' || t.status === 'completed' };
        });
        return { label: label, rows: rows };
      });
    },

    // 매출·가동률
    revenue: function (db, q) {
      var back = /지난\s*달|저번\s*달/.test(q) ? 1 : 0;
      var mr = monthRange(today(), back), from = mr[0], to = mr[1], label = (back ? '지난달' : '이번 달');
      var pr = monthRange(today(), back + 1);
      return Promise.all([
        // 거래액은 체크인 기준, 가동률은 숙박일 기준이라 범위에 걸친 예약까지 가져옵니다.
        db.from('bookings').select('checkin_date,checkout_date,nights,gross_amount,booking_status')
          .eq('tenant_id', TENANT).lte('checkin_date', to).gt('checkout_date', from).or(LIVE),
        db.from('bookings').select('gross_amount,booking_status')
          .eq('tenant_id', TENANT).gte('checkin_date', pr[0]).lte('checkin_date', pr[1]).or(LIVE),
        rooms(db)
      ]).then(function (r) {
        if (r[0].error) throw r[0].error;
        var bk = r[0].data || [], nR = (r[2].data || []).filter(function (x) { return x.is_active !== false; }).length || 1;
        var end = (back ? to : today());
        var days = Math.round((new Date(end + 'T00:00:00Z') - new Date(from + 'T00:00:00Z')) / 864e5) + 1;
        var sum = 0, soldNights = 0, adrSum = 0, adrNights = 0;
        bk.forEach(function (b) {
          // 거래액·객단가는 이 달에 체크인한 예약만
          if (b.checkin_date >= from && b.checkin_date <= to) {
            sum += (+b.gross_amount || 0);
            adrSum += (+b.gross_amount || 0); adrNights += (+b.nights || 0);
          }
          // 가동률은 이 달 안에 실제로 잔 밤만 셉니다 (달을 넘긴 예약은 넘어간 밤을 빼고)
          var a = b.checkin_date > from ? b.checkin_date : from;
          var z = b.checkout_date < end ? b.checkout_date : shift(end, 1);
          var n = Math.round((new Date(z + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
          if (n > 0) soldNights += n;
        });
        var prev = 0; (r[1].data || []).forEach(function (b) { prev += (+b.gross_amount || 0); });
        var occ = Math.min(100, Math.round(soldNights / (nR * days) * 100));
        return { label: label, sum: Math.round(sum), occ: occ,
                 from: from.slice(5), end: end.slice(5),
                 adr: adrNights ? Math.round(adrSum / adrNights) : 0,
                 prev: Math.round(prev), prevLabel: (back ? '그 전달 전체' : '지난달 전체') };
      });
    },

    // 현재 요금 (CMS 설정값)
    price: function (db, q) {
      var dd = pickDay(q), d = dd[0], label = dd[1];
      return db.from('cms_price').select('room_number,channel,price,snap_date')
        .eq('tenant_id', TENANT).eq('stay_date', d).order('snap_date', { ascending: false })
        .then(function (r) {
          if (r.error) throw r.error;
          var seen = {}, rows = [];
          (r.data || []).forEach(function (x) {
            var k = x.room_number + '|' + x.channel;
            if (seen[k]) return; seen[k] = 1;
            rows.push({ room: x.room_number + '호 · ' + (x.channel || ''), price: +x.price || 0 });
          });
          rows.sort(function (a, b) { return a.room < b.room ? -1 : 1; });
          return { label: label + ' (' + d + ')', rows: rows.slice(0, 24) };
        });
    }
  };

  window.addEventListener('message', function (e) {
    var m = e.data;
    // 같은 주소(우리 화면)에서 온 요청에만 답한다
    if (e.origin !== location.origin || !m || m.type !== 'staybot' || !m.id) return;
    var src = e.source;
    function back(o) { try { src.postMessage(Object.assign({ type: 'staybot:res', id: m.id }, o), e.origin); } catch (x) {} }
    var fn = HANDLERS[m.kind];
    if (!fn) { back({ ok: false, err: 'unknown' }); return; }
    var db = client();
    if (!db) { back({ ok: false, err: 'noclient' }); return; }
    var q = String((m.arg && m.arg.q) || '').slice(0, 120);
    Promise.resolve().then(function () { return fn(db, q); })
      .then(function (data) { back({ ok: true, data: data }); })
      .catch(function (err) { console.warn('[staybot]', err && err.message); back({ ok: false, err: 'query' }); });
  });
})();
