/* 2027 연봉 실수령·건보료·실업급여·퇴직금 */
(function () {
  'use strict';
  var $ = QT.$, won = QT.won, pct = QT.pct, fmtInt = QT.fmtInt, toNum = QT.toNum, clamp = QT.clamp;

  var RATES = {
    pension: 0.05,      // 국민연금 근로자 5.0% (총 10%)
    health: 0.03595,    // 건강보험 근로자 3.595% (총 7.19%)
    ltcRatio: 0.1390,   // 장기요양 = 건강보험료 × 13.90% (소득 대비 0.9994%)
    pensionCap: 6590000 // 기준소득월액 상한 (2026.7~2027.6)
  };
  var MIN_WAGE_2027 = 10700;
  var UNEMP_CAP = 68100;   // 2026 기준 1일 상한액 (2027 확정 전)
  var UNEMP_FLOOR = Math.floor(MIN_WAGE_2027 * 8 * 0.8); // 68,480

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

  function earnDeduction(t) {
    var d;
    if (t <= 5000000) d = t * 0.7;
    else if (t <= 15000000) d = 3500000 + (t - 5000000) * 0.4;
    else if (t <= 45000000) d = 7500000 + (t - 15000000) * 0.15;
    else if (t <= 100000000) d = 12000000 + (t - 45000000) * 0.05;
    else d = 14750000 + (t - 100000000) * 0.02;
    return Math.min(d, 20000000);
  }

  function progressiveTax(base) {
    var b = [
      [14000000, 0.06, 0],
      [50000000, 0.15, 840000],
      [88000000, 0.19, 6240000],
      [150000000, 0.24, 13460000],
      [300000000, 0.35, 28340000],
      [500000000, 0.38, 80840000],
      [1000000000, 0.40, 156840000]
    ];
    for (var i = 0; i < b.length; i++) {
      if (base <= b[i][0]) return Math.floor(base * b[i][1] - b[i][2] > 0 ? base * b[i][1] - b[i][2] : 0);
    }
    return Math.floor(base * 0.45 - 356840000);
  }

  function severanceDays(insuredIdx, age) {
    // 고용보험법 별표 1 (1년 미만 120일)
    var table = {
      0: [120, 120],
      1: [150, 180],
      2: [180, 210],
      3: [210, 240],
      4: [240, 270]
    };
    return table[insuredIdx][age === 'o50' ? 1 : 0];
  }

  function render() {
    var annual = st.basis === 'annual' ? st.amount * 10000 : st.amount * 10000 * 12;
    var monthlyGross = annual / 12;
    var mealAnnual = Math.min(st.meal, 200000) * 12;
    var taxable = Math.max(0, annual - mealAnnual);
    var taxableMonthly = taxable / 12;

    // 소득세 (연간)
    var eDed = earnDeduction(taxable);
    var income = taxable - eDed;
    var basic = 1500000 * st.family;
    var taxBase = Math.max(0, income - basic);
    var calcTax = progressiveTax(taxBase);
    var earnCredit;
    if (calcTax <= 1300000) earnCredit = calcTax * 0.55;
    else earnCredit = 715000 + (calcTax - 1300000) * 0.30;
    var creditCap = taxable <= 33000000 ? 740000 : (taxable <= 70000000 ? 660000 : 500000);
    earnCredit = Math.min(earnCredit, creditCap);
    var stdCredit = Math.min(130000, Math.max(0, calcTax - earnCredit));
    var decided = Math.max(0, calcTax - earnCredit - stdCredit);
    var localTax = decided * 0.10;
    var incomeTaxAnnual = decided + localTax;

    // 4대보험 (월)
    var pension = Math.min(taxableMonthly, RATES.pensionCap) * RATES.pension;
    var health = taxableMonthly * RATES.health;
    var ltc = health * RATES.ltcRatio;
    var empTotal = st.empRate / 100;
    var emp = taxableMonthly * (empTotal / 2);
    var insMonth = pension + health + ltc + emp;
    var insAnnual = insMonth * 12;

    var taxMonth = incomeTaxAnnual / 12;
    var netMonth = monthlyGross - insMonth - taxMonth;
    var netAnnual = annual - insAnnual - incomeTaxAnnual;

    // 고용주 부담 (월)
    var employer = Math.min(taxableMonthly, RATES.pensionCap) * 0.05 + taxableMonthly * 0.03595 +
      taxableMonthly * 0.03595 * RATES.ltcRatio + taxableMonthly * (empTotal / 2);

    // 실업급여
    var baseDaily = annual / 365;
    var rawDay = baseDaily * 0.6;
    var dayBenefit = Math.max(UNEMP_FLOOR, Math.min(rawDay, UNEMP_CAP));
    var days = severanceDays(st.insured, st.age);
    var unempTotal = dayBenefit * days;

    // 퇴직금 (1일 평균임금 = 월 총급여 × 12 / 365)
    var severance = baseDaily * 30 * st.tenure;

    // ---- render ----
    $('#outNetMonth').textContent = won(netMonth);
    $('#outNetSub').textContent = '월 세전 ' + won(monthlyGross) + ' · 공제 ' + won(monthlyGross - netMonth) + ' (' + pct((monthlyGross - netMonth) / monthlyGross * 100, 1) + ')';
    var v = $('#outNetVerdict');
    v.textContent = '연 실수령 ' + QT.shortWon(netAnnual) + ' · 연 세금 ' + QT.shortWon(incomeTaxAnnual);
    v.className = 'verdict good';

    $('#outGross').textContent = QT.shortWon(annual) + ' (' + won(annual) + ')';
    $('#outTaxable').textContent = QT.shortWon(taxable);
    $('#outEarnDed').textContent = QT.shortWon(eDed);
    $('#outFamilyLbl').textContent = st.family + '명 × 150만원';
    $('#outBasicDed').textContent = QT.shortWon(basic);
    $('#outTaxBase').textContent = QT.shortWon(taxBase);
    $('#outCalcTax').textContent = QT.shortWon(calcTax);
    $('#outCredit').textContent = '-' + QT.shortWon(earnCredit + stdCredit);
    $('#outIncomeTax').textContent = QT.shortWon(incomeTaxAnnual);
    $('#outInsYear').textContent = QT.shortWon(insAnnual);
    $('#outNetYear').textContent = QT.shortWon(netAnnual) + ' (' + won(netAnnual) + ')';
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
    tbody.innerHTML = rows.map(function (r) {
      var hl = r[3] ? '' : ' class="hl"';
      var annualVal = r[2] * 12;
      return '<tr' + hl + '><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + won(r[2]) + '</td><td class="r">' + won(annualVal) + '</td></tr>';
    }).join('');

    $('#outSeverance').textContent = QT.shortWon(severance) + ' (' + won(severance) + ')';
    $('#outUnempDay').textContent = won(dayBenefit) + (dayBenefit === UNEMP_FLOOR ? ' (하한 적용)' : (rawDay >= UNEMP_CAP ? ' (상한 적용)' : ''));
    $('#outUnempMonth').textContent = won(dayBenefit * 30);
    $('#outUnempDaysLbl').textContent = '소정급여일수 ' + days + '일 기준';
    $('#outUnempTotal').textContent = QT.shortWon(unempTotal) + ' (' + won(unempTotal) + ')';
  }

  render();
})();
