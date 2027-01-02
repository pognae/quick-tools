/* 2027 연봉 실수령 — constants & calculation shared by /salary/ and /salary-table/.
   Both pages call QTSalary.calc() so the two tools always show identical numbers. */
(function (global) {
  'use strict';

  var RATES = {
    pension: 0.05,      // 국민연금 근로자 5.0% (총 10%)
    health: 0.03595,    // 건강보험 근로자 3.595% (총 7.19%)
    ltcRatio: 0.1390,   // 장기요양 = 건강보험료 × 13.90% (소득 대비 0.9994%)
    pensionCap: 6590000 // 기준소득월액 상한 (2026.7~2027.6)
  };
  var MIN_WAGE_2027 = 10700;
  var UNEMP_CAP = 68100;   // 2026 기준 1일 상한액 (2027 확정 전)
  var UNEMP_FLOOR = Math.floor(MIN_WAGE_2027 * 8 * 0.8); // 68,480
  var MEAL_LIMIT = 200000; // 비과세 식대 월 한도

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

  /**
   * p: { annual (세전 연봉, 원), meal (월 비과세 식대, 원), family (부양가족 수, 본인 포함),
   *      empRate (고용보험 총요율 %, 2.0 또는 1.8), tenure (근속연수), insured (0~4), age ('u50'|'o50') }
   */
  function calc(p) {
    var annual = p.annual;
    var meal = p.meal == null ? MEAL_LIMIT : p.meal;
    var family = p.family || 1;
    var empRate = p.empRate == null ? 2.0 : p.empRate;
    var tenure = p.tenure == null ? 5 : p.tenure;
    var insured = p.insured == null ? 3 : p.insured;
    var age = p.age || 'u50';

    var monthlyGross = annual / 12;
    var mealAnnual = Math.min(meal, MEAL_LIMIT) * 12;
    var taxable = Math.max(0, annual - mealAnnual);
    var taxableMonthly = taxable / 12;

    // 소득세 (연간)
    var eDed = earnDeduction(taxable);
    var income = taxable - eDed;
    var basic = 1500000 * family;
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
    var empTotal = empRate / 100;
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
    var days = severanceDays(insured, age);
    var unempTotal = dayBenefit * days;

    // 퇴직금 (1일 평균임금 = 월 총급여 × 12 / 365)
    var severance = baseDaily * 30 * tenure;

    return {
      annual: annual, monthlyGross: monthlyGross, meal: Math.min(meal, MEAL_LIMIT), mealAnnual: mealAnnual,
      taxable: taxable, taxableMonthly: taxableMonthly, eDed: eDed, income: income, basic: basic,
      taxBase: taxBase, calcTax: calcTax, earnCredit: earnCredit, stdCredit: stdCredit, decided: decided,
      localTax: localTax, incomeTaxAnnual: incomeTaxAnnual, taxMonth: taxMonth,
      pension: pension, health: health, ltc: ltc, emp: emp, empTotal: empTotal, insMonth: insMonth,
      insAnnual: insAnnual, netMonth: netMonth, netAnnual: netAnnual, employer: employer,
      baseDaily: baseDaily, rawDay: rawDay, dayBenefit: dayBenefit, days: days, unempTotal: unempTotal,
      severance: severance, family: family, empRate: empRate, tenure: tenure, insured: insured, age: age
    };
  }

  global.QTSalary = {
    RATES: RATES, MIN_WAGE_2027: MIN_WAGE_2027, UNEMP_CAP: UNEMP_CAP, UNEMP_FLOOR: UNEMP_FLOOR,
    MEAL_LIMIT: MEAL_LIMIT,
    earnDeduction: earnDeduction, progressiveTax: progressiveTax, severanceDays: severanceDays, calc: calc
  };
})(window);
