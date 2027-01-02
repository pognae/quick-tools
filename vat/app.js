/* 부가세·견적단가·할인율 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, fmtInt = QT.fmtInt, toNum = QT.toNum, pct = QT.pct, copy = QT.copy;

  var st = { tab: 'vat', mainPlain: '' };
  var ROUND_LABEL = { none: '그대로 (소수 유지)', floor: '원 단위 절사', round: '원 단위 반올림', ceil: '원 단위 올림' };

  function rounder(mode) {
    if (mode === 'floor') return Math.floor;
    if (mode === 'round') return Math.round;
    if (mode === 'ceil') return Math.ceil;
    return function (v) { return v; };
  }
  function fmt(v) {
    if (Math.abs(v - Math.round(v)) < 1e-9) return fmtInt(v) + '원';
    var s = (Math.round(v * 100) / 100).toLocaleString('ko-KR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    return s + '원';
  }
  function numComma(v) { return (Math.round(v * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 }); }

  function setRow(n, k, v) {
    var row = $('#row' + n);
    if (k == null) { row.hidden = true; return; }
    row.hidden = false;
    $('#r' + n + 'k').textContent = k;
    $('#r' + n + 'v').textContent = v;
  }

  function render() {
    var tab = st.tab;
    $('#panelVat').hidden = tab !== 'vat';
    $('#panelQuote').hidden = tab !== 'quote';
    $('#panelDiscount').hidden = tab !== 'discount';

    if (tab === 'vat') {
      var amt = Math.max(0, toNum($('#vAmount').value));
      var dir = QT.radioValue('vDir') || 'supply';
      var mode = QT.radioValue('vRound') || 'none';
      var R = rounder(mode);
      var supply, vat, total;
      if (dir === 'supply') {
        supply = amt; vat = R(amt * 0.10); total = supply + vat;
        $('#outLabel').textContent = '합계 금액 (부가세 포함)';
        $('#outMain').textContent = fmt(total);
        $('#outMainSub').textContent = '공급가액 ' + fmt(supply) + ' + 부가세 ' + fmt(vat);
      } else {
        total = amt; supply = R(amt / 1.1); vat = total - supply;
        $('#outLabel').textContent = '공급가액 (부가세 제외)';
        $('#outMain').textContent = fmt(supply);
        $('#outMainSub').textContent = '합계 ' + fmt(total) + ' − 부가세 ' + fmt(vat);
      }
      setRow(1, '공급가액', fmt(supply));
      setRow(2, '부가세 (10%)', fmt(vat));
      setRow(3, '원 단위 처리', ROUND_LABEL[mode]);
      setRow(4, null, null);
      setRow('T', '합계 금액', fmt(total));
      $('#outNote').textContent = dir === 'supply'
        ? '부가세 = 공급가액 × 10%, 합계 = 공급가액 + 부가세.'
        : '공급가액 = 합계 ÷ 1.1, 부가세 = 합계 − 공급가액.';
      st.mainPlain = String(Math.round((dir === 'supply' ? total : supply) * 100) / 100);
    } else if (tab === 'quote') {
      var qty = Math.max(0, toNum($('#qQty').value));
      var unit = Math.max(0, toNum($('#qUnit').value));
      var disc = Math.min(100, Math.max(0, toNum($('#qDisc').value)));
      var qvat = QT.radioValue('qVat') || 'excl';
      var qmode = QT.radioValue('qRound') || 'none';
      var QR = rounder(qmode);
      var gross = qty * unit;
      var discAmt = QR(gross * disc / 100);
      var afterDisc = gross - discAmt;
      var qSupply, qVat, qTotal;
      if (qvat === 'excl') {
        qSupply = afterDisc; qVat = QR(qSupply * 0.10); qTotal = qSupply + qVat;
      } else {
        qTotal = afterDisc; qSupply = QR(qTotal / 1.1); qVat = qTotal - qSupply;
      }
      $('#outLabel').textContent = '견적 합계 금액 (부가세 포함)';
      $('#outMain').textContent = fmt(qTotal);
      $('#outMainSub').textContent = '수량 ' + fmtInt(qty) + ' × 단가 ' + fmt(unit) + ' · 할인 ' + pct(disc, 1);
      setRow(1, '정가 합계 (수량 × 단가)', fmt(gross));
      setRow(2, '할인액 (' + pct(disc, 1) + ')', fmt(discAmt));
      setRow(3, '공급가액', fmt(qSupply));
      setRow(4, '부가세 (10%)', fmt(qVat));
      setRow('T', '합계 금액', fmt(qTotal));
      $('#outNote').textContent = (qvat === 'excl'
        ? '단가가 부가세 별도이므로 할인 후 금액에 부가세 10%를 더했습니다.'
        : '단가가 부가세 포함이므로 할인 후 금액을 합계로 보고 공급가액을 역산했습니다.') + ' 원 단위 처리: ' + ROUND_LABEL[qmode] + '.';
      st.mainPlain = String(Math.round(qTotal * 100) / 100);
    } else {
      var price = Math.max(0, toNum($('#dPrice').value));
      var dmode = QT.radioValue('dMode') || 'rate';
      var sale, rate;
      if (dmode === 'rate') {
        rate = Math.min(100, Math.max(0, toNum($('#dRate').value)));
        sale = price * (1 - rate / 100);
      } else {
        sale = Math.max(0, toNum($('#dSale').value));
        rate = price > 0 ? (price - sale) / price * 100 : 0;
      }
      var discount = price - sale;
      $('#outLabel').textContent = '판매가 (할인 적용)';
      $('#outMain').textContent = fmt(sale);
      $('#outMainSub').textContent = '정가 ' + fmt(price) + ' − 할인 ' + fmt(discount) + ' (' + pct(rate, 2) + ')';
      setRow(1, '정가', fmt(price));
      setRow(2, '할인액', fmt(discount));
      setRow(3, '할인율', pct(rate, 2));
      setRow(4, null, null);
      setRow('T', '판매가', fmt(sale));
      $('#outNote').textContent = '할인율 = (정가 − 판매가) ÷ 정가 × 100.';
      st.mainPlain = String(Math.round(sale * 100) / 100);
    }
  }

  function setTab(v) {
    st.tab = v;
    $('#fldDRate').hidden = false;
    if (v === 'discount') {
      var dm = QT.radioValue('dMode') || 'rate';
      $('#fldDRate').hidden = dm !== 'rate';
      $('#fldDSale').hidden = dm !== 'reverse';
    }
    var lbl = $('#vAmountLbl');
    if (v === 'vat') {
      var dir = QT.radioValue('vDir') || 'supply';
      lbl.firstChild.nodeValue = dir === 'supply' ? '공급가액 ' : '합계 금액 ';
    }
    render();
  }

  $$('input[name="vt"]').forEach(function (r) { r.addEventListener('change', function () { setTab(r.value); }); });
  $$('input[name="vDir"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('#vAmountLbl').firstChild.nodeValue = r.value === 'supply' ? '공급가액 ' : '합계 금액 ';
      render();
    });
  });
  $$('input[name="dMode"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('#fldDRate').hidden = r.value !== 'rate';
      $('#fldDSale').hidden = r.value !== 'reverse';
      render();
    });
  });
  ['vAmount', 'qQty', 'qUnit', 'qDisc', 'dPrice', 'dRate', 'dSale'].forEach(function (id) {
    $('#' + id).addEventListener('input', render);
  });
  ['vRound', 'qVat', 'qRound'].forEach(function (name) {
    $$('input[name="' + name + '"]').forEach(function (r) { r.addEventListener('change', render); });
  });

  $$('[data-copy-main]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-copy-main');
      var txt = mode === 'comma' ? numComma(Number(st.mainPlain)) : st.mainPlain;
      copy(txt, mode === 'comma' ? '복사됨: ' + txt + '원' : '복사됨: ' + txt);
    });
  });

  render();
})();
