/* 날짜·디데이·영업일·근속기간 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, fmtInt = QT.fmtInt, fmtDateKR = QT.fmtDateKR, isoDate = QT.isoDate, parseDate = QT.parseDate, daysBetween = QT.daysBetween;

  var st = { tab: 'between' };
  var DAY = 86400000;

  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function isWeekend(d) { var w = d.getDay(); return w === 0 || w === 6; }
  function addMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  }
  function diffYMD(start, end) {
    var y = end.getFullYear() - start.getFullYear();
    var m = end.getMonth() - start.getMonth();
    var dd = end.getDate() - start.getDate();
    if (dd < 0) { m--; dd += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return { y: y, m: m, d: dd };
  }
  function businessDaysBetween(start, end) {
    // 시작일 다음 날부터 종료일까지(종료일 포함) 평일 수
    var sign = end >= start ? 1 : -1;
    var a = sign > 0 ? start : end, b = sign > 0 ? end : start;
    var n = 0, cur = addDays(a, 1);
    while (cur <= b) { if (!isWeekend(cur)) n++; cur = addDays(cur, 1); }
    return n * sign;
  }
  function addBusinessDays(d, n) {
    if (n === 0) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var step = n > 0 ? 1 : -1, left = Math.abs(n), cur = d;
    while (left > 0) {
      cur = addDays(cur, step);
      if (!isWeekend(cur)) left--;
    }
    return cur;
  }

  function setHero(label, value, sub) {
    $('#outHeroLabel').textContent = label;
    $('#outHero').textContent = value;
    $('#outHeroSub').textContent = sub;
  }
  function setRows(rows) {
    rows.forEach(function (r, i) {
      var n = i + 1;
      $('#row' + n).hidden = !r;
      if (r) { $('#r' + n + 'k').textContent = r[0]; $('#r' + n + 'v').textContent = r[1]; }
    });
  }

  function render() {
    var tab = st.tab;
    $('#panelBetween').hidden = tab !== 'between';
    $('#panelAdd').hidden = tab !== 'add';
    $('#panelDday').hidden = tab !== 'dday';
    $('#panelTenure').hidden = tab !== 'tenure';

    if (tab === 'between') {
      var s = parseDate($('#bStart').value), e = parseDate($('#bEnd').value);
      if (!s || !e) { setHero('두 날짜 사이 일수', '–', '날짜를 입력하세요'); setRows([]); return; }
      var diff = daysBetween(s, e);
      var absDiff = Math.abs(diff);
      var biz = businessDaysBetween(s, e);
      var ymd = diffYMD(s < e ? s : e, s < e ? e : s);
      setHero('두 날짜 사이 일수', fmtInt(diff) + '일', fmtDateKR(s) + ' ~ ' + fmtDateKR(e));
      setRows([
        ['총 일수 (종료일 − 시작일)', fmtInt(diff) + '일'],
        ['시작일 포함', fmtInt(Math.abs(diff) + 1) + '일'],
        ['주', Math.floor(absDiff / 7) + '주 ' + (absDiff % 7) + '일'],
        ['개월 (달력 기준)', ymd.y + '년 ' + ymd.m + '개월 ' + ymd.d + '일'],
        ['영업일 (주말 제외)', fmtInt(biz) + '일']
      ]);
    } else if (tab === 'add') {
      var base = parseDate($('#aBase').value);
      var n = Math.round(QT.toNum($('#aN').value));
      if (!base) { setHero('날짜 더하기', '–', '기준일을 입력하세요'); setRows([]); return; }
      var cal = addDays(base, n);
      var bizDate = addBusinessDays(base, n);
      var calCount = daysBetween(base, bizDate);
      setHero('날짜 더하기 결과', fmtDateKR(cal), fmtDateKR(base) + ' + ' + fmtInt(n) + '일');
      setRows([
        ['달력일 결과', fmtDateKR(cal)],
        ['달력일 요일', fmtDateKR(cal).match(/\((.)\)/)[1] + '요일'],
        ['영업일 결과 (주말 제외)', fmtDateKR(bizDate)],
        ['영업일 기준 달력일 차이', fmtInt(calCount) + '일'],
        ['계산 방식', n >= 0 ? '기준일 다음 날부터 평일 세기' : '기준일 전날부터 평일 거꾸로 세기']
      ]);
    } else if (tab === 'dday') {
      var tb = parseDate($('#tBase').value), tt = parseDate($('#tTarget').value);
      if (!tb || !tt) { setHero('디데이', '–', '날짜를 입력하세요'); setRows([]); return; }
      var d = daysBetween(tb, tt);
      var label = d > 0 ? 'D-' + fmtInt(d) : (d === 0 ? 'D-DAY' : 'D+' + fmtInt(-d));
      var sub = d > 0 ? fmtInt(d) + '일 남음' : (d === 0 ? '오늘' : fmtInt(-d) + '일 지남');
      setHero('디데이', label, fmtDateKR(tt) + ' · ' + sub);
      var absD = Math.abs(d);
      var bizLeft = businessDaysBetween(tb, tt);
      setRows([
        ['기준일', fmtDateKR(tb)],
        ['목표일', fmtDateKR(tt)],
        ['남은 일수', d > 0 ? fmtInt(d) + '일 남음' : (d === 0 ? 'D-DAY' : fmtInt(-d) + '일 지남')],
        ['주 단위', Math.floor(absD / 7) + '주 ' + (absD % 7) + '일 ' + (d >= 0 ? '남음' : '지남')],
        ['영업일 기준', fmtInt(Math.abs(bizLeft)) + '영업일 ' + (d > 0 ? '남음' : (d === 0 ? 'D-DAY' : '지남'))]
      ]);
    } else {
      var hire = parseDate($('#eHire').value), eb = parseDate($('#eBase').value);
      if (!hire || !eb || eb < hire) { setHero('근속기간', '–', '입사일과 기준일을 확인하세요'); setRows([]); return; }
      var days = daysBetween(hire, eb) + 1;
      var t = diffYMD(hire, eb);
      setHero('근속기간', t.y + '년 ' + t.m + '개월 ' + t.d + '일', '입사일 포함 총 ' + fmtInt(days) + '일');
      var months = (eb.getFullYear() - hire.getFullYear()) * 12 + (eb.getMonth() - hire.getMonth()) - (eb.getDate() < hire.getDate() ? 1 : 0);
      setRows([
        ['입사일', fmtDateKR(hire)],
        ['기준일', fmtDateKR(eb)],
        ['총 일수 (입사일 포함)', fmtInt(days) + '일'],
        ['총 개월', fmtInt(months) + '개월'],
        ['주', Math.floor((days - 1) / 7) + '주 ' + ((days - 1) % 7) + '일']
      ]);
    }
  }

  function setTab(v) { st.tab = v; render(); }

  $$('input[name="dt"]').forEach(function (r) { r.addEventListener('change', function () { setTab(r.value); }); });
  ['bStart', 'bEnd', 'aBase', 'aN', 'tBase', 'tTarget', 'eHire', 'eBase'].forEach(function (id) {
    $('#' + id).addEventListener('input', render);
    $('#' + id).addEventListener('change', render);
  });
  $$('[data-dquick]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var base = parseDate($('#tBase').value) || new Date();
      var k = btn.getAttribute('data-dquick'), target;
      if (k === '1m') target = addMonths(base, 3);
      else if (k === '1y') target = addMonths(base, 12);
      else if (k === '100d') target = addDays(base, 100);
      else if (k === '30d') target = addDays(base, 30);
      else target = base;
      $('#tTarget').value = isoDate(target);
      render();
    });
  });

  // 기준일 기본값 = 오늘
  var today = new Date();
  $('#tBase').value = isoDate(today);

  render();
})();
