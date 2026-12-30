/* 2027 황금연휴 · 연차 최적 배치 달력 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, fmtInt = QT.fmtInt;

  // 2027 관공서 공휴일 (우주항공청 2027년 월력요항 + 관공서의 공휴일에 관한 규정)
  var HOLIDAYS = {
    '2027-01-01': '신정',
    '2027-02-06': '설날 전날',
    '2027-02-07': '설날',
    '2027-02-08': '설 연휴',
    '2027-02-09': '설 대체',
    '2027-03-01': '삼일절',
    '2027-05-01': '노동절',
    '2027-05-03': '노동절 대체',
    '2027-05-05': '어린이날',
    '2027-05-13': '부처님오신날',
    '2027-06-06': '현충일',
    '2027-07-17': '제헌절',
    '2027-07-19': '제헌절 대체',
    '2027-08-15': '광복절',
    '2027-08-16': '광복절 대체',
    '2027-09-14': '추석 전날',
    '2027-09-15': '추석',
    '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절',
    '2027-10-04': '개천절 대체',
    '2027-10-09': '한글날',
    '2027-10-11': '한글날 대체',
    '2027-12-25': '성탄절',
    '2027-12-27': '성탄절 대체'
  };

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }
  function mdDow(d, withYear) { return (withYear ? d.getFullYear() + '.' : '') + md(d) + '(' + DOW[d.getDay()] + ')'; }

  // 2027-01-01 ~ 2028-01-02 (연말 연휴가 2028년 주말과 이어지는 경우 포함)
  var START = new Date(2027, 0, 1);
  var END = new Date(2028, 0, 2);
  var DATES = [];
  for (var d = new Date(START); d <= END; d.setDate(d.getDate() + 1)) {
    var k = keyOf(d);
    var wd = d.getDay();
    var hol = HOLIDAYS[k] || null;
    DATES.push({ d: new Date(d), key: k, wd: wd, hol: hol, off: wd === 0 || wd === 6 || !!hol, weekday: wd !== 0 && wd !== 6 && !hol });
  }
  var N = DATES.length;

  // 휴일 블록(연속된 off 구간)
  var offBlocks = [];
  (function () {
    var s = -1;
    for (var i = 0; i <= N; i++) {
      var isOff = i < N && DATES[i].off;
      if (isOff && s === -1) s = i;
      if (!isOff && s !== -1) { offBlocks.push({ s: s, e: i - 1 }); s = -1; }
    }
  })();

  function workingIn(s, e) {
    var c = 0;
    for (var i = s; i <= e; i++) if (DATES[i].weekday) c++;
    return c;
  }
  function leavesIn(s, e) {
    var arr = [];
    for (var i = s; i <= e; i++) if (DATES[i].weekday) arr.push(i);
    return arr;
  }

  // 모든 후보: 휴일 블록 a~b 구간에 연차를 앞뒤로 덧붙인 창 (연차 예산 MAX_LEAVE 이내)
  var MAX_LEAVE = 15;
  var CANDIDATES = [];
  var seen = {};
  (function () {
    for (var a = 0; a < offBlocks.length; a++) {
      for (var b = a; b < offBlocks.length; b++) {
        var baseS = offBlocks[a].s, baseE = offBlocks[b].e;
        var baseLeaves = workingIn(baseS, baseE);
        if (baseLeaves > MAX_LEAVE) break; // b가 커지면 근무일만 늘어남
        // 왼쪽 확장: 블록 시작일 포함, 바로 앞 근무일들을 연차로 붙임
        var lefts = [baseS];
        var s = baseS;
        while (s > 0 && DATES[s - 1].weekday && workingIn(s - 1, baseE) <= MAX_LEAVE) { s--; lefts.push(s); }
        // 오른쪽 확장
        var rights = [baseE];
        var e = baseE;
        while (e < N - 1 && DATES[e + 1].weekday && workingIn(baseS, e + 1) <= MAX_LEAVE) { e++; rights.push(e); }
        for (var li = 0; li < lefts.length; li++) {
          for (var ri = 0; ri < rights.length; ri++) {
            var cs = lefts[li], ce = rights[ri];
            var lv = workingIn(cs, ce);
            if (lv > MAX_LEAVE) continue;
            var total = ce - cs + 1;
            if (total < 3) continue;
            var key = cs + ':' + ce;
            if (seen[key]) continue;
            seen[key] = true;
            CANDIDATES.push({ s: cs, e: ce, total: total, leaves: lv, leaveArr: leavesIn(cs, ce), eff: lv > 0 ? total / lv : Infinity });
          }
        }
      }
    }
  })();

  /** 정확히 k일 연차로 만들 수 있는 최장 조합 (없으면 null) */
  function bestFor(k) {
    var best = null;
    for (var i = 0; i < CANDIDATES.length; i++) {
      var c = CANDIDATES[i];
      if (c.leaves !== k) continue;
      if (!best || c.total > best.total || (c.total === best.total && c.s < best.s)) best = c;
    }
    return best;
  }

  /** 연차 N일 이하로 만들 수 있는 최장 조합 */
  function bestUpTo(n) {
    var best = null;
    for (var i = 0; i < CANDIDATES.length; i++) {
      var c = CANDIDATES[i];
      if (c.leaves > n) continue;
      if (!best || c.total > best.total || (c.total === best.total && (c.leaves < best.leaves || (c.leaves === best.leaves && c.s < best.s)))) best = c;
    }
    return best;
  }

  /** 파레토 개선만 남긴 가성비 목록 */
  function paretoList(n) {
    var list = [], prevMax = 0;
    var maxK = Math.max(n, 1);
    for (var k = 1; k <= maxK; k++) {
      var c = bestFor(k);
      if (!c) continue;
      if (c.total > prevMax) { list.push(c); prevMax = c.total; }
    }
    return list;
  }

  var st = { n: 5, view: 'auto', picks: {}, active: null };

  /* ---------- 달력 DOM ---------- */
  var cellMap = {};
  (function buildCalendar() {
    var wrap = $('#calYear');
    var html = '';
    for (var m = 0; m < 12; m++) {
      var first = new Date(2027, m, 1);
      var lastDay = new Date(2027, m + 1, 0).getDate();
      html += '<div class="cal-month"><h3>' + (m + 1) + '월<small>' + daysInMonthWorking(m) + '일 근무</small></h3>';
      html += '<div class="cal-dow"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>';
      html += '<div class="cal-days">';
      for (var i = 0; i < first.getDay(); i++) html += '<span class="cal-cell empty"></span>';
      for (var day = 1; day <= lastDay; day++) {
        var dt = new Date(2027, m, day);
        var k = keyOf(dt);
        var rec = DATES.filter(function (x) { return x.key === k; })[0];
        var cls = ['cal-cell'];
        if (rec.hol) cls.push('holiday');
        if (rec.wd === 0) cls.push('sun');
        if (rec.wd === 6) cls.push('sat');
        if (rec.off && !rec.hol) cls.push('weekend');
        var name = rec.hol ? '<span class="nm">' + rec.hol + '</span>' : '';
        if (rec.weekday) {
          html += '<button type="button" class="' + cls.join(' ') + '" data-key="' + k + '" aria-label="' + (m + 1) + '월 ' + day + '일 ' + DOW[rec.wd] + '요일 연차 선택"><span class="d">' + day + '</span>' + name + '</button>';
        } else {
          html += '<div class="' + cls.join(' ') + '" title="' + (rec.hol || (rec.wd === 0 ? '일요일' : '토요일')) + '"><span class="d">' + day + '</span>' + name + '</div>';
        }
      }
      html += '</div></div>';
    }
    wrap.innerHTML = html;
    $$('.cal-cell[data-key]', wrap).forEach(function (el) {
      cellMap[el.getAttribute('data-key')] = el;
      el.addEventListener('click', function () { togglePick(el.getAttribute('data-key')); });
    });
  })();

  function daysInMonthWorking(m) {
    var cnt = 0;
    var lastDay = new Date(2027, m + 1, 0).getDate();
    for (var day = 1; day <= lastDay; day++) {
      var d = new Date(2027, m, day);
      var wd = d.getDay();
      if (wd === 0 || wd === 6) continue;
      if (HOLIDAYS[keyOf(d)]) continue;
      cnt++;
    }
    return cnt;
  }

  /* ---------- 컨트롤 ---------- */
  var pDays = QT.bindPair({
    range: $('#daysR'), num: $('#days'), min: 0, max: 20,
    onChange: function (v) { st.n = v; if (st.view === 'auto') st.active = null; render(); }
  });
  pDays.set(st.n);

  $$('input[name="view"]').forEach(function (r) {
    r.addEventListener('change', function () {
      st.view = r.value;
      if (st.view === 'auto') { st.picks = {}; st.active = null; }
      render();
    });
  });
  $('#clearPick').addEventListener('click', function () {
    st.picks = {};
    st.view = 'auto';
    document.querySelector('input[name="view"][value="auto"]').checked = true;
    st.active = null;
    render();
  });

  function togglePick(key) {
    st.view = 'pick';
    document.querySelector('input[name="view"][value="pick"]').checked = true;
    if (st.picks[key]) delete st.picks[key]; else st.picks[key] = true;
    render();
  }

  function idxOf(key) {
    for (var i = 0; i < N; i++) if (DATES[i].key === key) return i;
    return -1;
  }

  /** 내가 고른 연차를 포함한 연속 휴일 구간 */
  function pickBlocks() {
    var blocks = [], s = -1;
    for (var i = 0; i <= N; i++) {
      var off = i < N && (DATES[i].off || st.picks[DATES[i].key]);
      if (off && s === -1) s = i;
      if (!off && s !== -1) { blocks.push({ s: s, e: i - 1, total: i - s }); s = -1; }
    }
    return blocks.filter(function (b) { return b.total >= 2; }).sort(function (x, y) { return y.total - x.total; });
  }

  function leaveLabel(c) {
    return c.leaveArr.map(function (i) { return md(DATES[i].d); }).join(', ');
  }

  function render() {
    // 1) 상태 초기화
    var autoBest = bestUpTo(st.n);
    var blocks = st.view === 'pick' ? pickBlocks() : [];
    var pickBest = blocks.length ? blocks[0] : null;
    var active = st.view === 'auto' ? (st.active || autoBest) : null;

    Object.keys(cellMap).forEach(function (k) {
      var el = cellMap[k];
      el.classList.remove('off', 'rec', 'pick');
    });

    // 2) 달력 강조 — 자동 모드
    if (st.view === 'auto' && active) {
      var aIdx = new Set(active.leaveArr);
      for (var i = active.s; i <= active.e; i++) {
        if (!DATES[i].weekday) continue;
        var el = cellMap[DATES[i].key];
        if (!el) continue;
        if (aIdx.has(i)) el.classList.add('rec'); else el.classList.add('off');
      }
    }
    // 3) 달력 강조 — 직접 클릭 모드
    if (st.view === 'pick') {
      st.picks[Object.keys(st.picks)[0]]; // noop
      Object.keys(st.picks).forEach(function (k) { if (cellMap[k]) cellMap[k].classList.add('pick'); });
      if (pickBest) {
        for (var j = pickBest.s; j <= pickBest.e; j++) {
          if (DATES[j].weekday && !st.picks[DATES[j].key] && cellMap[DATES[j].key]) cellMap[DATES[j].key].classList.add('off');
        }
      }
    }

    // 4) 히어로 카드
    if (st.view === 'auto') {
      $('#bestLabel').textContent = '연차 ' + fmtInt(st.n) + '일 최장 연휴';
      if (autoBest) {
        $('#bestDays').innerHTML = autoBest.total + '<small>일</small>';
        $('#bestRange').textContent = dateRangeLabel(autoBest);
        var lv = autoBest.leaves;
        $('#bestLeave').textContent = lv === 0 ? '연차 없이 가능 (공휴일·주말만)' : '연차 ' + lv + '일 사용 · ' + leaveLabel(autoBest) + (autoBest.leaves < st.n ? ' (보유 ' + st.n + '일 중 ' + lv + '일)' : '');
        $('#bestLeave').className = 'verdict good';
      } else {
        $('#bestDays').textContent = '–'; $('#bestRange').textContent = '공휴일과 이어지는 연휴가 없습니다'; $('#bestLeave').textContent = '–';
      }
    } else {
      var cnt = Object.keys(st.picks).length;
      $('#bestLabel').textContent = '내 연차로 만든 최장 연휴';
      if (pickBest) {
        $('#bestDays').innerHTML = pickBest.total + '<small>일</small>';
        $('#bestRange').textContent = mdDow(DATES[pickBest.s].d, pickBest.s >= 350) + ' ~ ' + mdDow(DATES[pickBest.e].d, pickBest.e >= 350);
        $('#bestLeave').textContent = '선택한 연차 ' + cnt + '일 중 연휴에 포함된 근무일 ' + workingIn(pickBest.s, pickBest.e) + '일';
        $('#bestLeave').className = 'verdict good';
      } else {
        $('#bestDays').textContent = '–';
        $('#bestRange').textContent = cnt ? '연속된 휴일 2일 이상 구간이 없습니다' : '달력의 평일을 눌러 연차를 배치해 보세요';
        $('#bestLeave').textContent = '선택한 연차 ' + cnt + '일';
        $('#bestLeave').className = 'verdict';
      }
    }

    // 5) 목록 카드
    var listEl = $('#comboList');
    if (st.view === 'auto') {
      $('#listTitle').textContent = st.n > 0 ? '연차 일수별 가성비 추천' : '연차 없이 쉬는 연휴';
      var list;
      if (st.n > 0) {
        list = paretoList(st.n);
      } else {
        list = CANDIDATES.filter(function (c) { return c.leaves === 0; }).sort(function (x, y) { return y.total - x.total || x.s - y.s; }).slice(0, 6);
      }
      if (!list.length) { listEl.innerHTML = '<p class="note">표시할 연휴 조합이 없습니다.</p>'; }
      else {
        listEl.innerHTML = list.map(function (c, i) {
          var isBest = active && c.s === active.s && c.e === active.e;
          return '<button type="button" class="combo' + (isBest ? ' best' : '') + '" data-s="' + c.s + '" data-e="' + c.e + '" style="text-align:left;cursor:pointer;font-family:inherit">' +
            '<div class="days">' + c.total + '일<small>' + (c.leaves === 0 ? '연차 0일' : '연차 ' + c.leaves + '일') + '</small></div>' +
            '<div class="range">' + dateRangeLabel(c) + '</div>' +
            '<div class="leave">' + (c.leaves === 0 ? '공휴일·주말만으로 구성' : '연차일: ' + leaveLabel(c)) + '</div>' +
            '<div class="eff">' + (c.leaves > 0 ? '가성비 ' + c.eff.toFixed(1) + '일 / 연차 1일' : '기본 연휴') + '</div>' +
            '</button>';
        }).join('');
        $$('.combo', listEl).forEach(function (el) {
          el.addEventListener('click', function () {
            var s = Number(el.getAttribute('data-s')), e = Number(el.getAttribute('data-e'));
            st.active = { s: s, e: e, leaveArr: leavesIn(s, e), leaves: workingIn(s, e), total: e - s + 1 };
            render();
          });
        });
      }
    } else {
      $('#listTitle').textContent = '내 연차로 만든 연휴 구간';
      if (!blocks.length) {
        listEl.innerHTML = '<p class="note">아직 연차를 고르지 않았거나, 2일 이상 이어지는 구간이 없습니다. 달력의 평일을 눌러 보세요.</p>';
      } else {
        listEl.innerHTML = blocks.slice(0, 6).map(function (b, i) {
          return '<div class="combo' + (i === 0 ? ' best' : '') + '">' +
            '<div class="days">' + b.total + '일<small>연차 ' + workingIn(b.s, b.e) + '일</small></div>' +
            '<div class="range">' + mdDow(DATES[b.s].d, b.s >= 350) + ' ~ ' + mdDow(DATES[b.e].d, b.e >= 350) + '</div>' +
            '<div class="leave">' + (workingIn(b.s, b.e) ? '연차일: ' + leavesIn(b.s, b.e).map(function (x) { return md(DATES[x].d); }).join(', ') : '공휴일·주말만으로 구성') + '</div>' +
            '</div>';
        }).join('');
      }
    }

    // 6) 내가 고른 연차 요약
    var pk = Object.keys(st.picks);
    $('#pickSummary').textContent = pk.length ? pk.length + '일 (' + pk.sort().map(function (k) { return Number(k.slice(5, 7)) + '/' + Number(k.slice(8, 10)); }).join(', ') + ')' : '없음';
    if (st.view === 'pick' && pickBest) {
      $('#pickBest').textContent = pickBest.total + '일 (' + mdDow(DATES[pickBest.s].d, pickBest.s >= 350) + '~' + mdDow(DATES[pickBest.e].d, pickBest.e >= 350) + ')';
    } else if (st.view === 'pick') {
      $('#pickBest').textContent = '–';
    } else {
      $('#pickBest').textContent = '직접 클릭 모드에서 표시';
    }
  }

  function dateRangeLabel(c) {
    var s = DATES[c.s].d, e = DATES[c.e].d;
    var sy = s.getFullYear() !== 2027, ey = e.getFullYear() !== 2027;
    return mdDow(s, sy) + (c.total > 1 ? ' ~ ' + mdDow(e, ey) : '');
  }

  render();
})();
