/* 2027 연봉 실수령·건보료·실업급여·퇴직금
   계산 로직은 assets/salary-core.js(QTSalary)를 /salary-table/과 함께 사용합니다. */
(function () {
  'use strict';
  var $ = QT.$, won = QT.won, pct = QT.pct, shortWon = QT.shortWon;
  var S = window.QTSalary;

  var st = { basis: 'annual', amount: 5000, meal: 200000, family: 1, empRate: 2.0, tenure: 5, insured: 3, age: 'u50' };

  var pAmount = QT.bindPair({
    range: $('#amountR'), num: $('#amount'), min: 0, max: 100000,
    onChange: function (v) { st.amount = v; render(); }
  });
  var pMeal = QT.bindPair({
    range: $('#mealR'), num: $('#meal'), min: 0, max: 200000, step: 10000,
    onChange: function (v) { st.meal = v; render(); }
  });
  var pTenure = QT.bindPair({
    range: $('#tenureR'), num: $('#tenure'), min: 1, max: 50,
    onChange: function (v) { st.tenure = v; render(); }
  });

  document.querySelectorAll('input[name="basis"]').forEach(function (r) {
    r.addEventListener('change', function () {
      st.basis = r.value;
      if (st.basis === 'annual') {
        $('#amountLbl').textContent = '연봉 (세전)';
        $('#amountR').min = 1800; $('#amountR').max = 30000; $('#amountR').step = 100;
        pAmount.set(Math.max(1800, Math.min(30000, Math.round(st.amount * 12))));
      } else {
        $('#amountLbl').textContent = '월급 (세전)';
        $('#amountR').min = 150; $('#amountR').max = 2500; $('#amountR').step = 10;
        pAmount.set(Math.max(150, Math.min(2500, Math.round(st.amount / 12))));
      }
      render();
    });
  });
  $('#family').addEventListener('change', function (e) { st.family = Number(e.target.value); render(); });
  document.querySelectorAll('input[name="empRate"]').forEach(function (r) {
    r.addEventListener('change', function () { st.empRate = Number(r.value); render(); });
  });
  $('#insured').addEventListener('change', function (e) { st.insured = Number(e.target.value); render(); });
  document.querySelectorAll('input[name="age"]').forEach(function (r) {
    r.addEventListener('change', function () { st.age = r.value; render(); });
  });

  pAmount.set(st.amount); pMeal.set(st.meal); pTenure.set(st.tenure);

  function render() {
    var annual = st.basis === 'annual' ? st.amount * 10000 : st.amount * 10000 * 12;
    var r = S.calc({
      annual: annual, meal: st.meal, family: st.family, empRate: st.empRate,
      tenure: st.tenure, insured: st.insured, age: st.age
    });
    var monthlyGross = r.monthlyGross, taxable = r.taxable, taxableMonthly = r.taxableMonthly;
    var eDed = r.eDed, basic = r.basic, taxBase = r.taxBase, calcTax = r.calcTax;
    var earnCredit = r.earnCredit, stdCredit = r.stdCredit, decided = r.decided, localTax = r.localTax;
    var incomeTaxAnnual = r.incomeTaxAnnual, pension = r.pension, health = r.health, ltc = r.ltc;
    var empTotal = r.empTotal, emp = r.emp, insMonth = r.insMonth, insAnnual = r.insAnnual;
    var taxMonth = r.taxMonth, netMonth = r.netMonth, netAnnual = r.netAnnual, employer = r.employer;
    var baseDaily = r.baseDaily, rawDay = r.rawDay, dayBenefit = r.dayBenefit, days = r.days;
    var unempTotal = r.unempTotal, severance = r.severance;

    // ---- render ----
    $('#outNetMonth').textContent = won(netMonth);
    $('#outNetSub').textContent = '월 세전 ' + won(monthlyGross) + ' · 공제 ' + won(monthlyGross - netMonth) + ' (' + pct((monthlyGross - netMonth) / monthlyGross * 100, 1) + ')';
    var v = $('#outNetVerdict');
    v.textContent = '연 실수령 ' + shortWon(netAnnual) + ' · 연 세금 ' + shortWon(incomeTaxAnnual);
    v.className = 'verdict good';

    $('#outGross').textContent = shortWon(annual) + ' (' + won(annual) + ')';
    $('#outTaxable').textContent = shortWon(taxable);
    $('#outEarnDed').textContent = shortWon(eDed);
    $('#outFamilyLbl').textContent = r.family + '명 × 150만원';
    $('#outBasicDed').textContent = shortWon(basic);
    $('#outTaxBase').textContent = shortWon(taxBase);
    $('#outCalcTax').textContent = shortWon(calcTax);
    $('#outCredit').textContent = '-' + shortWon(earnCredit + stdCredit);
    $('#outIncomeTax').textContent = shortWon(incomeTaxAnnual);
    $('#outInsYear').textContent = shortWon(insAnnual);
    $('#outNetYear').textContent = shortWon(netAnnual) + ' (' + won(netAnnual) + ')';
    $('#outEmployer').textContent = won(employer);

    var rows = [
      ['국민연금 (근로자)', '5.0%', pension, true],
      ['건강보험 (근로자)', '3.595%', health, true],
      ['장기요양보험', '건보료 × 13.90%', ltc, true],
      ['고용보험 (실업급여)', pct(empTotal * 50, 2), emp, true],
      ['소득세', '–', decided / 12, true],
      ['지방소득세', '소득세 × 10%', localTax / 12, true],
      ['공제 합계', '', insMonth + taxMonth, false],
      ['월 실수령액', '', netMonth, false]
    ];
    var tbody = $('#deductTable tbody');
    tbody.innerHTML = rows.map(function (row) {
      var hl = row[3] ? '' : ' class="hl"';
      var annualVal = row[2] * 12;
      return '<tr' + hl + '><td>' + row[0] + '</td><td class="r">' + row[1] + '</td><td class="r">' + won(row[2]) + '</td><td class="r">' + won(annualVal) + '</td></tr>';
    }).join('');

    $('#outSeverance').textContent = shortWon(severance) + ' (' + won(severance) + ')';
    $('#outUnempDay').textContent = won(dayBenefit) + (dayBenefit === S.UNEMP_FLOOR ? ' (하한 적용)' : (rawDay >= S.UNEMP_CAP ? ' (상한 적용)' : ''));
    $('#outUnempMonth').textContent = won(dayBenefit * 30);
    $('#outUnempDaysLbl').textContent = '소정급여일수 ' + days + '일 기준';
    $('#outUnempTotal').textContent = shortWon(unempTotal) + ' (' + won(unempTotal) + ')';
  }

  render();
})();
