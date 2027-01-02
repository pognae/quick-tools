/* 2027 연봉 실수령액표 — /salary/와 같은 QTSalary.calc() 사용 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, won = QT.won, fmtInt = QT.fmtInt, toNum = QT.toNum, shortWon = QT.shortWon;
  var S = window.QTSalary;

  var MIN = 2400, MAX = 15000;
  var st = { family: 1, meal: 200000, step: 200, q: 0, range: 'all' };
  var rows = [];

  function inRange(a, r) {
    if (r === 'all') return true;
    if (r === '~3000') return a <= 3000;
    if (r === '10000~') return a >= 10000;
    var p = r.split('-');
    return a >= Number(p[0]) && a <= Number(p[1]);
  }

  function buildRows() {
    rows = [];
    for (var a = MIN; a <= MAX; a += st.step) {
      var r = S.calc({ annual: a * 10000, meal: st.meal, family: st.family, empRate: 2.0 });
      rows.push({ annual: a, r: r });
    }
  }

  function renderTable() {
    var list = rows.filter(function (row) { return inRange(row.annual, st.range); });
    var target = null;
    if (st.q > 0) {
      var best = null, bestDiff = Infinity;
      list.forEach(function (row) {
        var d = Math.abs(row.annual - st.q);
        if (d < bestDiff) { bestDiff = d; best = row; }
      });
      target = best;
    }
    $('#salaryTable tbody').innerHTML = list.map(function (row) {
      var r = row.r;
      var hl = target === row ? ' class="highlight-row"' : '';
      return '<tr data-annual="' + row.annual + '"' + hl + '>' +
        '<td><strong>' + fmtInt(row.annual) + '만원</strong></td>' +
        '<td class="r">' + won(r.monthlyGross) + '</td>' +
        '<td class="r">' + won(r.insMonth) + '</td>' +
        '<td class="r">' + won(r.taxMonth) + '</td>' +
        '<td class="r">' + won(r.netMonth) + '</td>' +
        '<td class="r">' + won(r.netAnnual) + '</td>' +
        '</tr>';
    }).join('');
    $('#tCount').textContent = '연봉 ' + fmtInt(MIN) + '만~' + fmtInt(MAX) + '만원 · ' + list.length + '개 행 · 부양가족 ' + st.family + '명 · 비과세 월 ' + fmtInt(st.meal) + '원';

    // search message
    var msg = '';
    if (st.q > 0) {
      if (target && target.annual === st.q) msg = fmtInt(st.q) + '만원 행을 표시합니다.';
      else if (target) msg = '입력한 ' + fmtInt(st.q) + '만원과 정확히 일치하는 행이 없어 가장 가까운 ' + fmtInt(target.annual) + '만원 행을 표시합니다. (' + st.step + '만원 간격)';
      else msg = '선택한 구간에 해당하는 연봉이 없습니다.';
    }
    $('#tSearchMsg').textContent = msg;

    // sample card
    var q = st.q > 0 ? st.q : 5000;
    var sr = S.calc({ annual: q * 10000, meal: st.meal, family: st.family, empRate: 2.0 });
    $('#outSample').textContent = '연봉 ' + fmtInt(q) + '만원';
    $('#outSampleSub').textContent = '부양가족 ' + st.family + '명 · 비과세 식대 월 ' + fmtInt(st.meal) + '원 · 고용보험 2.0%';
    $('#outExTitle').textContent = '예시 — 연봉 ' + fmtInt(q) + '만원';
    $('#outExGross').textContent = won(sr.monthlyGross);
    $('#outExIns').textContent = won(sr.insMonth);
    $('#outExTax').textContent = won(sr.taxMonth);
    $('#outExNet').textContent = won(sr.netMonth);

    if (target) {
      var tr = $('#salaryTable tbody tr[data-annual="' + target.annual + '"]');
      var box = $('.table-scroll');
      if (tr && box) {
        box.scrollTop = Math.max(0, tr.offsetTop - box.offsetTop - 34);
      }
    }
  }

  function render() {
    buildRows();
    renderTable();
  }

  $('#tFamily').addEventListener('change', function (e) { st.family = Number(e.target.value); render(); });
  $('#tMeal').addEventListener('input', function (e) { st.meal = Math.min(200000, Math.max(0, toNum(e.target.value))); render(); });
  $$('input[name="tstep"]').forEach(function (r) {
    r.addEventListener('change', function () { st.step = Number(r.value); render(); });
  });
  $('#tSearch').addEventListener('input', function (e) {
    var v = toNum(e.target.value);
    st.q = v > 0 ? v : 0;
    renderTable();
  });
  $('#tSearchClear').addEventListener('click', function () {
    $('#tSearch').value = ''; st.q = 0; renderTable();
  });
  $$('#tRanges [data-range]').forEach(function (b) {
    b.addEventListener('click', function () {
      st.range = b.getAttribute('data-range');
      $$('#tRanges [data-range]').forEach(function (o) { o.classList.toggle('is-active', o === b); });
      renderTable();
    });
  });

  render();
})();
