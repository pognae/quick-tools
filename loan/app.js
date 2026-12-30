/* 대출 갈아타기 손익분기 시뮬레이터 */
(function () {
  'use strict';
  var $ = QT.$, won = QT.won, pct = QT.pct, fmtInt = QT.fmtInt;

  var st = { balance: 30000, years: 20, oldRate: 4.5, newRate: 3.7, feeRate: 0.7, extra: 50, method: 'annuity' };
  var p = {};
  p.balance = QT.bindPair({ range: $('#balanceR'), num: $('#balance'), min: 0, max: 1000000, onChange: function (v) { st.balance = v; render(); } });
  p.years = QT.bindPair({ range: $('#yearsR'), num: $('#years'), min: 1, max: 50, onChange: function (v) { st.years = v; render(); } });
  p.oldRate = QT.bindPair({ range: $('#oldRateR'), num: $('#oldRate'), min: 0, max: 30, format: function (v) { return String(Math.round(v * 100) / 100); }, onChange: function (v) { st.oldRate = v; render(); } });
  p.newRate = QT.bindPair({ range: $('#newRateR'), num: $('#newRate'), min: 0, max: 30, format: function (v) { return String(Math.round(v * 100) / 100); }, onChange: function (v) { st.newRate = v; render(); } });
  p.feeRate = QT.bindPair({ range: $('#feeRateR'), num: $('#feeRate'), min: 0, max: 10, format: function (v) { return String(Math.round(v * 100) / 100); }, onChange: function (v) { st.feeRate = v; render(); } });
  p.extra = QT.bindPair({ range: $('#extraR'), num: $('#extra'), min: 0, max: 10000, onChange: function (v) { st.extra = v; render(); } });

  document.querySelectorAll('input[name="method"]').forEach(function (r) {
    r.addEventListener('change', function () { st.method = r.value; render(); });
  });

  ['balance', 'years', 'oldRate', 'newRate', 'feeRate', 'extra'].forEach(function (k) { p[k].set(st[k]); });

  function loanCalc(P, ratePct, years) {
    var Pwon = P * 10000;
    var n = Math.max(1, Math.round(years * 12));
    var r = ratePct / 100 / 12;
    if (st.method === 'annuity') {
      var m = r === 0 ? Pwon / n : Pwon * r / (1 - Math.pow(1 + r, -n));
      return { monthly: m, totalInterest: m * n - Pwon, n: n };
    }
    var first = Pwon / n + Pwon * r;
    var totalInt = Pwon * r * (n + 1) / 2;
    return { monthly: Pwon / n + Pwon * r, firstMonth: first, totalInterest: totalInt, n: n };
  }

  function addMonths(base, months) {
    var d = new Date(base.getFullYear(), base.getMonth() + months, 1);
    return d.getFullYear() + '.' + (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1);
  }

  function render() {
    var oldL = loanCalc(st.balance, st.oldRate, st.years);
    var newL = loanCalc(st.balance, st.newRate, st.years);
    var n = oldL.n;
    var fee = st.balance * st.feeRate / 100; // 만원
    var extra = st.extra;
    var cost = fee + extra;
    var intSave = oldL.totalInterest - newL.totalInterest; // 원
    var intSaveMan = intSave / 10000;
    var monthlySave = intSave / n; // 원/월 평균
    var curMonthlyDiff = oldL.monthly - newL.monthly; // 원
    var bepMonths = monthlySave > 0 ? (cost <= 0 ? 0 : Math.ceil(cost * 10000 / monthlySave)) : Infinity;
    var netSaveMan = intSaveMan - cost;

    $('#outSaveMonth').textContent = monthlySave > 0 ? won(monthlySave) : won(monthlySave);
    $('#outSaveSub').textContent = '첫 달 월 상환액 차이 ' + won(curMonthlyDiff) + ' · 총 이자 절감 ' + QT.shortWon(intSave);
    var v = $('#outVerdict');
    if (monthlySave <= 0) {
      v.textContent = '갈아타기 불리 — 새 금리가 더 높거나 같습니다';
      v.className = 'verdict bad';
    } else if (bepMonths <= n) {
      v.textContent = '갈아타기 유리 — ' + (bepMonths === 0 ? '초기 비용 없음' : bepMonths + '개월 후 손익분기') + ', 순 절감 ' + QT.shortWon(netSaveMan * 10000);
      v.className = 'verdict good';
    } else {
      v.textContent = '남은 기간 안에 비용 회수 불가 — 불리';
      v.className = 'verdict bad';
    }

    $('#outIntSave').textContent = QT.shortWon(intSave) + ' (' + won(intSave) + ')';
    $('#outFee').textContent = QT.won(fee * 10000);
    $('#outExtra').textContent = QT.won(extra * 10000);
    $('#outCost').textContent = QT.won(cost * 10000);

    if (!isFinite(bepMonths)) {
      $('#outBep').textContent = '–';
      $('#outBepSub').textContent = '절감액 없음';
    } else if (bepMonths > n) {
      $('#outBep').textContent = bepMonths + '개월 (남은 ' + n + '개월 초과)';
      $('#outBepSub').textContent = '남은 기간 안에 회수 불가';
    } else {
      $('#outBep').textContent = bepMonths + '개월';
      $('#outBepSub').textContent = bepMonths === 0 ? '초기 비용 없음 — 첫 달부터 절감' : '지금 갈아타면 약 ' + addMonths(new Date(), bepMonths) + '경 회수';
    }
    $('#outNetSave').textContent = (netSaveMan >= 0 ? '+' : '-') + QT.shortWon(Math.abs(netSaveMan) * 10000);

    var rows = [
      ['금리', pct(st.oldRate, 2), pct(st.newRate, 2), (st.newRate - st.oldRate > 0 ? '+' : '') + pct(st.newRate - st.oldRate, 2) + 'p'],
      [st.method === 'annuity' ? '월 상환액 (원리금균등)' : '첫 달 상환액 (원금균등)', won(oldL.monthly), won(newL.monthly), (newL.monthly - oldL.monthly <= 0 ? '-' : '+') + won(Math.abs(newL.monthly - oldL.monthly))],
      ['총 이자', QT.shortWon(oldL.totalInterest), QT.shortWon(newL.totalInterest), '-' + QT.shortWon(intSave)],
      ['중도상환수수료 · 부대비용', '—', QT.shortWon(cost * 10000), '+' + QT.shortWon(cost * 10000)],
      ['순 절감액 (총 이자 절감 − 비용)', '—', (netSaveMan >= 0 ? '+' : '-') + QT.shortWon(Math.abs(netSaveMan) * 10000), (netSaveMan >= 0 ? '+' : '-') + QT.shortWon(Math.abs(netSaveMan) * 10000)]
    ];
    $('#cmpTable tbody').innerHTML = rows.map(function (r, i) {
      return '<tr' + (i === rows.length - 1 ? ' class="hl"' : '') + '><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + r[2] + '</td><td class="r">' + r[3] + '</td></tr>';
    }).join('');
  }

  render();
})();
