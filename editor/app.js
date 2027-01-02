/* 간편 이미지 편집기 — Canvas 2D, 100% 브라우저 로컬 처리 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, toast = QT.toast;
  var MAX_DIM = 2400;

  var view = $('#view'), overlay = $('#overlay');
  var vctx = view.getContext('2d');
  var octx = overlay.getContext('2d');
  var base = document.createElement('canvas');
  var bctx = base.getContext('2d', { willReadFrequently: true });

  var state = {
    loaded: false, tool: 'crop', ratio: 'free', brush: 28,
    adj: { b: 100, c: 100, s: 100 },
    fmt: 'image/png', q: 90,
    history: [], ops: 0, crop: null, drag: null, stroke: null,
    name: 'image', origW: 0, origH: 0
  };
  var origImg = null;
  var dispScale = 1, dispW = 10, dispH = 10;

  function fmtBytes(n) {
    if (n >= 1048576) return (n / 1048576).toFixed(2) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return n + 'B';
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fullCrop() {
    return { x: 0, y: 0, w: base.width, h: base.height };
  }

  /* ---------- load ---------- */
  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast('이미지 파일을 선택하세요'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        if (!img.naturalWidth) { toast('이미지를 읽을 수 없습니다'); return; }
        origImg = img;
        state.origW = img.naturalWidth; state.origH = img.naturalHeight;
        state.name = (file.name || 'image').replace(/\.[^.]+$/, '').replace(/[^\w가-힣\-]+/g, '-') || 'image';
        $('#fileMeta').textContent = (file.name || 'image') + ' · ' + img.naturalWidth + '×' + img.naturalHeight + ' · ' + fmtBytes(file.size);
        resetFromOriginal();
        state.loaded = true;
        $('#stageEmpty').hidden = true;
        $('#stageWrap').hidden = false;
        enableUI(true);
        layout();
        draw();
        toast('이미지를 불러왔습니다 — 서버로 전송되지 않습니다');
      };
      img.onerror = function () { toast('이미지를 표시할 수 없는 형식입니다'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function resetFromOriginal() {
    if (!origImg) return;
    var sc = Math.min(1, MAX_DIM / Math.max(origImg.naturalWidth, origImg.naturalHeight));
    base.width = Math.round(origImg.naturalWidth * sc);
    base.height = Math.round(origImg.naturalHeight * sc);
    bctx = base.getContext('2d', { willReadFrequently: true });
    bctx.drawImage(origImg, 0, 0, base.width, base.height);
    state.history = []; state.ops = 0;
    state.crop = fullCrop();
    state.adj = { b: 100, c: 100, s: 100 };
    $('#bright').value = 100; $('#contrast').value = 100; $('#sat').value = 100;
    $('#vBright').textContent = '100%'; $('#vContrast').textContent = '100%'; $('#vSat').textContent = '100%';
    $('#undo').disabled = true;
  }

  function enableUI(on) {
    ['cropApply', 'cropReset', 'rotL', 'rotR', 'flipH', 'flipV', 'resetAll', 'wmAdd', 'download'].forEach(function (id) {
      $('#' + id).disabled = !on;
    });
    if (on) $('#undo').disabled = state.history.length === 0;
  }

  /* ---------- layout & draw ---------- */
  function layout() {
    if (!state.loaded) return;
    var holder = $('.stage-holder');
    var maxW = Math.max(120, (holder.clientWidth || 640) - 2);
    var maxH = 620;
    if (window.innerWidth < 900) maxH = 420;
    dispScale = Math.min(1, maxW / base.width, maxH / base.height);
    dispW = Math.max(1, Math.round(base.width * dispScale));
    dispH = Math.max(1, Math.round(base.height * dispScale));
    view.width = dispW; view.height = dispH;
    overlay.width = dispW; overlay.height = dispH;
    overlay.style.width = dispW + 'px'; overlay.style.height = dispH + 'px';
  }

  function adjFilter() {
    return 'brightness(' + state.adj.b + '%) contrast(' + state.adj.c + '%) saturate(' + state.adj.s + '%)';
  }

  function draw() {
    if (!state.loaded) return;
    vctx.save();
    vctx.clearRect(0, 0, dispW, dispH);
    vctx.filter = adjFilter();
    vctx.drawImage(base, 0, 0, dispW, dispH);
    vctx.restore();
    vctx.filter = 'none';
    drawOverlay();
    updateInfo();
  }

  function drawOverlay() {
    octx.clearRect(0, 0, dispW, dispH);
    if (state.tool !== 'crop' || !state.crop) return;
    var s = dispScale;
    var r = { x: state.crop.x * s, y: state.crop.y * s, w: state.crop.w * s, h: state.crop.h * s };
    octx.save();
    octx.fillStyle = 'rgba(7, 15, 36, 0.52)';
    octx.fillRect(0, 0, dispW, r.y);
    octx.fillRect(0, r.y + r.h, dispW, Math.max(0, dispH - r.y - r.h));
    octx.fillRect(0, r.y, r.x, r.h);
    octx.fillRect(r.x + r.w, r.y, Math.max(0, dispW - r.x - r.w), r.h);
    octx.strokeStyle = '#ffffff'; octx.lineWidth = 2;
    octx.strokeRect(r.x + 1, r.y + 1, Math.max(0, r.w - 2), Math.max(0, r.h - 2));
    octx.strokeStyle = 'rgba(255,255,255,0.42)'; octx.lineWidth = 1;
    for (var i = 1; i < 3; i++) {
      octx.beginPath(); octx.moveTo(r.x + r.w * i / 3, r.y); octx.lineTo(r.x + r.w * i / 3, r.y + r.h); octx.stroke();
      octx.beginPath(); octx.moveTo(r.x, r.y + r.h * i / 3); octx.lineTo(r.x + r.w, r.y + r.h * i / 3); octx.stroke();
    }
    octx.fillStyle = '#ffffff';
    [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(function (p) {
      octx.beginPath(); octx.arc(p[0], p[1], 6, 0, Math.PI * 2); octx.fill();
    });
    octx.restore();
  }

  function updateInfo() {
    var ext = state.fmt === 'image/png' ? 'png' : (state.fmt === 'image/jpeg' ? 'jpg' : 'webp');
    $('#outDim').textContent = base.width + '×' + base.height + 'px';
    $('#outDimSub').textContent = '원본 ' + state.origW + '×' + state.origH + ' · 편집 ' + state.ops + '회' + (state.ops ? ' · 되돌리기 ' + state.history.length : '');
    $('#outInfo').textContent = ext.toUpperCase() + ' · ' + base.width + '×' + base.height +
      (state.fmt === 'image/png' ? ' · 무손실' : ' · 품질 ' + state.q + '%') + ' · 파일명 ' + state.name + '-edited.' + ext;
    $('#stageStatus').textContent = state.tool === 'crop'
      ? '자르기 영역: ' + Math.round(state.crop.w) + '×' + Math.round(state.crop.h) + 'px (드래그로 이동, 모서리로 크기 조절)'
      : (state.tool === 'mosaic' ? '모자이크 브러시: 이미지 위를 드래그해 가리세요' : '블러 브러시: 이미지 위를 드래그해 가리세요');
    $('#stageWrap').className = 'stage-wrap tool-' + state.tool;
  }

  /* ---------- history ---------- */
  function snapshot() {
    var c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    c.getContext('2d').drawImage(base, 0, 0);
    return c;
  }
  function pushHistory() {
    state.history.push(snapshot());
    if (state.history.length > 8) state.history.shift();
    $('#undo').disabled = false;
  }
  function replaceBase(canvas) {
    base = canvas;
    bctx = base.getContext('2d', { willReadFrequently: true });
    state.crop = fullCrop();
  }

  /* ---------- crop geometry ---------- */
  function ratioValue() {
    if (state.ratio === 'free') return null;
    var p = state.ratio.split(':');
    return Number(p[0]) / Number(p[1]);
  }
  function fitRatio(ratioStr) {
    if (!state.loaded) return;
    var W = base.width, H = base.height;
    if (ratioStr === 'free') { state.crop = { x: 0, y: 0, w: W, h: H }; return; }
    var p = ratioStr.split(':');
    var ar = Number(p[0]) / Number(p[1]);
    var w = W, h = w / ar;
    if (h > H) { h = H; w = h * ar; }
    state.crop = { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) };
  }
  function normRect(ax, ay, px, py, ar) {
    var W = base.width, H = base.height;
    var x = Math.min(ax, px), y = Math.min(ay, py);
    var w = Math.abs(px - ax), h = Math.abs(py - ay);
    if (ar) {
      if (w / (h || 1) > ar) w = h * ar; else h = w / ar;
      x = px < ax ? ax - w : ax;
      y = py < ay ? ay - h : ay;
    }
    // clamp to bounds keeping anchor direction
    if (x < 0) { if (ar) { w += x; h = w / ar; } else w += x; x = 0; }
    if (y < 0) { if (ar) { h += y; w = h * ar; } else h += y; y = 0; }
    if (x + w > W) { w = W - x; if (ar) h = w / ar; }
    if (y + h > H) { h = H - y; if (ar) w = h * ar; }
    return { x: Math.round(x), y: Math.round(y), w: Math.max(0, Math.round(w)), h: Math.max(0, Math.round(h)) };
  }

  function pointerBase(e) {
    var rect = overlay.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (overlay.width / rect.width);
    var y = (e.clientY - rect.top) * (overlay.height / rect.height);
    return { x: clamp(x, 0, dispW) / dispScale, y: clamp(y, 0, dispH) / dispScale, dx: x, dy: y };
  }

  overlay.addEventListener('pointerdown', function (e) {
    if (!state.loaded) return;
    overlay.setPointerCapture && overlay.setPointerCapture(e.pointerId);
    var p = pointerBase(e);
    if (state.tool === 'crop') {
      var c = state.crop, s = dispScale, hit = 18;
      var corners = [
        { name: 'nw', x: c.x * s, y: c.y * s, ax: c.x + c.w, ay: c.y + c.h },
        { name: 'ne', x: (c.x + c.w) * s, y: c.y * s, ax: c.x, ay: c.y + c.h },
        { name: 'sw', x: c.x * s, y: (c.y + c.h) * s, ax: c.x + c.w, ay: c.y },
        { name: 'se', x: (c.x + c.w) * s, y: (c.y + c.h) * s, ax: c.x, ay: c.y }
      ];
      var found = null;
      for (var i = 0; i < corners.length; i++) {
        if (Math.hypot(p.dx - corners[i].x, p.dy - corners[i].y) <= hit) { found = corners[i]; break; }
      }
      if (found) state.drag = { mode: 'resize', ax: found.ax, ay: found.ay };
      else if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
        state.drag = { mode: 'move', sx: p.x, sy: p.y, ox: c.x, oy: c.y };
      } else {
        state.drag = { mode: 'resize', ax: p.x, ay: p.y };
        state.crop = normRect(p.x, p.y, p.x, p.y, ratioValue());
      }
      e.preventDefault();
    } else {
      pushHistory();
      state.stroke = { last: p, painted: false };
      paintAt(p.x, p.y);
      state.stroke.painted = true;
      e.preventDefault();
    }
  });

  overlay.addEventListener('pointermove', function (e) {
    if (!state.loaded) return;
    var p = pointerBase(e);
    if (state.tool === 'crop' && state.drag) {
      var d = state.drag, ar = ratioValue();
      if (d.mode === 'move') {
        var nx = clamp(d.ox + (p.x - d.sx), 0, base.width - state.crop.w);
        var ny = clamp(d.oy + (p.y - d.sy), 0, base.height - state.crop.h);
        state.crop = { x: Math.round(nx), y: Math.round(ny), w: state.crop.w, h: state.crop.h };
      } else {
        state.crop = normRect(d.ax, d.ay, p.x, p.y, ar);
      }
      drawOverlay();
      updateInfo();
    } else if (state.tool !== 'crop' && state.stroke) {
      var last = state.stroke.last;
      var dist = Math.hypot(p.x - last.x, p.y - last.y);
      var r = brushRadiusBase();
      var step = Math.max(1, r / 2);
      var n = Math.max(1, Math.ceil(dist / step));
      for (var i = 1; i <= n; i++) {
        paintAt(last.x + (p.x - last.x) * i / n, last.y + (p.y - last.y) * i / n);
      }
      state.stroke.last = p;
      draw();
      e.preventDefault();
    }
  });

  function endPointer() {
    if (state.tool === 'crop' && state.drag) {
      state.drag = null;
      var c = state.crop;
      if (c.w < 4 || c.h < 4) state.crop = fullCrop();
      drawOverlay();
      updateInfo();
    } else if (state.tool !== 'crop' && state.stroke) {
      if (state.stroke.painted) state.ops++;
      state.stroke = null;
      draw();
    }
  }
  overlay.addEventListener('pointerup', endPointer);
  overlay.addEventListener('pointercancel', endPointer);

  /* ---------- painting ---------- */
  function brushRadiusBase() { return Math.max(2, state.brush / dispScale); }

  function paintAt(cx, cy) {
    var r = brushRadiusBase();
    if (state.tool === 'mosaic') mosaicAt(cx, cy, r);
    else blurAt(cx, cy, r);
  }

  function mosaicAt(cx, cy, r) {
    var W = base.width, H = base.height;
    var x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r));
    var x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r));
    var w = x1 - x0, h = y1 - y0;
    if (w < 2 || h < 2) return;
    var img = bctx.getImageData(x0, y0, w, h);
    var data = img.data;
    var block = Math.max(3, Math.round(r / 3));
    for (var by = 0; by < h; by += block) {
      for (var bx = 0; bx < w; bx += block) {
        var rs = 0, gs = 0, bs = 0, n = 0;
        var ey = Math.min(h, by + block), ex = Math.min(w, bx + block);
        for (var y = by; y < ey; y++) {
          for (var x = bx; x < ex; x++) {
            var i = (y * w + x) * 4;
            rs += data[i]; gs += data[i + 1]; bs += data[i + 2]; n++;
          }
        }
        var R = rs / n, G = gs / n, B = bs / n;
        for (var y2 = by; y2 < ey; y2++) {
          for (var x2 = bx; x2 < ex; x2++) {
            var j = (y2 * w + x2) * 4;
            data[j] = R; data[j + 1] = G; data[j + 2] = B;
          }
        }
      }
    }
    bctx.putImageData(img, x0, y0);
  }

  function blurAt(cx, cy, r) {
    var W = base.width, H = base.height;
    var x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r));
    var x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r));
    var w = x1 - x0, h = y1 - y0;
    if (w < 2 || h < 2) return;
    var tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    tmp.getContext('2d').drawImage(base, x0, y0, w, h, 0, 0, w, h);
    bctx.save();
    bctx.beginPath(); bctx.arc(cx, cy, r, 0, Math.PI * 2); bctx.clip();
    bctx.filter = 'blur(' + Math.max(2, Math.round(r / 2)) + 'px)';
    bctx.drawImage(tmp, x0, y0);
    bctx.filter = 'none';
    bctx.restore();
  }

  /* ---------- operations ---------- */
  function applyCrop() {
    if (!state.loaded) return;
    var c = state.crop;
    var x0 = clamp(Math.round(c.x), 0, base.width - 1), y0 = clamp(Math.round(c.y), 0, base.height - 1);
    var w = clamp(Math.round(c.w), 1, base.width - x0), h = clamp(Math.round(c.h), 1, base.height - y0);
    if (w === base.width && h === base.height && x0 === 0 && y0 === 0) { toast('자르기 영역이 전체 이미지와 같습니다'); return; }
    if (w < 8 || h < 8) { toast('자르기 영역이 너무 작습니다'); return; }
    pushHistory();
    var c2 = document.createElement('canvas');
    c2.width = w; c2.height = h;
    c2.getContext('2d').drawImage(base, x0, y0, w, h, 0, 0, w, h);
    replaceBase(c2);
    state.ops++;
    layout(); draw();
    toast('잘라냈습니다 (' + w + '×' + h + ')');
  }

  function rotate(dir) {
    if (!state.loaded) return;
    pushHistory();
    var c2 = document.createElement('canvas');
    c2.width = base.height; c2.height = base.width;
    var x = c2.getContext('2d');
    x.translate(c2.width / 2, c2.height / 2);
    x.rotate(dir * Math.PI / 2);
    x.drawImage(base, -base.width / 2, -base.height / 2);
    replaceBase(c2);
    state.ops++;
    layout(); draw();
  }

  function flip(h) {
    if (!state.loaded) return;
    pushHistory();
    var c2 = document.createElement('canvas');
    c2.width = base.width; c2.height = base.height;
    var x = c2.getContext('2d');
    if (h) { x.translate(c2.width, 0); x.scale(-1, 1); }
    else { x.translate(0, c2.height); x.scale(1, -1); }
    x.drawImage(base, 0, 0);
    replaceBase(c2);
    state.ops++;
    draw();
  }

  function undo() {
    if (!state.history.length) return;
    var prev = state.history.pop();
    replaceBase(prev);
    state.ops = Math.max(0, state.ops - 1);
    $('#undo').disabled = state.history.length === 0;
    layout(); draw();
    toast('되돌렸습니다');
  }

  function addText() {
    if (!state.loaded) return;
    var t = $('#wmText').value.trim();
    if (!t) { toast('넣을 텍스트를 입력하세요'); $('#wmText').focus(); return; }
    pushHistory();
    var size = Number($('#wmSize').value);
    var color = QT.radioValue('wmColor') === 'black' ? '#111827' : '#ffffff';
    var px = Math.max(10, Math.round(size * Math.max(1, base.width / 1000)));
    bctx.save();
    bctx.font = '700 ' + px + 'px -apple-system, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';
    bctx.textBaseline = 'bottom';
    bctx.textAlign = 'left';
    var tw = bctx.measureText(t).width;
    var pad = Math.round(px * 0.55);
    var pos = $('#wmPos').value;
    var x, y;
    if (pos === 'br') { x = base.width - tw - pad; y = base.height - pad; }
    else if (pos === 'bl') { x = pad; y = base.height - pad; }
    else if (pos === 'center') { x = (base.width - tw) / 2; y = (base.height + px * 0.72) / 2; }
    else if (pos === 'tr') { x = base.width - tw - pad; y = pad + px; }
    else { x = pad; y = pad + px; }
    bctx.lineJoin = 'round';
    bctx.lineWidth = Math.max(2, px * 0.13);
    bctx.strokeStyle = color === '#ffffff' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.75)';
    bctx.strokeText(t, x, y);
    bctx.fillStyle = color;
    bctx.fillText(t, x, y);
    bctx.restore();
    state.ops++;
    draw();
    toast('텍스트를 넣었습니다');
  }

  function ext() { return state.fmt === 'image/png' ? 'png' : (state.fmt === 'image/jpeg' ? 'jpg' : 'webp'); }

  function download() {
    if (!state.loaded) return;
    var out = document.createElement('canvas');
    out.width = base.width; out.height = base.height;
    var c = out.getContext('2d');
    if (state.fmt === 'image/jpeg') { c.fillStyle = '#ffffff'; c.fillRect(0, 0, out.width, out.height); }
    c.filter = adjFilter();
    c.drawImage(base, 0, 0);
    c.filter = 'none';
    var q = state.q / 100;
    out.toBlob(function (blob) {
      if (!blob) { toast('저장에 실패했습니다'); return; }
      var name = state.name + '-edited.' + ext();
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      $('#outInfo').textContent = name + ' · ' + base.width + '×' + base.height + ' · ' + fmtBytes(blob.size);
      toast('다운로드 시작: ' + name);
    }, state.fmt, q);
  }

  /* ---------- events ---------- */
  $('#file').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) loadFile(e.target.files[0]);
  });
  var dz = $('#dropzone');
  ['dragenter', 'dragover'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); });
  });
  dz.addEventListener('drop', function (e) {
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });

  $$('input[name="tool"]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.tool = r.value;
      draw();
    });
  });
  $$('input[name="ratio"]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.ratio = r.value;
      fitRatio(r.value);
      draw();
    });
  });
  $('#brushSize').addEventListener('input', function (e) { state.brush = Number(e.target.value); $('#vBrush').textContent = state.brush; });

  $('#cropApply').addEventListener('click', applyCrop);
  $('#cropReset').addEventListener('click', function () {
    if (!state.loaded) return;
    state.ratio = 'free';
    var fr = document.querySelector('input[name="ratio"][value="free"]');
    if (fr) fr.checked = true;
    state.crop = fullCrop();
    draw();
  });
  $('#rotL').addEventListener('click', function () { rotate(-1); });
  $('#rotR').addEventListener('click', function () { rotate(1); });
  $('#flipH').addEventListener('click', function () { flip(true); });
  $('#flipV').addEventListener('click', function () { flip(false); });
  $('#undo').addEventListener('click', undo);
  $('#resetAll').addEventListener('click', function () {
    if (!state.loaded) return;
    resetFromOriginal(); layout(); draw(); toast('원본으로 되돌렸습니다');
  });

  $('#bright').addEventListener('input', function (e) { state.adj.b = Number(e.target.value); $('#vBright').textContent = state.adj.b + '%'; draw(); });
  $('#contrast').addEventListener('input', function (e) { state.adj.c = Number(e.target.value); $('#vContrast').textContent = state.adj.c + '%'; draw(); });
  $('#sat').addEventListener('input', function (e) { state.adj.s = Number(e.target.value); $('#vSat').textContent = state.adj.s + '%'; draw(); });
  $('#resetAdj').addEventListener('click', function () {
    state.adj = { b: 100, c: 100, s: 100 };
    $('#bright').value = 100; $('#contrast').value = 100; $('#sat').value = 100;
    $('#vBright').textContent = '100%'; $('#vContrast').textContent = '100%'; $('#vSat').textContent = '100%';
    draw();
  });

  $('#wmSize').addEventListener('input', function (e) { $('#vWmSize').textContent = e.target.value; });
  $('#wmAdd').addEventListener('click', addText);

  $$('input[name="fmt"]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.fmt = r.value;
      draw();
    });
  });
  $('#quality').addEventListener('input', function (e) {
    state.q = Number(e.target.value);
    $('#vQuality').textContent = state.q;
    $('#outQuality').textContent = state.q + '%';
    updateInfo();
  });
  $('#download').addEventListener('click', download);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (!state.loaded) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { layout(); draw(); }, 120);
  });

  enableUI(false);
})();
