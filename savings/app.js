/* 예적금·복리·이자 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, fmtInt = QT.fmtInt, toNum = QT.toNum, pct = QT.pct, shortWon = QT.shortWon;

  var st = { type: 'deposit', unit: 'year' };
  var TAX_LABEL = { '15.4': '일반과세 15.4%', '9.5': '세금우대 9.5%', '0': '비과세 0%' };

  function pow(base, exp) { return Math.pow(base, exp); }

  function depositInterest(P, rate, comp, m) {
    var r = rate / 100;
    if (comp === 'monthly') return P * (pow(1 + r / 12, m) - 1);
    return P * r * m / 12;
  }
  function installInterest(A, rate, comp, m) {
    var r = rate / 100;
    if (comp === 'monthly') {
      var rm = r / 12;
      if (rm === 0) return 0;
      return A * ((1 + rm) * (pow(1 + rm, m) - 1) / rm - m);
    }
    return A * r / 12 * m * (m + 1) / 2;
  }
  function compoundValue(P, rate, comp, m) {
    var r = rate / 100;
    if (comp === 'monthly') return P * pow(1 + r / 12, m);
    return P * pow(1 + r, Math.floor(m / 12));
  }

  function render() {
    var type = st.type;
    var taxRate, principal, interest, totalMonths, labelPrincipal, rows = [];

    if (type === 'deposit') {
      var P = Math.max(0, toNum($('#dAmt').value));
      var rate = Math.max(0, toNum($('#dRate').value));
      totalMonths = Math.max(1, Math.round(toNum($('#dMonths').value)));
      var comp = QT.radioValue('dComp') || 'simple';
      taxRate = Number(QT.radioValue('dTax') || 15.4);
      principal = P;
      interest = depositInterest(P, rate, comp, totalMonths);
      labelPrincipal = '원금';
      for (var m = 1; m <= totalMonths; m++) rows.push({ m: m, principal: P, interest: depositInterest(P, rate, comp, m) });
    } else if (type === 'install') {
      var A = Math.max(0, toNum($('#iAmt').value));
      var iRate = Math.max(0, toNum($('#iRate').value));
      totalMonths = Math.max(1, Math.round(toNum($('#iMonths').value)));
      var iComp = QT.radioValue('iComp') || 'simple';
      taxRate = Number(QT.radioValue('iTax') || 15.4);
      principal = A * totalMonths;
      interest = installInterest(A, iRate, iComp, totalMonths);
      labelPrincipal = '납입 원금 (' + fmtInt(A) + '원 × ' + totalMonths + '개월)';
      for (var k = 1; k <= totalMonths; k++) rows.push({ m: k, principal: A * k, interest: installInterest(A, iRate, iComp, k) });
    } else {
      var C = Math.max(0, toNum($('#cAmt').value));
      var cRate = Math.max(0, toNum($('#cRate').value));
      var years = Math.max(1, Math.round(toNum($('#cYears').value)));
      totalMonths = years * 12;
      var cComp = QT.radioValue('cComp') || 'monthly';
      taxRate = Number(QT.radioValue('cTax') || 15.4);
      principal = C;
      interest = compoundValue(C, cRate, cComp, totalMonths) - C;
      labelPrincipal = '초기 투자금';
      for (var mm = 1; mm <= totalMonths; mm++) rows.push({ m: mm, principal: C, interest: compoundValue(C, cRate, cComp, mm) - C });
    }

    var tax = Math.max(0, interest) * taxRate / 100;
    var afterTax = Math.max(0, interest) - tax;
    var finalAmt = principal + afterTax;
    var yieldPct = principal > 0 ? afterTax / principal * 100 : 0;

    // ---- result ----
    $('#outFinal').textContent = won(finalAmt);
    $('#outFinalSub').textContent = '원금 ' + shortWon(principal) + ' + 세전이자 ' + shortWon(interest) + ' − 세금 ' + shortWon(tax);
    $('#outPrincipal').textContent = won(principal);
    $('#outInterest').textContent = won(interest);
    $('#outTax').textContent = won(tax);
    $('#outAfterTax').textContent = won(afterTax);
    $('#outYield').textContent = pct(yieldPct, 2);
    $('#outFinal2').textContent = won(finalAmt);
    $('#lblTaxRate').textContent = TAX_LABEL[String(taxRate)];
    $('#lblPrincipal').textContent = labelPrincipal;

    // ---- schedule ----
    var shown;
    if (st.unit === 'year') {
      if (totalMonths <= 12) shown = [rows[totalMonths - 1]];
      else {
        shown = [];
        for (var i = 12; i < totalMonths; i += 12) shown.push(rows[i - 1]);
        shown.push(rows[totalMonths - 1]);
      }
    } else {
      shown = rows.length > 240 ? rows.slice(rows.length - 240) : rows;
    }
    $('#schedTable tbody').innerHTML = shown.map(function (r) {
      var t = Math.max(0, r.interest) * taxRate / 100;
      var after = r.principal + Math.max(0, r.interest) - t;
      var lab = (st.unit === 'year' && r.m % 12 === 0) ? (r.m / 12) + '년' : r.m + '개월';
      return '<tr><td>' + lab + '</td><td class="r">' + won(r.principal) + '</td><td class="r">' + won(r.interest) + '</td><td class="r">' + won(t) + '</td><td class="r">' + won(after) + '</td></tr>';
    }).join('');
    $('#thPrincipal').textContent = type === 'install' ? '납입 누계' : (type === 'compound' ? '투자 원금' : '원금');
  }

  function setType(v) {
    st.type = v;
    $('#panelDeposit').hidden = v !== 'deposit';
    $('#panelInstall').hidden = v !== 'install';
    $('#panelCompound').hidden = v !== 'compound';
    render();
  }

  $$('input[name="stype"]').forEach(function (r) { r.addEventListener('change', function () { setType(r.value); }); });
  $$('input[name="sunit"]').forEach(function (r) {
    r.addEventListener('change', function () { st.unit = r.value; render(); });
  });
  ['dAmt', 'dRate', 'dMonths', 'iAmt', 'iRate', 'iMonths', 'cAmt', 'cRate', 'cYears'].forEach(function (id) {
    $('#' + id).addEventListener('input', render);
  });
  ['dComp', 'dTax', 'iComp', 'iTax', 'cComp', 'cTax'].forEach(function (name) {
    $$('input[name="' + name + '"]').forEach(function (r) { r.addEventListener('change', render); });
  });

  render();
})();
