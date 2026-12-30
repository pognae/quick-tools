/* 1초 이미지 손질 툴 — 100% 로컬 Canvas/File API 처리 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, fmtInt = QT.fmtInt, toNum = QT.toNum, clamp = QT.clamp;

  var st = {
    img: null, name: '', size: 0, w: 0, h: 0,
    fmt: 'image/webp', quality: 0.85, resize: 'original',
    customW: 1200, customH: 800, keepRatio: true,
    outBlob: null, outUrl: null, outW: 0, outH: 0, token: 0
  };

  var EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
  var MIME = { 'image/webp': 'WebP', 'image/jpeg': 'JPG', 'image/png': 'PNG' };

  function fmtBytes(b) {
    if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(2) + 'MB';
    if (b >= 1024) return Math.round(b / 1024).toLocaleString('ko-KR') + 'KB';
    return b + 'B';
  }

  /* ---------- 파일 읽기 ---------- */
  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) {
      $('#srcMeta').textContent = '브라우저가 읽을 수 있는 이미지 파일(JPG·PNG·WebP·GIF·BMP)만 선택할 수 있습니다';
      return;
    }
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      st.img = im; st.name = file.name; st.size = file.size; st.w = im.naturalWidth; st.h = im.naturalHeight;
      if (st.srcUrl && st.srcUrl !== url) URL.revokeObjectURL(st.srcUrl);
      st.srcUrl = url;
      $('#srcMeta').textContent = file.name + ' · ' + im.naturalWidth + '×' + im.naturalHeight + ' · ' + fmtBytes(file.size);
      $('#prevSrc').src = im.src;
      $('#prevSrc').style.display = 'block';
      $('#prevSrcEmpty').style.display = 'none';
      $('#prevSrcSpec').textContent = im.naturalWidth + '×' + im.naturalHeight + ' · ' + fmtBytes(file.size);
      $('#outSrcInfo').textContent = st.w + '×' + st.h + ' · ' + fmtBytes(st.size);
      $('#outOrig').textContent = '원본 ' + fmtBytes(st.size) + ' → 결과를 계산 중…';
      $('#fitNote').textContent = '';
      process();
    };
    im.onerror = function () { URL.revokeObjectURL(url); $('#srcMeta').textContent = '이미지를 읽을 수 없습니다'; };
    im.src = url;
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

  /* ---------- 옵션 ---------- */
  $$('input[name="fmt"]').forEach(function (r) {
    r.addEventListener('change', function () {
      st.fmt = r.value;
      $('#qualityR').disabled = st.fmt === 'image/png';
      $('#quality').disabled = st.fmt === 'image/png';
      $('#fmtNote').textContent = st.fmt === 'image/png'
        ? 'PNG는 무손실 포맷이라 품질 슬라이더가 적용되지 않습니다. 용량을 줄이려면 WebP나 JPG를 고르세요.'
        : (st.fmt === 'image/webp' ? 'WebP는 같은 화질에서 JPG보다 20~30% 작습니다. 구형 브라우저 일부는 WebP를 열지 못할 수 있습니다.' : 'JPG는 투명 배경이 검게 바뀝니다. 투명이 필요하면 PNG·WebP를 고르세요.');
      $('#fitNote').textContent = '';
      process();
    });
  });

  var pQuality = QT.bindPair({
    range: $('#qualityR'), num: $('#quality'), min: 10, max: 100,
    onChange: function (v) { st.quality = clamp(v, 1, 100) / 100; $('#qualityHint').textContent = Math.round(v) + '%'; process(); }
  });
  pQuality.set(85);

  $('#resize').addEventListener('change', function (e) {
    st.resize = e.target.value;
    $('#customRow').hidden = st.resize !== 'custom';
    process();
  });
  $('#customW').addEventListener('input', function (e) {
    st.customW = Math.max(1, Math.round(toNum(e.target.value)));
    if (st.keepRatio && st.img) {
      $('#customH').value = Math.max(1, Math.round(st.customW * st.h / st.w));
      st.customH = Number($('#customH').value);
    }
    process();
  });
  $('#customH').addEventListener('input', function (e) {
    st.customH = Math.max(1, Math.round(toNum(e.target.value)));
    process();
  });
  $('#keepRatio').addEventListener('change', function (e) {
    st.keepRatio = e.target.checked;
    $('#customH').disabled = st.keepRatio;
    if (st.keepRatio && st.img) { $('#customH').value = Math.max(1, Math.round(st.customW * st.h / st.w)); st.customH = Number($('#customH').value); }
    process();
  });

  $('#targetMB').addEventListener('input', function () { $('#fitNote').textContent = ''; });
  $('#fitBtn').addEventListener('click', fitToTarget);
  $('#download').addEventListener('click', function () {
    if (!st.outBlob) return;
    var a = document.createElement('a');
    a.href = st.outUrl;
    a.download = outName();
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  /* ---------- 크기 계산 ---------- */
  function targetDims() {
    var w = st.w, h = st.h;
    switch (st.resize) {
      case 'w1200': { var s1 = Math.min(1, 1200 / w); return { W: Math.round(w * s1), H: Math.round(h * s1), crop: false }; }
      case 'w800': { var s2 = Math.min(1, 800 / w); return { W: Math.round(w * s2), H: Math.round(h * s2), crop: false }; }
      case 'r1200x800': return { W: 1200, H: 800, crop: true };
      case 'sq': return { W: 1080, H: 1080, crop: true };
      case 'id34': return { W: 900, H: 1200, crop: true };
      case 'custom': {
        var cw = clamp(st.customW || w, 1, 10000);
        var ch = st.keepRatio ? Math.max(1, Math.round(cw * h / w)) : clamp(st.customH || h, 1, 10000);
        return { W: cw, H: ch, crop: false };
      }
      default: return { W: w, H: h, crop: false };
    }
  }

  function drawCanvas(dims) {
    var W = dims.W, H = dims.H;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (st.fmt === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); } // 투명 → 흰색
    if (dims.crop) {
      var srcAspect = st.w / st.h, dstAspect = W / H;
      var sw, sh, sx, sy;
      if (srcAspect > dstAspect) { sh = st.h; sw = st.h * dstAspect; sx = (st.w - sw) / 2; sy = 0; }
      else { sw = st.w; sh = st.w / dstAspect; sx = 0; sy = (st.h - sh) / 2; }
      ctx.drawImage(st.img, sx, sy, sw, sh, 0, 0, W, H);
    } else {
      ctx.drawImage(st.img, 0, 0, st.w, st.h, 0, 0, W, H);
    }
    return c;
  }

  function toBlob(canvas, fmt, q) {
    return new Promise(function (resolve) { canvas.toBlob(function (b) { resolve(b); }, fmt, q); });
  }

  function outName() {
    var base = (st.name || 'image').replace(/\.[^.]+$/, '');
    return base + '-edited.' + EXT[st.fmt];
  }

  /* ---------- 결과 만들기 ---------- */
  function process() {
    if (!st.img) return;
    var token = ++st.token;
    var dims = targetDims();
    var canvas = drawCanvas(dims);
    var q = st.fmt === 'image/png' ? undefined : st.quality;
    toBlob(canvas, st.fmt, q).then(function (blob) {
      if (token !== st.token) return;
      if (!blob) { $('#dlNote').textContent = '이 브라우저는 이 포맷 인코딩을 지원하지 않습니다'; return; }
      if (st.outUrl) URL.revokeObjectURL(st.outUrl);
      st.outBlob = blob;
      st.outUrl = URL.createObjectURL(blob);
      st.outW = dims.W; st.outH = dims.H;

      $('#outSize').textContent = fmtBytes(blob.size);
      $('#outOrig').textContent = '원본 ' + fmtBytes(st.size) + ' → ' + fmtBytes(blob.size) + (st.size ? ' (' + (blob.size < st.size ? '-' : '+') + Math.abs((1 - blob.size / st.size) * 100).toFixed(1) + '%)' : '');
      var pctDiff = st.size ? (blob.size - st.size) / st.size * 100 : 0;
      var v = $('#outSave');
      if (pctDiff <= 0) { v.textContent = '용량 ' + Math.abs(pctDiff).toFixed(1) + '% 절감 · ' + dims.W + '×' + dims.H + ' ' + MIME[st.fmt]; v.className = 'verdict good'; }
      else { v.textContent = '용량 ' + pctDiff.toFixed(1) + '% 증가 · ' + dims.W + '×' + dims.H + ' ' + MIME[st.fmt]; v.className = 'verdict bad'; }

      $('#outDim').textContent = dims.W + '×' + dims.H + (dims.crop ? ' (중앙 크롭)' : '');
      $('#outFmt').textContent = MIME[st.fmt];
      $('#outQuality').textContent = st.fmt === 'image/png' ? '무손실 (품질 없음)' : Math.round(st.quality * 100) + '%';
      $('#outDiff').textContent = (blob.size - st.size <= 0 ? '-' : '+') + fmtBytes(Math.abs(blob.size - st.size));
      $('#outName').textContent = outName();

      $('#prevOut').src = st.outUrl;
      $('#prevOut').style.display = 'block';
      $('#prevOutEmpty').style.display = 'none';
      $('#prevOutSpec').textContent = dims.W + '×' + dims.H + ' · ' + fmtBytes(blob.size);

      $('#download').disabled = false;
      $('#download').style.opacity = '1';
      $('#dlNote').textContent = '버튼을 누르면 ‘' + outName() + '’ 파일로 바로 저장됩니다.';
    });
  }

  /* ---------- 목표 용량 자동 맞추기 ---------- */
  function fitToTarget() {
    if (!st.img) { $('#fitNote').textContent = '먼저 이미지를 선택하세요'; return; }
    var target = Math.max(0.05, toNum($('#targetMB').value)) * 1024 * 1024;
    var token = ++st.token;
    var dims = targetDims();
    var canvas = drawCanvas(dims);

    if (st.fmt === 'image/png') {
      toBlob(canvas, 'image/png').then(function (b) {
        $('#fitNote').textContent = b && b.size <= target
          ? 'PNG 그대로도 목표 용량 이하입니다 (' + fmtBytes(b.size) + ')'
          : 'PNG는 품질 조절이 안 됩니다. WebP나 JPG를 선택한 뒤 다시 눌러 주세요';
      });
      return;
    }

    var lo = 5, hi = 95, best = null, bestBlob = null;
    (async function () {
      var top = await toBlob(canvas, st.fmt, 0.95);
      if (top && top.size <= target) { best = 95; bestBlob = top; }
      else {
        var low = await toBlob(canvas, st.fmt, 0.05);
        if (!low || low.size > target) {
          $('#fitNote').textContent = '최저 품질(5%)에서도 목표 초과(' + fmtBytes(low ? low.size : 0) + '). 리사이즈를 줄여 보세요';
          return;
        }
        for (var i = 0; i < 8; i++) {
          var mid = (lo + hi) / 2;
          var b = await toBlob(canvas, st.fmt, mid / 100);
          if (b && b.size <= target) { best = mid; bestBlob = b; lo = mid; } else { hi = mid; }
        }
        if (best === null) { best = 5; bestBlob = low; }
      }
      if (token !== st.token) return;
      var rounded = Math.floor(best);
      st.quality = rounded / 100;
      pQuality.set(rounded);
      $('#fitNote').textContent = '품질 ' + rounded + '%로 ' + fmtBytes(bestBlob.size) + ' (목표 ' + fmtBytes(target) + ')';
      process();
    })();
  }

  // 초기 상태
  $('#download').style.opacity = '0.55';
})();
