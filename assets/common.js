/* Quick Tools — shared helpers */
(function (global) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function toNum(str) {
    if (typeof str === 'number') return isFinite(str) ? str : 0;
    var n = parseFloat(String(str == null ? '' : str).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }

  function fmtInt(n) {
    if (!isFinite(n)) n = 0;
    return Math.round(n).toLocaleString('ko-KR');
  }

  /** 원 단위 포맷: 1,234원 / -1,234원 */
  function won(n) {
    var r = Math.round(n);
    return (r < 0 ? '-' : '') + Math.abs(r).toLocaleString('ko-KR') + '원';
  }

  /** 큰 금액을 만원/억원 단위로 짧게 */
  function shortWon(n) {
    var a = Math.abs(n);
    if (a >= 100000000) return (n / 100000000).toFixed(a >= 1000000000 ? 0 : 1).replace(/\.0$/, '') + '억원';
    if (a >= 10000) return fmtInt(n / 10000) + '만원';
    return won(n);
  }

  function pct(n, digits) {
    if (!isFinite(n)) n = 0;
    var d = digits == null ? 1 : digits;
    return n.toFixed(d).replace(/\.0+$/, '') + '%';
  }

  /**
   * range <-> number 입력 동기화.
   * cfg: { range, num, onChange, parse, format, min, max }
   */
  function bindPair(cfg) {
    var range = cfg.range, num = cfg.num;
    var parse = cfg.parse || function (v) { return toNum(v); };
    // <input type="number">는 쉼표가 든 문자열을 거부하므로 숫자 입력칸에는 숫자만 넣는다.
    var isNumeric = num && num.type === 'number';
    var show = isNumeric ? function (v) { return String(Math.round(v * 1000) / 1000); } : (cfg.format || function (v) { return fmtInt(v); });
    var hand = { range: false, num: false };

    function setVal(v, from) {
      v = clamp(v, cfg.min != null ? cfg.min : -Infinity, cfg.max != null ? cfg.max : Infinity);
      if (from !== 'range' && range) { range.value = v; }
      if (from !== 'num' && num) { num.value = show(v); }
      if (cfg.onChange) cfg.onChange(v);
      return v;
    }

    if (range) {
      range.addEventListener('input', function () {
        if (hand.range) return;
        hand.num = true;
        num.value = show(parse(range.value));
        hand.num = false;
        if (cfg.onChange) cfg.onChange(parse(range.value));
      });
    }
    if (num) {
      num.addEventListener('input', function () {
        if (hand.num) return;
        var v = clamp(parse(num.value), cfg.min != null ? cfg.min : -Infinity, cfg.max != null ? cfg.max : Infinity);
        hand.range = true;
        if (range) range.value = v;
        hand.range = false;
        if (cfg.onChange) cfg.onChange(v);
      });
      num.addEventListener('blur', function () {
        var v = clamp(parse(num.value), cfg.min != null ? cfg.min : -Infinity, cfg.max != null ? cfg.max : Infinity);
        num.value = show(v);
        if (range) range.value = v;
        if (cfg.onChange) cfg.onChange(v);
      });
    }
    return { set: function (v) { return setVal(v); } };
  }

  function rawNum(el) { return el ? toNum(el.value) : 0; }

  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function onAll(sel, ev, fn, root) {
    $$(sel, root).forEach(function (el) { el.addEventListener(ev, fn); });
  }

  // Postype funnel CTA: GA4 click event (tool, url)
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var a = t && t.closest ? t.closest('a[data-funnel]') : null;
    if (!a) return;
    if (typeof global.gtag === 'function') {
      global.gtag('event', 'postype_cta_click', {
        tool: a.getAttribute('data-tool') || '',
        url: a.getAttribute('href') || ''
      });
    }
  });

  global.QT = {
    $: $, $$: $$, clamp: clamp, toNum: toNum, fmtInt: fmtInt, won: won, shortWon: shortWon, pct: pct,
    bindPair: bindPair, rawNum: rawNum, radioValue: radioValue, onAll: onAll
  };
})(window);
