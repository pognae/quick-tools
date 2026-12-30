/* 전월세 전환 · 중개보수 · 취득세 */
(function () {
  'use strict';
  var $ = QT.$, won = QT.won, pct = QT.pct, fmtInt = QT.fmtInt, toNum = QT.toNum, clamp = QT.clamp, radioValue = QT.radioValue;

  // 금액 단위: 만원
  function manNum(n) {
    var r = Math.round(n * 10) / 10;
    if (Math.abs(r - Math.round(r)) < 1e-9) return fmtInt(r);
    return r.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function man(n) { return manNum(n) + '만원'; }
  function manWon(n) { return won(n * 10000); }
  function manShort(n) { return man(n) + ' (' + won(n * 10000) + ')'; }

  /* ---------- ① 전월세 전환 ---------- */
  var st1 = { baseRate: 3.25, rate: 5.25, deposit: 30000, keep: 20000, rent: 50, loanRate: 4.5, mode: 'toMonthly' };

  function capRate() { return Math.min(10, st1.baseRate + 2); }

  var p1 = {};
  p1.rate = QT.bindPair({ range: $('#rateR'), num: $('#rate'), min: 0, max: 20, format: function (v) { return String(Math.round(v * 100) / 100); }, onChange: function (v) { st1.rate = v; render1(); } });
  p1.deposit = QT.bindPair({ range: $('#depositR'), num: $('#deposit'), min: 0, max: 500000, onChange: function (v) { st1.deposit = v; render1(); } });
  p1.keep = QT.bindPair({ range: $('#keepR'), num: $('#keep'), min: 0, max: 500000, onChange: function (v) { st1.keep = v; render1(); } });
  p1.rent = QT.bindPair({ range: $('#rentR'), num: $('#rent'), min: 0, max: 2000, onChange: function (v) { st1.rent = v; render1(); } });
  p1.loanRate = QT.bindPair({ range: $('#loanRateR'), num: $('#loanRate'), min: 0, max: 20, format: function (v) { return String(Math.round(v * 100) / 100); }, onChange: function (v) { st1.loanRate = v; render1(); } });

  $('#baseRate').addEventListener('input', function (e) {
    st1.baseRate = clamp(toNum(e.target.value), 0, 10);
    $('#capHint').textContent = '법정 상한 ' + pct(capRate(), 2);
    render1();
  });
  $('#baseRate').addEventListener('blur', function (e) { e.target.value = String(Math.round(capRate() - 2) * 100 / 100); });

  document.querySelectorAll('input[name="mode"]').forEach(function (r) {
    r.addEventListener('change', function () {
      st1.mode = r.value;
      $('#keepRow').hidden = st1.mode === 'toDeposit';
      $('#rentRow').hidden = st1.mode !== 'toDeposit';
      render1();
    });
  });

  p1.rate.set(st1.rate); p1.deposit.set(st1.deposit); p1.keep.set(st1.keep); p1.rent.set(st1.rent); p1.loanRate.set(st1.loanRate);

  function render1() {
    var cap = capRate();
    $('#capHint').textContent = '법정 상한 ' + pct(cap, 2);
    if (st1.mode === 'toMonthly') {
      var conv = Math.max(0, st1.deposit - st1.keep); // 만원
      if (st1.keep > st1.deposit) conv = 0;
      var capRent = conv * cap / 100 / 12;
      var myRent = conv * st1.rate / 100 / 12;
      var loanMonthly = conv * st1.loanRate / 100 / 12;
      var diff = loanMonthly - myRent; // >0이면 대출이자更大 → 월세 유리
      $('#rent1Label').textContent = '법정 상한 기준 월세';
      $('#outRent').innerHTML = manNum(capRent) + '<small>만원</small>';
      $('#outRentSub').textContent = '연 ' + man(capRent * 12) + ' · 적용 전환율 ' + pct(st1.rate, 2) + ' 기준 월세 ' + man(myRent);
      var v = $('#outRentVerdict');
      if (diff > 0.0001) { v.textContent = '월세로 돌리는 쪽이 월 ' + man(Math.abs(diff)) + ' 저렴 (대출이자율 > 전환율)'; v.className = 'verdict good'; }
      else if (diff < -0.0001) { v.textContent = '보증금 유지·대출이 월 ' + man(Math.abs(diff)) + ' 저렴 (대출이자율 < 전환율)'; v.className = 'verdict good'; }
      else { v.textContent = '대출이자와 월세가 같음 (손익분기)'; v.className = 'verdict'; }
      $('#outConvert').textContent = man(conv);
      $('#outCap').textContent = pct(cap, 2);
      $('#outCapRent').textContent = man(capRent);
      $('#outRateMonthly').textContent = man(myRent);
      $('#outLoanMonthly').textContent = man(loanMonthly);
      $('#outDiff').textContent = (diff > 0 ? '+' : diff < 0 ? '-' : '') + man(Math.abs(diff));
    } else {
      // 월세 → 보증금: 환산 전세보증금 = 보증금 + 월세×12/전환율
      var addCap = st1.rent * 12 / (cap / 100);
      var addMy = st1.rate > 0 ? st1.rent * 12 / (st1.rate / 100) : Infinity;
      var loanOnAdd = addMy * st1.loanRate / 100 / 12;
      var save = st1.rent - loanOnAdd; // >0이면 대출로 전세 전환이 유리
      $('#rent1Label').textContent = '법정 상한 기준 환산 전세보증금';
      $('#outRent').innerHTML = manNum(st1.deposit + addCap) + '<small>만원</small>';
      $('#outRentSub').textContent = '환산보증금 ' + man(st1.deposit + addCap) + ' (' + manWon(st1.deposit + addCap) + ') · 추가 ' + man(addCap);
      var v2 = $('#outRentVerdict');
      if (save > 0.0001) { v2.textContent = '대출로 전세 전환 시 월 ' + man(save) + ' 절감'; v2.className = 'verdict good'; }
      else if (save < -0.0001) { v2.textContent = '월세 유지가 월 ' + man(Math.abs(save)) + ' 유리'; v2.className = 'verdict good'; }
      else { v2.textContent = '손익분기 (대출이자 = 월세)'; v2.className = 'verdict'; }
      $('#outConvert').textContent = man(addCap) + ' (추가 필요)';
      $('#outCap').textContent = pct(cap, 2);
      $('#outCapRent').textContent = '추가 ' + man(addCap);
      $('#outRateMonthly').textContent = '추가 ' + man(addMy);
      $('#outLoanMonthly').textContent = man(loanOnAdd);
      $('#outDiff').textContent = man(save);
    }
  }

  /* ---------- ② 중개보수 ---------- */
  var SALE_TABLE = [
    { min: 0, max: 5000, rate: 0.6, cap: 25, label: '5천만원 미만' },
    { min: 5000, max: 20000, rate: 0.5, cap: 80, label: '5천만원 이상 ~ 2억원 미만' },
    { min: 20000, max: 90000, rate: 0.4, cap: null, label: '2억원 이상 ~ 9억원 미만' },
    { min: 90000, max: 120000, rate: 0.5, cap: null, label: '9억원 이상 ~ 12억원 미만' },
    { min: 120000, max: 150000, rate: 0.6, cap: null, label: '12억원 이상 ~ 15억원 미만' },
    { min: 150000, max: Infinity, rate: 0.7, cap: null, label: '15억원 이상' }
  ];
  var RENT_TABLE = [
    { min: 0, max: 5000, rate: 0.5, cap: 20, label: '5천만원 미만' },
    { min: 5000, max: 10000, rate: 0.4, cap: 30, label: '5천만원 이상 ~ 1억원 미만' },
    { min: 10000, max: 60000, rate: 0.3, cap: null, label: '1억원 이상 ~ 6억원 미만' },
    { min: 60000, max: 120000, rate: 0.4, cap: null, label: '6억원 이상 ~ 12억원 미만' },
    { min: 120000, max: 150000, rate: 0.5, cap: null, label: '12억원 이상 ~ 15억원 미만' },
    { min: 150000, max: Infinity, rate: 0.6, cap: null, label: '15억원 이상' }
  ];

  var st2 = { deal: 'sale', amount: 60000, mDeposit: 10000, mRent: 50, vat: 0.1 };
  var p2 = {};
  p2.amount = QT.bindPair({ range: $('#dealAmountR'), num: $('#dealAmount'), min: 0, max: 1000000, onChange: function (v) { st2.amount = v; render2(); } });
  p2.mDeposit = QT.bindPair({ range: $('#mDepositR'), num: $('#mDeposit'), min: 0, max: 500000, onChange: function (v) { st2.mDeposit = v; render2(); } });
  p2.mRent = QT.bindPair({ range: $('#mRentR'), num: $('#mRent'), min: 0, max: 5000, onChange: function (v) { st2.mRent = v; render2(); } });

  document.querySelectorAll('input[name="deal"]').forEach(function (r) {
    r.addEventListener('change', function () {
      st2.deal = r.value;
      var monthly = r.value === 'monthly';
      $('#amountRow').hidden = monthly;
      $('#mDepositRow').hidden = !monthly;
      $('#mRentRow').hidden = !monthly;
      $('#dealAmountLbl').textContent = r.value === 'sale' ? '매매가' : '전세보증금';
      if (r.value === 'jeonse') p2.amount.set(30000);
      if (r.value === 'sale') p2.amount.set(60000);
      render2();
    });
  });
  $('#brokerVat').addEventListener('change', function (e) { st2.vat = toNum(e.target.value); render2(); });

  p2.amount.set(st2.amount); p2.mDeposit.set(st2.mDeposit); p2.mRent.set(st2.mRent);

  function pickRow(table, amount) {
    for (var i = 0; i < table.length; i++) {
      if (amount >= table[i].min && amount < table[i].max) return i;
    }
    return table.length - 1;
  }

  function render2() {
    var table, dealAmount, rowIdx;
    if (st2.deal === 'monthly') {
      var dep = st2.mDeposit;
      var sum = dep + st2.mRent * 100;
      dealAmount = sum < 5000 ? dep + st2.mRent * 70 : sum;
      var usedX70 = sum < 5000;
      table = RENT_TABLE;
      rowIdx = pickRow(table, dealAmount);
      $('#outDealAmount').textContent = man(dealAmount) + (usedX70 ? ' (×70 적용)' : ' (×100 환산)');
    } else {
      dealAmount = st2.amount;
      table = st2.deal === 'sale' ? SALE_TABLE : RENT_TABLE;
      rowIdx = pickRow(table, dealAmount);
      $('#outDealAmount').textContent = man(dealAmount);
    }
    var row = table[rowIdx];
    var fee = dealAmount * row.rate / 100; // 만원
    if (row.cap != null) fee = Math.min(fee, row.cap);
    var vat = fee * st2.vat;
    var total = fee + vat;

    $('#outBroker').innerHTML = manNum(total) + '<small>만원</small>';
    $('#outBrokerSub').textContent = won(total * 10000) + ' · 부가세 별도 기준 ' + man(fee);
    var v = $('#outBrokerVerdict');
    v.textContent = '상한요율 ' + pct(row.rate, 1) + (row.cap != null ? ' · 한도 ' + row.cap + '만원' : '') + ' · 협의로 낮출 수 있음';
    v.className = 'verdict';

    $('#outBrokerRate').textContent = pct(row.rate, 1) + ' (' + row.label + ')';
    $('#outBrokerNet').textContent = man(fee);
    $('#outBrokerVat').textContent = man(vat) + ' (' + pct(st2.vat * 100, 0) + ')';
    $('#outBrokerTotal').textContent = man(total);
    $('#outBrokerBoth').textContent = man(total * 2);

    // 요율표 하이라이트
    var tbody = $('#brokerTable tbody');
    tbody.innerHTML = table.map(function (r, i) {
      return '<tr' + (i === rowIdx ? ' class="hl"' : '') + '><td>' + r.label + '</td><td class="r">' + pct(r.rate, 1) + '</td><td class="r">' + (r.cap != null ? r.cap + '만원' : '—') + '</td></tr>';
    }).join('');
  }

  /* ---------- ③ 취득세 ---------- */
  var st3 = { price: 50000, homes: '1', adjust: false, over85: false, first: false };
  var p3 = QT.bindPair({ range: $('#acqPriceR'), num: $('#acqPrice'), min: 0, max: 500000, onChange: function (v) { st3.price = v; render3(); } });

  document.querySelectorAll('input[name="homes"]').forEach(function (r) {
    r.addEventListener('change', function () { st3.homes = r.value; render3(); });
  });
  $('#adjust').addEventListener('change', function (e) { st3.adjust = e.target.checked; render3(); });
  $('#over85').addEventListener('change', function (e) { st3.over85 = e.target.checked; render3(); });
  $('#first').addEventListener('change', function (e) { st3.first = e.target.checked; render3(); });
  p3.set(st3.price);

  function render3() {
    var price = st3.price;
    var eok = price / 10000; // 억
    var homes = Number(st3.homes);
    var rate, kind; // kind: 'std' | 'mid8' | 'mid12'
    if (homes === 1 || (homes === 2 && !st3.adjust)) {
      kind = 'std';
      if (price <= 60000) rate = 1;
      else if (price <= 90000) rate = Math.round((eok * 2 / 3 - 3) * 10000) / 10000;
      else rate = 3;
    } else if (homes === 2 && st3.adjust) { kind = 'mid8'; rate = 8; }
    else if (homes === 3 && st3.adjust) { kind = 'mid12'; rate = 12; }
    else if (homes === 3 && !st3.adjust) { kind = 'mid8'; rate = 8; }
    else { kind = 'mid12'; rate = 12; }

    var tax = price * rate / 100; // 만원
    var edu, rural;
    if (kind === 'std') {
      edu = tax * 0.10;
      rural = st3.over85 ? price * 0.002 : 0;
    } else if (kind === 'mid8') {
      edu = price * 0.004;
      rural = st3.over85 ? price * 0.006 : 0;
    } else {
      edu = price * 0.004;
      rural = st3.over85 ? price * 0.010 : 0;
    }

    var cut = 0, cutNote = '';
    if (st3.first) {
      if (price > 120000) cutNote = '12억원 초과로 감면 대상 아님';
      else if (homes !== 1) cutNote = '1주택 취득일 때만 감면 대상';
      else { cut = Math.min(200, tax); cutNote = ''; }
    }
    var taxFinal = tax - cut;
    var total = taxFinal + edu + rural;

    $('#outAcq').innerHTML = manNum(total) + '<small>만원</small>';
    $('#outAcqSub').textContent = won(total * 10000) + ' (취득세 ' + man(taxFinal) + ' + 지방교육세 ' + man(edu) + (rural ? ' + 농특세 ' + man(rural) : '') + ')';
    var v = $('#outAcqVerdict');
    v.textContent = (kind === 'std' ? '표준세율 ' + pct(rate, 4) : (kind === 'mid8' ? '8% 중과' : '12% 중과')) + (cutNote ? ' · ' + cutNote : '');
    v.className = 'verdict';

    $('#outAcqRate').textContent = pct(rate, 4) + (kind === 'std' ? ' (표준세율)' : kind === 'mid8' ? ' (중과 8%)' : ' (중과 12%)');
    $('#outAcqTax').textContent = man(tax);
    $('#outAcqCut').textContent = cut > 0 ? '-' + man(cut) : '해당 없음';
    $('#outEdu').textContent = man(edu);
    $('#outRural').textContent = rural > 0 ? man(rural) : '—';
    $('#outAcqFinal').textContent = man(total);
  }

  render1(); render2(); render3();
})();
