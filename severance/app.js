/* 퇴직금·연차수당 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, fmtInt = QT.fmtInt, toNum = QT.toNum, shortWon = QT.shortWon;

  var tab = 'sev';

  function minusMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() - n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  }
  function diffYMD(start, end) {
    var y = end.getFullYear() - start.getFullYear();
    var m = end.getMonth() - start.getMonth();
    var d = end.getDate() - start.getDate();
    if (d < 0) { m--; d += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return { y: y, m: m, d: d };
  }

  function renderSeverance() {
    var hire = QT.parseDate($('#hireDate').value);
    var leave = QT.parseDate($('#leaveDate').value);
    var warn = $('#sevWarn');
    if (!hire || !leave || leave < hire) {
      $('#outTenure').textContent = '날짜를 확인하세요';
      warn.hidden = true;
      return;
    }
    var daysWork = QT.daysBetween(hire, leave) + 1;
    var ymd = diffYMD(hire, leave);
    var d3start = minusMonths(leave, 3);
    var days3 = QT.daysBetween(d3start, leave);

    $('#outTenure').textContent = ymd.y + '년 ' + ymd.m + '개월 ' + ymd.d + '일 (' + fmtInt(daysWork) + '일)';

    var wage3 = Math.max(0, toNum($('#wage3').value));
    var bonus = Math.max(0, toNum($('#bonus').value));
    var leavePay = Math.max(0, toNum($('#leavePay').value));
    var bonusAdd = bonus * 3 / 12;
    var leaveAdd = leavePay * 3 / 12;
    var wageTotal = wage3 + bonusAdd + leaveAdd;
    var avgDaily = days3 > 0 ? wageTotal / days3 : 0;

    var eligible = daysWork >= 365 && ymd.y >= 1;
    warn.hidden = eligible;
    var severance = eligible ? avgDaily * 30 * (daysWork / 365) : 0;

    $('#outAvgDaily').textContent = won(avgDaily);
    $('#outWageTotal').textContent = won(wageTotal);
    $('#outDays3').textContent = fmtInt(days3) + '일';
    $('#outDaysWork').textContent = fmtInt(daysWork) + '일';
    $('#outSeverance').textContent = won(severance);

    var rows = [
      ['최근 3개월 급여', won(wage3)],
      ['상여금 가산 (연간 × 3/12)', won(bonusAdd)],
      ['연차수당 가산 (연간 × 3/12)', won(leaveAdd)],
      ['3개월 임금 총액', won(wageTotal)],
      ['최근 3개월 일수 (' + QT.fmtDateDot(d3start) + ' ~ ' + QT.fmtDateDot(leave) + ')', fmtInt(days3) + '일'],
      ['1일 평균임금', won(avgDaily)],
      ['재직일수 (입사일 포함)', fmtInt(daysWork) + '일'],
      ['지급률 (재직일수 ÷ 365)', (daysWork / 365).toFixed(3)]
    ];
    $('#sevTable tbody').innerHTML = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td></tr>';
    }).join('') + '<tr class="hl"><td>예상 퇴직금 (세전)</td><td class="r">' + won(severance) + '</td></tr>';

    if (tab === 'sev') {
      $('#outHeroLabel').textContent = '예상 퇴직금 (세전)';
      $('#outHero').textContent = eligible ? shortWon(severance) : '0원';
      $('#outHeroSub').textContent = eligible
        ? won(severance) + ' · 1일 평균임금 ' + won(avgDaily)
        : '근속 1년 미만 — 법정 퇴직금 대상 아님';
    }
  }

  function renderLeave() {
    var tWage = Math.max(0, toNum($('#tWage').value));
    var days = Math.max(0, toNum($('#leaveDays').value));
    var hourly = tWage / 209;
    var daily = hourly * 8;
    var pay = daily * days;
    $('#outHourly').textContent = won(hourly);
    $('#outDailyLeave').textContent = won(daily);
    $('#outLeavePay').textContent = won(pay);
    $('#outLeaveLbl').textContent = days + '일 × 1일 통상임금 ' + won(daily);
    if (tab === 'leave') {
      $('#outHeroLabel').textContent = '잔여 연차수당 (세전)';
      $('#outHero').textContent = shortWon(pay);
      $('#outHeroSub').textContent = won(pay) + ' · 미사용 연차 ' + days + '일';
    }
  }

  function setTab(v) {
    tab = v;
    $('#panelSev').hidden = v !== 'sev';
    $('#panelLeave').hidden = v !== 'leave';
    $('#sideSev').hidden = v !== 'sev';
    renderSeverance();
    renderLeave();
  }

  $$('input[name="stab"]').forEach(function (r) {
    r.addEventListener('change', function () { setTab(r.value); });
  });
  ['hireDate', 'leaveDate', 'wage3', 'bonus', 'leavePay'].forEach(function (id) {
    $('#' + id).addEventListener('input', renderSeverance);
    $('#' + id).addEventListener('change', renderSeverance);
  });
  ['tWage', 'leaveDays'].forEach(function (id) {
    $('#' + id).addEventListener('input', renderLeave);
  });

  renderSeverance();
  renderLeave();
})();
