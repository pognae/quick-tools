/* 배달·마켓 수수료 역산 마진 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, pct = QT.pct, fmtInt = QT.fmtInt;

  // [label, mid(%), pay(%), delivery(원), feeVat(별도 가산 여부)]
  var PRESETS = [
    { group: '배달의민족', items: [
      ['배민배달 · 상위 35% 이내 / 신규 (7.8% + 배달비)', 7.8, 1.4, 2900, true],
      ['배민배달 · 35~50% 구간 (6.8% + 배달비)', 6.8, 1.4, 2600, true],
      ['배민배달 · 50~80% 구간 (6.8% + 배달비)', 6.8, 1.4, 2400, true],
      ['배민배달 · 80~100% 구간 (2.0% + 배달비)', 2.0, 1.4, 2400, true],
      ['배민 가게배달 (6.8%, 배달비 없음)', 6.8, 1.4, 0, true],
      ['배민 픽업(포장) (6.8%)', 6.8, 1.4, 0, true]
    ]},
    { group: '쿠팡이츠', items: [
      ['쿠팡이츠 배달 · 1구간 (7.8% + 배달비)', 7.8, 3.0, 2900, true],
      ['쿠팡이츠 배달 · 2구간 (6.8% + 배달비)', 6.8, 3.0, 2600, true],
      ['쿠팡이츠 배달 · 4구간 (2.0% + 배달비)', 2.0, 3.0, 2400, true],
      ['쿠팡이츠 포장 (6.8%)', 6.8, 3.0, 0, true]
    ]},
    { group: '네이버 스마트스토어 (VAT 포함)', items: [
      ['스마트스토어 · 일반 유입 · 영세 등급 (3% + 1.947%)', 4.947, 0, 0, false],
      ['스마트스토어 · 마케팅 링크 · 영세 등급 (1% + 1.947%)', 2.947, 0, 0, false],
      ['스마트스토어 · 일반 유입 · 일반 등급 (3% + 3.63%)', 6.63, 0, 0, false],
      ['스마트스토어 · 마케팅 링크 · 일반 등급 (1% + 3.63%)', 4.63, 0, 0, false],
      ['스마트스토어 · 일반 유입 · 중소1 등급 (3% + 2.563%)', 5.563, 0, 0, false]
    ]},
    { group: '쿠팡 마켓플레이스 (VAT 별도)', items: [
      ['쿠팡 마켓 · 생활용품 / 가전디지털 (7.8%)', 7.8, 0, 0, true],
      ['쿠팡 마켓 · 뷰티 (9.6%)', 9.6, 0, 0, true],
      ['쿠팡 마켓 · 패션 (10.5%)', 10.5, 0, 0, true],
      ['쿠팡 마켓 · 식품 (10.6%)', 10.6, 0, 0, true],
      ['쿠팡 마켓 · 주방·가구·도서·완구 (10.8%)', 10.8, 0, 0, true],
      ['쿠팡 마켓 · 컴퓨터·태블릿 (5.0%)', 5.0, 0, 0, true]
    ]},
    { group: '직접 입력', items: [
      ['직접 입력 (요율 직접 조정)', null, null, null, null]
    ]}
  ];

  var sel = $('#preset');
  PRESETS.forEach(function (g) {
    var og = document.createElement('optgroup');
    og.label = g.group;
    g.items.forEach(function (it, i) {
      var o = document.createElement('option');
      o.value = g.group + '|' + i;
      o.textContent = it[0];
      og.appendChild(o);
    });
    sel.appendChild(og);
  });

  var st = {
    mid: 7.8, pay: 1.4, deliv: 2900, ad: 0, feeVat: true,
    price: 25000, cost: 9000, target: 15, orders: 200, vatType: 'general', gav: 15
  };

  function fmtRate(v) { return String(Math.round(v * 100) / 100); }
  function fmtNum(v) { return fmtInt(v); }

  var pairs = {};
  function bind(rangeSel, numSel, key, min, max, format) {
    pairs[key] = QT.bindPair({
      range: $(rangeSel), num: $(numSel),
      min: min, max: max, format: format || fmtNum,
      onChange: function (v) { st[key] = v; render(); }
    });
  }
  bind('#midR', '#mid', 'mid', 0, 50, fmtRate);
  bind('#payR', '#pay', 'pay', 0, 20, fmtRate);
  bind('#delivR', '#deliv', 'deliv', 0, 50000);
  bind('#adR', '#ad', 'ad', 0, 50000);
  bind('#priceR', '#price', 'price', 0, 1000000);
  bind('#costR', '#cost', 'cost', 0, 1000000);
  bind('#targetR', '#target', 'target', 0, 90, fmtRate);
  bind('#ordersR', '#orders', 'orders', 0, 100000);

  // 초기값 반영
  ['mid', 'pay', 'deliv', 'ad', 'price', 'cost', 'target', 'orders'].forEach(function (k) {
    pairs[k].set(st[k]);
  });

  $('#feeVat').addEventListener('change', function (e) {
    st.feeVat = e.target.checked;
    render();
  });
  $$('input[name="vattype"]').forEach(function (r) {
    r.addEventListener('change', function (e) {
      st.vatType = e.target.value;
      $('#gavRow').hidden = st.vatType !== 'simple';
      render();
    });
  });
  $('#gav').addEventListener('input', function (e) {
    st.gav = QT.clamp(QT.toNum(e.target.value), 0, 100);
    render();
  });

  sel.addEventListener('change', function () {
    var parts = sel.value.split('|');
    var g = PRESETS.filter(function (x) { return x.group === parts[0]; })[0];
    var it = g.items[Number(parts[1])];
    if (it[1] === null) return; // 직접 입력
    st.mid = it[1]; st.pay = it[2]; st.deliv = it[3]; st.feeVat = it[4];
    pairs.mid.set(st.mid); pairs.pay.set(st.pay); pairs.deliv.set(st.deliv);
    $('#feeVat').checked = st.feeVat;
    render();
  });

  function calc() {
    var price = Math.max(0, st.price);
    var feeFactor = st.feeVat ? 1.1 : 1;
    var midFee = price * (st.mid / 100) * feeFactor;
    var payFee = price * (st.pay / 100) * feeFactor;
    var vatRate = 0;
    if (st.vatType === 'general') vatRate = 10 / 110;
    else if (st.vatType === 'simple') vatRate = (st.gav / 100) * 0.1;
    var vat = price * vatRate;
    var fixed = st.cost + st.deliv + st.ad;
    var varRate = ((st.mid + st.pay) / 100) * feeFactor + vatRate;
    var net = price - midFee - payFee - st.deliv - st.cost - st.ad - vat;
    var margin = price > 0 ? (net / price) * 100 : 0;
    var bep = (1 - varRate) > 0 ? fixed / (1 - varRate) : Infinity;
    var tRate = st.target / 100;
    var targetPrice = (1 - varRate - tRate) > 0 ? fixed / (1 - varRate - tRate) : Infinity;
    return { price: price, midFee: midFee, payFee: payFee, vat: vat, deliv: st.deliv, cost: st.cost, ad: st.ad,
      net: net, margin: margin, bep: bep, targetPrice: targetPrice, varRate: varRate, fixed: fixed };
  }

  function ceil10(n) { return isFinite(n) ? Math.ceil(n / 10) * 10 : Infinity; }

  function render() {
    var r = calc();
    $('#outNet').textContent = won(r.net);
    $('#outMarginSub').textContent = '마진율 ' + pct(r.margin, 1) + ' · 수수료 등 변동비 ' + pct(r.varRate * 100, 1);
    var v = $('#outVerdict');
    if (r.net > 0) { v.textContent = '흑자 · 건당 ' + won(r.net) + ' 남음'; v.className = 'verdict good'; }
    else if (r.net === 0) { v.textContent = '손익분기'; v.className = 'verdict'; }
    else { v.textContent = '적자 · 건당 ' + won(-r.net) + ' 손실'; v.className = 'verdict bad'; }

    var bep = ceil10(r.bep), tp = ceil10(r.targetPrice);
    $('#outBep').textContent = isFinite(bep) ? won(bep) : '불가';
    $('#outTargetPrice').textContent = isFinite(tp) ? won(tp) : '불가';
    $('#outTargetLbl').textContent = '마진율 ' + pct(st.target, 1) + ' 기준';
    var gap = taiSafe(tp) - r.price;
    $('#outGap').textContent = isFinite(tp) ? (gap > 0 ? '+' : '') + won(gap) : '–';
    $('#outOrdersLbl').textContent = fmtInt(st.orders) + '건 기준';
    $('#outMonth').textContent = won(r.net * st.orders);

    var rows = [
      ['판매가', r.price, 100, false],
      ['중개·판매 수수료 (' + pct(st.mid, 2) + (st.feeVat ? ' × 1.1' : '') + ')', -r.midFee, r.price ? -r.midFee / r.price * 100 : 0, false],
      ['결제·기타 수수료 (' + pct(st.pay, 2) + (st.feeVat ? ' × 1.1' : '') + ')', -r.payFee, r.price ? -r.payFee / r.price * 100 : 0, false],
      ['배달비·배송비', -r.deliv, r.price ? -r.deliv / r.price * 100 : 0, false],
      ['원가', -r.cost, r.price ? -r.cost / r.price * 100 : 0, false],
      ['광고비', -r.ad, r.price ? -r.ad / r.price * 100 : 0, false],
      ['부가세 추정' + (st.vatType === 'general' ? ' (일반 10/110)' : st.vatType === 'simple' ? ' (간이 ' + pct(st.gav * 0.1, 2) + ')' : ' (면세)'), -r.vat, r.price ? -r.vat / r.price * 100 : 0, false],
      ['순이익', r.net, r.price ? r.net / r.price * 100 : 0, true]
    ];
    var tbody = $('#breakdown tbody');
    tbody.innerHTML = rows.map(function (row) {
      var cls = row[3] ? ' class="hl"' : '';
      var val = row[3] ? won(row[1]) : (row[1] < 0 ? '-' + won(-row[1]) : won(row[1]));
      var share = row[2];
      return '<tr' + cls + '><td>' + row[0] + '</td><td class="r">' + val + '</td><td class="r">' + (row[1] < 0 ? '−' : '') + pct(Math.abs(share), 1) + '</td></tr>';
    }).join('');
  }

  function taiSafe(n) { return isFinite(n) ? n : 0; }

  render();
})();
