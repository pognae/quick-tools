/* Quick Tools — hub scripts: mobile nav, hero carousel, live search + filters, FAQ accordion. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- mobile navigation ---------- */
  var navToggle = $('#navToggle');
  var siteNav = $('#siteNav');
  if (navToggle && siteNav) {
    var setNav = function (open) {
      siteNav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    navToggle.addEventListener('click', function () {
      setNav(!siteNav.classList.contains('is-open'));
    });
    $$('a', siteNav).forEach(function (a) {
      a.addEventListener('click', function () { setNav(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
    document.addEventListener('click', function (e) {
      if (siteNav.classList.contains('is-open') && !siteNav.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    });
  }

  /* ---------- hero carousel ---------- */
  var hero = $('#hero');
  if (hero) {
    var slides = $$('.hero-slide', hero);
    var dots = $$('.hero-dot', hero);
    var curEl = $('#heroCur');
    var prevBtn = $('#heroPrev');
    var nextBtn = $('#heroNext');
    var pauseBtn = $('#heroPause');
    var idx = 0;
    var timer = null;
    var playing = !reduceMotion;
    var INTERVAL = 6500;

    var show = function (i) {
      idx = ((i % slides.length) + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === idx;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === idx);
        d.setAttribute('aria-selected', k === idx ? 'true' : 'false');
      });
      if (curEl) curEl.textContent = ('0' + (idx + 1)).slice(-2);
    };
    var stop = function () { if (timer) { window.clearInterval(timer); timer = null; } };
    var start = function () { if (!playing) return; stop(); timer = window.setInterval(function () { show(idx + 1); }, INTERVAL); };
    var next = function () { show(idx + 1); };
    var prev = function () { show(idx - 1); };

    if (prevBtn) prevBtn.addEventListener('click', function () { prev(); start(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { next(); start(); });
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () { show(k); start(); });
    });
    if (pauseBtn) {
      var syncPause = function () {
        pauseBtn.setAttribute('aria-pressed', playing ? 'false' : 'true');
        pauseBtn.setAttribute('aria-label', playing ? '자동 전환 멈춤' : '자동 전환 시작');
      };
      syncPause();
      pauseBtn.addEventListener('click', function () {
        playing = !playing;
        syncPause();
        if (playing) start(); else stop();
      });
    }
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', function (e) {
      if (!hero.contains(e.relatedTarget)) start();
    });
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { prev(); start(); }
      if (e.key === 'ArrowRight') { next(); start(); }
    });
    show(0);
    start();
  }

  /* ---------- live search, category filter, FAQ sync ---------- */
  var input = $('#toolSearch');
  var clearBtn = $('#searchClear');
  var statusEl = $('#searchStatus');
  var form = $('#toolSearchForm');
  var cards = $$('.tool-card[data-tool]');
  var faqItems = $$('.faq-item[data-faq]');
  var fbtns = $$('.fbtn[data-filter]');
  var toolCount = $('#toolCount');
  var emptyState = $('#emptyState');
  var panel = $('#searchResults');
  var panelHead = $('#srHead');
  var panelList = $('#srList');
  var chips = $$('.chip[data-q]');
  var state = { q: '', cat: 'all' };

  var CAT_LABEL = { work: '직장·세금', estate: '부동산·대출', sell: '판매·투자', creator: '크리에이터·유틸', doc: '문서·복붙' };

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function toks(q) { return norm(q).split(' ').filter(Boolean); }
  function matches(text, list) {
    if (!list.length) return true;
    var hay = norm(text);
    for (var i = 0; i < list.length; i++) { if (hay.indexOf(list[i]) === -1) return false; }
    return true;
  }
  function cardText(c) { return (c.getAttribute('data-keywords') || '') + ' ' + c.textContent; }
  function cardTitle(c) { var h = c.querySelector('h3'); return h ? h.textContent : ''; }
  function faqQ(f) { var t = f.querySelector('.faq-t'); return t ? t.textContent : ''; }

  function updateChips() {
    chips.forEach(function (ch) { ch.classList.toggle('is-active', norm(ch.getAttribute('data-q')) === norm(state.q)); });
  }

  function openFaq(id) {
    var f = $('.faq-item[data-faq="' + id + '"]');
    if (!f) return;
    f.hidden = false;
    faqItems.forEach(function (o) { if (o !== f) o.open = false; });
    f.open = true;
    f.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }

  function apply() {
    var list = toks(state.q);
    var showingSearch = list.length > 0;
    var shownTools = 0;
    var shownFaq = 0;
    var firstFaq = null;

    cards.forEach(function (c) {
      var okCat = state.cat === 'all' || c.getAttribute('data-cat') === state.cat;
      var okQ = matches(cardText(c), list);
      var on = okCat && okQ;
      c.hidden = !on;
      if (on) shownTools++;
    });

    faqItems.forEach(function (f) {
      // FAQ always searches all questions regardless of the category tab.
      var on = matches(f.textContent, list);
      f.hidden = !on;
      if (on) { shownFaq++; if (!firstFaq) firstFaq = f; }
    });
    // Search opens the first matching FAQ; clearing the search collapses everything.
    faqItems.forEach(function (f) { f.open = (f === firstFaq) && showingSearch; });

    if (emptyState) emptyState.hidden = shownTools !== 0;
    if (toolCount) {
      toolCount.textContent = (showingSearch || state.cat !== 'all')
        ? ('도구 ' + shownTools + '종 표시 중')
        : ('도구 ' + cards.length + '종 전체');
    }
    if (statusEl) {
      if (showingSearch) {
        statusEl.textContent = '‘' + state.q.trim() + '’ 검색 결과: 도구 ' + shownTools + '종 · 자주 묻는 질문 ' + shownFaq + '개';
      } else if (state.cat !== 'all') {
        statusEl.textContent = '‘' + CAT_LABEL[state.cat] + '’ 도구 ' + shownTools + '종';
      } else {
        statusEl.textContent = '도구 ' + cards.length + '종 · 자주 묻는 질문 ' + faqItems.length + '개';
      }
    }

    if (!panel) return;
    if (!showingSearch) { panel.hidden = true; return; }
    panel.hidden = false;
    if (panelHead) {
      panelHead.textContent = (shownTools + shownFaq)
        ? ('일치하는 도구 ' + shownTools + '종 · 자주 묻는 질문 ' + shownFaq + '개')
        : '일치하는 결과가 없습니다';
    }
    var html = '';
    cards.forEach(function (c) {
      if (c.hidden) return;
      html += '<a class="sr-item" href="' + c.getAttribute('href') + '"><span>' + cardTitle(c) + '</span><small>' + (CAT_LABEL[c.getAttribute('data-cat')] || '') + '</small></a>';
    });
    faqItems.forEach(function (f) {
      if (f.hidden) return;
      html += '<button type="button" class="sr-item" data-faq-open="' + f.getAttribute('data-faq') + '"><span>' + faqQ(f) + '</span><small>FAQ</small></button>';
    });
    if (!html) html = '<div class="sr-empty">다른 키워드로 검색해 보세요. 예: 연봉, 전월세, 공모주, 이미지</div>';
    if (panelList) {
      panelList.innerHTML = html;
      $$('.sr-item[data-faq-open]', panelList).forEach(function (b) {
        b.addEventListener('click', function () { openFaq(b.getAttribute('data-faq-open')); });
      });
    }
  }

  function setCat(cat) {
    state.cat = cat;
    fbtns.forEach(function (b) {
      var on = b.getAttribute('data-filter') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    apply();
  }

  function setQuery(q) {
    state.q = q;
    if (input && input.value !== q) input.value = q;
    if (clearBtn) clearBtn.hidden = !q;
    updateChips();
    apply();
  }

  if (input) {
    input.addEventListener('input', function () { setQuery(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { setQuery(''); }
    });
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var target = document.getElementById('tools');
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      setQuery('');
      if (input) input.focus();
    });
  }
  chips.forEach(function (ch) {
    ch.addEventListener('click', function () {
      var q = ch.getAttribute('data-q');
      setQuery(norm(state.q) === norm(q) ? '' : q);
      var target = document.getElementById('tools');
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });
  fbtns.forEach(function (b) {
    b.addEventListener('click', function () { setCat(b.getAttribute('data-filter')); });
  });
  $$('[data-cat-link]').forEach(function (b) {
    b.addEventListener('click', function () {
      setCat(b.getAttribute('data-cat-link'));
      var target = document.getElementById('tools');
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });
  var resetBtns = $$('[data-reset-search]');
  resetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setCat('all');
      setQuery('');
      if (input) input.focus();
    });
  });

  // Single-open accordion for manual clicks (search auto-open is handled in apply()).
  faqItems.forEach(function (f) {
    var s = f.querySelector('summary');
    if (!s) return;
    s.addEventListener('click', function () {
      window.setTimeout(function () {
        if (f.open) faqItems.forEach(function (o) { if (o !== f) o.open = false; });
      }, 0);
    });
  });

  apply();
})();
