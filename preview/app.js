/* 썸네일·블로그 제목 모바일 잘림 미리보기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$;

  var titleEl = $('#title'), subEl = $('#sub');
  var currentImg = null;

  function fmtBytes(b) {
    if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(2) + 'MB';
    if (b >= 1024) return Math.round(b / 1024) + 'KB';
    return b + 'B';
  }

  function setImage(dataUrl, meta) {
    currentImg = dataUrl;
    $$('.pv img').forEach(function (img) {
      img.src = dataUrl || '';
      img.hidden = !dataUrl;
    });
    $$('.pv .thumb span').forEach(function (sp) { sp.hidden = !!dataUrl; });
    $$('.pv .thumb img').forEach(function (img) { img.style.display = dataUrl ? 'block' : 'none'; });
    $('#fileMeta').textContent = meta || '이미지 없음 — 회색 자리표시자로 미리 봅니다';
    check();
  }

  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) {
      $('#fileMeta').textContent = '이미지 파일(JPG·PNG·WebP·GIF)만 열 수 있습니다';
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var url = reader.result;
      var im = new Image();
      im.onload = function () {
        setImage(url, file.name + ' · ' + im.naturalWidth + '×' + im.naturalHeight + ' · ' + fmtBytes(file.size));
      };
      im.onerror = function () { $('#fileMeta').textContent = '이미지를 읽을 수 없습니다'; };
      im.src = url;
    };
    reader.readAsDataURL(file);
  }

  $('#file').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) loadFile(e.target.files[0]);
  });
  var dz = $('#dropzone');
  ['dragover', 'dragenter'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.style.borderColor = 'var(--accent)'; });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.style.borderColor = ''; });
  });
  dz.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });

  $('#sample').addEventListener('click', function () {
    var c = document.createElement('canvas');
    c.width = 1280; c.height = 720;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e7eaee'; ctx.fillRect(0, 0, 1280, 720);
    ctx.strokeStyle = '#c7ccd3'; ctx.lineWidth = 6; ctx.strokeRect(18, 18, 1244, 684);
    ctx.fillStyle = '#3c434d'; ctx.font = 'bold 76px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('썸네일 예시 1280×720', 640, 360);
    setImage(c.toDataURL('image/jpeg', 0.9), '샘플 이미지 · 1280×720 · 로컬 생성');
  });
  $('#clearImg').addEventListener('click', function () {
    $('#file').value = '';
    setImage(null, '');
  });

  /* ---------- 잘림 판정 ---------- */
  function isCut(el) {
    return el.scrollHeight > el.clientHeight + 1;
  }

  /** line-clamp된 요소에 실제로 들어가는 최대 글자 수 (같은 폭 복제 후 이분 탐색) */
  function maxFit(el, text) {
    if (!text) return 0;
    var clone = document.createElement('div');
    clone.className = el.className;
    clone.style.position = 'absolute';
    clone.style.visibility = 'hidden';
    clone.style.left = '-9999px';
    clone.style.top = '0';
    clone.style.width = el.clientWidth + 'px';
    clone.style.display = '-webkit-box';
    clone.style.pointerEvents = 'none';
    el.parentNode.appendChild(clone);
    var lo = 0, hi = text.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      clone.textContent = text.slice(0, mid);
      if (clone.scrollHeight <= el.clientHeight + 1 || mid === text.length) lo = mid; else hi = mid - 1;
    }
    clone.remove();
    return lo;
  }

  function check() {
    var t = titleEl.value.trim();
    var s = subEl.value.trim();
    $('#titleCount').textContent = titleEl.value.length + '자';
    $('#subCount').textContent = subEl.value.length + '자';

    $$('[data-check]').forEach(function (el) {
      el.textContent = el.getAttribute('data-check') === 'title' ? titleEl.value : subEl.value;
      el.dataset.cut = '0';
    });

    $$('.pv').forEach(function (pv) {
      var statusEl = $('.clip-status', pv);
      var parts = [];
      $$('[data-check]', pv).forEach(function (el) {
        var which = el.getAttribute('data-check') === 'title' ? '제목' : '요약';
        var text = el.textContent;
        var cut = isCut(el);
        if (!text) { parts.push('<span class="ok">' + which + ': 비어 있음</span>'); return; }
        if (cut) {
          var fit = maxFit(el, text);
          parts.push('<span class="cut">' + which + ': 잘림 (약 ' + fit + '자까지 표시)</span>');
        } else {
          parts.push('<span class="ok">' + which + ': 잘리지 않음 (' + text.length + '자)</span>');
        }
      });
      statusEl.innerHTML = parts.join('');
    });
  }

  var timer = null;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(check, 120);
  });
  titleEl.addEventListener('input', check);
  subEl.addEventListener('input', check);

  check();
})();
