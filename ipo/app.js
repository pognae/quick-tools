/* 2027 공모주 일정 · 균등배정 증거금 계산기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, pct = QT.pct, fmtInt = QT.fmtInt, toNum = QT.toNum;

  var BROKERS = ['미래에셋', '한국투자', '삼성', 'NH투자', 'KB', '신한투자', '대신', '유진', 'BNK투자', '유안타'];

  // 2027년 1월 청약 8종목 (DART 증권신고서·정정신고서, 38커뮤니케이션 2026-12-30 확인)
  var IPOS = [
    {
      name: 'BNK스팩4호', full: '비엔케이제4호기업인수목적', type: '스팩',
      start: '1/11(월)', end: '1/12(화)', low: 2000, high: 2000, fixed: true,
      minQty: 10, minByBroker: {}, rate: 100, brokers: ['BNK투자'],
      refund: '1/14(목)', listing: '미정'
    },
    {
      name: '제이앤티지', full: '제이앤티지', type: '코스닥',
      start: '1/13(수)', end: '1/14(목)', low: 21000, high: 26000, fixed: false,
      minQty: 10, minByBroker: {}, rate: 50, brokers: ['대신', 'NH투자'],
      refund: '1/18(월)', listing: '미정'
    },
    {
      name: '태석광학', full: '태석광학', type: '코스닥',
      start: '1/18(월)', end: '1/19(화)', low: 17500, high: 20200, fixed: false,
      minQty: 20, minByBroker: {}, rate: 50, brokers: ['신한투자', '대신'],
      refund: '1/21(목)', listing: '미정'
    },
    {
      name: '이나인페이', full: '이나인페이', type: '코스닥',
      start: '1/19(화)', end: '1/20(수)', low: 7500, high: 10500, fixed: false,
      minQty: 20, minByBroker: {}, rate: 50, brokers: ['한국투자'],
      refund: '1/22(금)', listing: '미정'
    },
    {
      name: '씨아이에스케미칼', full: '씨아이에스케미칼', type: '코스닥',
      start: '1/21(목)', end: '1/22(금)', low: 5000, high: 6000, fixed: false,
      minQty: 10, minByBroker: {}, rate: 50, brokers: ['KB'],
      refund: '1/26(화)', listing: '2027.2.3(예정)'
    },
    {
      name: '비앤비코리아', full: '비앤비코리아', type: '코스닥',
      start: '1/21(목)', end: '1/22(금)', low: 60000, high: 70000, fixed: false,
      minQty: 20, minByBroker: {}, rate: 50, brokers: ['미래에셋'],
      refund: '1/26(화)', listing: '미정'
    },
    {
      name: '범한메카텍', full: '범한메카텍', type: '코스닥',
      start: '1/25(월)', end: '1/26(화)', low: 22800, high: 28000, fixed: false,
      minQty: 10, minByBroker: { 'BNK투자': 50 }, rate: 50, brokers: ['NH투자', '유진', 'BNK투자'],
      refund: '1/28(목)', listing: '미정'
    },
    {
      name: '피지티', full: '피지티', type: '코스닥',
      start: '1/26(화)', end: '1/27(수)', low: 15000, high: 18000, fixed: false,
      minQty: 10, minByBroker: { '한국투자': 20 }, rate: 50, brokers: ['한국투자', '유안타'],
      refund: '1/29(금)', listing: '미정'
    }
  ];

  var selectedBrokers = {}; // 체크된 증권사

  /* ---------- 증권사 필터 ---------- */
  var filterEl = $('#brokerFilter');
  filterEl.innerHTML = BROKERS.map(function (b) {
    return '<label class="bf" style="display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-strong);border-radius:999px;padding:6px 12px;font-size:13.5px;font-weight:600;cursor:pointer;background:#fff">' +
      '<input type="checkbox" value="' + b + '" style="width:15px;height:15px;accent-color:var(--accent)">' + b + '</label>';
  }).join('');
  $$('#brokerFilter input').forEach(function (cb) {
    cb.addEventListener('change', function () {
      if (cb.checked) selectedBrokers[cb.value] = true; else delete selectedBrokers[cb.value];
      renderFilterAndTable();
    });
  });
  $('#brokerAll').addEventListener('click', function () {
    $$('#brokerFilter input').forEach(function (cb) { cb.checked = true; selectedBrokers[cb.value] = true; });
    renderFilterAndTable();
  });
  $('#brokerNone').addEventListener('click', function () {
    $$('#brokerFilter input').forEach(function (cb) { cb.checked = false; });
    selectedBrokers = {};
    renderFilterAndTable();
  });

  function matches(ipo) {
    var keys = Object.keys(selectedBrokers);
    if (!keys.length) return true;
    return keys.some(function (b) { return ipo.brokers.indexOf(b) >= 0; });
  }

  function priceText(ipo) {
    if (ipo.fixed) return fmtInt(ipo.high) + '원 (확정)';
    return fmtInt(ipo.low) + '~' + fmtInt(ipo.high) + '원';
  }

  function minDeposit(ipo) {
    return ipo.high * ipo.minQty * ipo.rate / 100;
  }

  /* ---------- 종목 표 ---------- */
  var tbody = $('#ipoTable tbody');
  function renderFilterAndTable() {
    var keys = Object.keys(selectedBrokers);
    var shown = 0;
    tbody.innerHTML = IPOS.map(function (ipo, i) {
      var ok = matches(ipo);
      if (ok) shown++;
      return '<tr data-idx="' + i + '" class="ipo-row' + (ok ? '' : ' dim') + '" style="cursor:pointer">' +
        '<td><strong>' + ipo.name + '</strong> <span class="badge">' + ipo.type + '</span></td>' +
        '<td>' + ipo.start.replace(/\(.\)/, '') + ' ~ ' + ipo.end.replace(/\(.\)/, '') + '</td>' +
        '<td class="r">' + priceText(ipo) + '</td>' +
        '<td class="r">' + ipo.minQty + '주</td>' +
        '<td class="r">' + ipo.rate + '%</td>' +
        '<td class="r">' + won(minDeposit(ipo)) + '</td>' +
        '<td>' + ipo.brokers.join(' · ') + '</td>' +
        '<td>' + ipo.refund + '</td>' +
        '<td>' + ipo.listing + '</td></tr>';
    }).join('');
    $('#ipoCount').textContent = keys.length ? shown + ' / ' + IPOS.length + '종목' : IPOS.length + '종목';
    $('#brokerStatus').textContent = keys.length
      ? keys.join(', ') + ' 청약 가능 종목 ' + shown + '건' + (shown === 0 ? ' — 선택한 증권사 주관 종목이 없습니다' : '')
      : '모든 종목을 표시합니다';

    $$('.ipo-row').forEach(function (tr) {
      tr.addEventListener('click', function () {
        var idx = Number(tr.getAttribute('data-idx'));
        $('#stock').value = String(idx);
        loadStock(idx);
      });
    });
  }

  /* ---------- 계산기 ---------- */
  var st = { idx: 2, price: 20200, minQty: 20, rate: 50, fee: 2000, qty: 20, budget: 100, gain: 50, alloc: 1 };

  var stockSel = $('#stock');
  stockSel.innerHTML = IPOS.map(function (ipo, i) {
    return '<option value="' + i + '">' + ipo.name + ' (' + priceText(ipo) + ', 최소 ' + ipo.minQty + '주)</option>';
  }).join('');

  var pPrice = QT.bindPair({ range: $('#priceR'), num: $('#price'), min: 0, max: 1000000, format: fmtInt, onChange: function (v) { st.price = v; render(); } });
  var pQty = QT.bindPair({ range: $('#qtyR'), num: $('#qty'), min: 0, max: 1000000, format: fmtInt, onChange: function (v) { st.qty = v; render(); } });
  var pBudget = QT.bindPair({ range: $('#budgetR'), num: $('#budget'), min: 0, max: 100000, format: fmtInt, onChange: function (v) { st.budget = v; render(); } });
  var pGain = QT.bindPair({ range: $('#gainR'), num: $('#gain'), min: -100, max: 1000, format: fmtInt, onChange: function (v) { st.gain = v; render(); } });
  var pAlloc = QT.bindPair({ range: $('#allocR'), num: $('#alloc'), min: 0, max: 100000, format: fmtInt, onChange: function (v) { st.alloc = v; render(); } });

  $('#minQty').addEventListener('input', function (e) { st.minQty = Math.max(1, toNum(e.target.value)); render(); });
  $('#fee').addEventListener('input', function (e) { st.fee = Math.max(0, toNum(e.target.value)); render(); });
  $$('input[name="rate"]').forEach(function (r) {
    r.addEventListener('change', function () { st.rate = Number(r.value); render(); });
  });

  $$('.qbtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mult = Number(btn.getAttribute('data-mult'));
      if (mult === 0) {
        var perShare = st.price * st.rate / 100;
        var maxQty = perShare > 0 ? Math.floor(st.budget * 10000 / perShare) : 0;
        maxQty = Math.floor(maxQty / st.minQty) * st.minQty;
        pQty.set(maxQty);
      } else {
        pQty.set(st.minQty * mult);
      }
    });
  });

  function loadStock(idx) {
    var ipo = IPOS[idx];
    st.idx = idx;
    st.price = ipo.high;
    st.minQty = ipo.minQty;
    st.rate = ipo.rate;
    st.qty = ipo.minQty;
    pPrice.set(st.price);
    pQty.set(st.qty);
    $('#minQty').value = st.minQty;
    document.querySelector('input[name="rate"][value="' + st.rate + '"]').checked = true;
    $('#priceHint').textContent = ipo.fixed ? '확정 공모가' : '희망 공모가 ' + fmtInt(ipo.low) + '~' + fmtInt(ipo.high) + '원 (' + ipo.name + ')';
    render();
  }

  stockSel.addEventListener('change', function () { loadStock(Number(stockSel.value)); });

  function render() {
    var ipo = IPOS[st.idx];
    var price = Math.max(0, st.price);
    var rateMul = st.rate / 100;
    var dep = price * st.qty * rateMul;             // 원
    var minDep = price * st.minQty * rateMul;
    var perShare = price * rateMul;
    var maxQtyRaw = perShare > 0 ? Math.floor(st.budget * 10000 / perShare) : 0;
    var maxQty = st.minQty > 0 ? Math.floor(maxQtyRaw / st.minQty) * st.minQty : 0;
    var maxDep = maxQty * perShare;
    var budgetLeft = st.budget * 10000 - maxDep;

    var sell = price * (1 + st.gain / 100);
    var allocValue = sell * st.alloc;
    var profit = (sell - price) * st.alloc - st.fee;
    var depTotal = dep + st.fee;
    var roi = depTotal > 0 ? profit / depTotal * 100 : 0;

    $('#outDeposit').textContent = won(dep + st.fee);
    $('#outDepositSub').textContent = '증거금 ' + won(dep) + ' + 수수료 ' + won(st.fee) + ' · ' + fmtInt(st.qty) + '주 × ' + won(price) + ' × ' + st.rate + '%';
    var v = $('#outDepositVerdict');
    if (st.qty < st.minQty) {
      v.textContent = '최소 청약 수량 ' + st.minQty + '주 미만 — 균등배정 대상 아님';
      v.className = 'verdict bad';
    } else if (st.qty % st.minQty !== 0 && st.minQty > 1 && false) {
      v.textContent = '–'; v.className = 'verdict';
    } else {
      v.textContent = '최소 청약 수량 충족 · 균등배정 청구 가능' + (ipo.type === '스팩' ? ' (스팩)' : '');
      v.className = 'verdict good';
    }

    $('#outMinLbl').textContent = '최소 ' + st.minQty + '주 기준' + (st.rate === 100 ? ' · 증거금률 100%' : ' · 증거금률 50%');
    $('#outMin').textContent = won(minDep);
    $('#outFee').textContent = won(st.fee);
    $('#outMaxQty').textContent = fmtInt(maxQty) + '주';
    $('#outMaxDeposit').textContent = won(maxDep);
    $('#outBudgetLeft').textContent = won(budgetLeft);

    $('#outSellLbl').textContent = '공모가 ' + (st.gain >= 0 ? '+' : '') + st.gain + '%';
    $('#outSellPrice').textContent = won(sell);
    $('#outAllocValue').textContent = won(allocValue) + ' (' + fmtInt(st.alloc) + '주)';
    $('#outProfit').textContent = (profit >= 0 ? '+' : '-') + won(Math.abs(profit));
    $('#outProfit').parentNode.className = 'kv ' + (profit >= 0 ? 'pos' : 'neg');
    $('#outRoi').textContent = (roi >= 0 ? '+' : '-') + pct(Math.abs(roi), 2);
    $('#outRoi').parentNode.className = 'kv total ' + (roi >= 0 ? 'pos' : 'neg');
  }

  // 최초 로드: 태석광학 (최소 증거금 202,000원 예시)
  renderFilterAndTable();
  stockSel.value = String(st.idx);
  loadStock(st.idx);
  pBudget.set(st.budget); pGain.set(st.gain); pAlloc.set(st.alloc);
  $('#fee').value = st.fee;
})();
