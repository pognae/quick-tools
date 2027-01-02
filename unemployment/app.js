/* 실업급여(구직급여) 계산기 — /salary/와 동일한 2027 기준 상수(하한 68,480원, 상한 68,100원)를 사용합니다. */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, fmtInt = QT.fmtInt, toNum = QT.toNum, shortWon = QT.shortWon, pct = QT.pct;

  var MIN_WAGE_2027 = 10700;
  var FLOOR = Math.floor(MIN_WAGE_2027 * 8 * 0.8); // 68,480
  var CAP = 68100;                                  // 2026 기준 상한 (2027 확정 전)

  var DAYS = {
    0: [120, 120],
    1: [150, 180],
    2: [180, 210],
    3: [210, 240],
    4: [240, 270]
  };
  var PERIODS = ['1년 미만', '1년 이상 ~ 3년 미만', '3년 이상 ~ 5년 미만', '5년 이상 ~ 10년 미만', '10년 이상'];

  var st = { age: 'u50', insured: 3, monthly: 4000000 };

  function daysTable() {
    var html = PERIODS.map(function (name, i) {
      return '<tr data-row="' + i + '"><td>' + name + '</td><td class="r">' + DAYS[i][0] + '일</td><td class="r">' + DAYS[i][1] + '일</td></tr>';
    }).join('');
    $('#daysTable tbody').innerHTML = html;
    $$('#daysTable tbody tr').forEach(function (tr) { tr.classList.remove('hl'); });
  }

  function render() {
    var baseDaily = st.monthly * 12 / 365;
    var raw = baseDaily * 0.6;
    var capped = Math.min(raw, CAP);
    var day = Math.max(capped, FLOOR);
    var days = DAYS[st.insured][st.age === 'o50' ? 1 : 0];
    var total = day * days;

    var note;
    if (raw <= FLOOR) note = '기초일액의 60%가 하한보다 낮아 하한액 ' + won(FLOOR) + '을 적용합니다.';
    else if (raw >= CAP) note = '기초일액의 60%(' + won(raw) + ')가 2026년 기준 상한액에 걸립니다. 다만 2027년에는 하한액(' + won(FLOOR) + ')이 더 커 하한액을 적용합니다.';
    else note = '기초일액의 60%를 그대로 적용합니다.';

    $('#outDay').textContent = won(day);
    $('#outDayNote').textContent = '기초일액 ' + won(baseDaily) + '의 60% = ' + won(raw) + ' · ' + (day === FLOOR ? '하한 적용' : (raw >= CAP ? '상한 적용' : '그대로 적용'));
    $('#outBase').textContent = won(baseDaily);
    $('#outRaw').textContent = won(raw);
    $('#outFloor').textContent = won(FLOOR);
    $('#outCap').textContent = won(CAP);
    $('#outDays').textContent = days + '일 (' + (st.age === 'o50' ? '50세 이상' : '50세 미만') + ')';
    $('#outMonth').textContent = won(day * 30);
    $('#outTotal').textContent = shortWon(total) + ' (' + won(total) + ')';
    $('#capNote').textContent = note + ' 대기기간 7일은 지급되지 않습니다.';

    $$('#daysTable tbody tr').forEach(function (tr) {
      var i = Number(tr.getAttribute('data-row'));
      tr.className = i === st.insured ? 'hl' : '';
    });
  }

  $$('input[name="uage"]').forEach(function (r) {
    r.addEventListener('change', function () { st.age = r.value; render(); });
  });
  $('#uinsured').addEventListener('change', function (e) { st.insured = Number(e.target.value); render(); });
  $('#umonthly').addEventListener('input', function (e) { st.monthly = Math.max(0, toNum(e.target.value)); render(); });

  daysTable();
  render();
})();
