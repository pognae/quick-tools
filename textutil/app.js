/* 글자수·바이트·텍스트 정리기 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, fmtInt = QT.fmtInt, copy = QT.copy;

  var ta = $('#text');
  var undoStack = [];

  function chars(s) { return Array.from(s).length; }

  function euckrCount(s) {
    var bytes = 0, bad = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.codePointAt(i);
      if (c > 0xFFFF) i++; // surrogate pair
      if (c < 0x80) bytes += 1;
      else if ((c >= 0xAC00 && c <= 0xD7A3) || (c >= 0x3130 && c <= 0x318F) || (c >= 0x4E00 && c <= 0x9FFF) ||
        (c >= 0xFF00 && c <= 0xFFEF) || (c >= 0x3000 && c <= 0x30FF) || (c >= 0x2000 && c <= 0x206F)) bytes += 2;
      else bad++;
    }
    return { bytes: bytes, bad: bad };
  }

  function update() {
    var s = ta.value;
    var noSpace = s.replace(/\s/g, '');
    var words = s.trim() === '' ? 0 : s.trim().split(/\s+/).length;
    var lines = s === '' ? 0 : s.split(/\r?\n/).length;
    var contentLines = s === '' ? 0 : s.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).length;
    var utf8 = new TextEncoder().encode(s).length;
    var ek = euckrCount(s);

    $('#outChars').innerHTML = fmtInt(chars(s)) + '<small>자</small>';
    $('#outCharsNoSpace').innerHTML = fmtInt(chars(noSpace)) + '<small>자</small>';
    $('#outUtf8').innerHTML = fmtInt(utf8) + '<small>B</small>';
    $('#outEuckr').innerHTML = fmtInt(ek.bytes) + '<small>B</small>';
    $('#outWords').innerHTML = fmtInt(words) + '<small>개</small>';
    $('#outLines').innerHTML = fmtInt(lines) + '<small>줄</small>';
    $('#outLinesContent').textContent = fmtInt(contentLines);
    $('#outEuckrBad').textContent = fmtInt(ek.bad) + '자';
  }

  function pushUndo() {
    undoStack.push(ta.value);
    if (undoStack.length > 20) undoStack.shift();
    $('#undoClean').disabled = false;
  }

  var OPS = {
    blank: function (s) {
      return s.split('\n').filter(function (l) { return l.trim() !== ''; }).join('\n');
    },
    dup: function (s) {
      var seen = {};
      return s.split('\n').filter(function (l) {
        var key = l.trim();
        if (key === '') return true;
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      }).join('\n');
    },
    trim: function (s) {
      return s.split('\n').map(function (l) { return l.trim(); }).join('\n').trim();
    },
    newline: function (s) {
      return s.replace(/\r?\n+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    },
    spaces: function (s) {
      return s.split('\n').map(function (l) { return l.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/, ''); }).join('\n');
    },
    quotes: function (s) {
      return s.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/[「」『』]/g, '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '');
    },
    numbering: function (s) {
      return s.split('\n').map(function (l) {
        return l.replace(/^\s*(\d{1,2}[.)]\s*|[①-⑩]\s*|[•·*]\s+|[-–—]\s+|\(\d{1,2}\)\s*)/, '');
      }).join('\n');
    }
  };
  var OP_NAME = {
    blank: '빈 줄 제거', dup: '중복 줄 제거', trim: '앞뒤 공백 정리', newline: '줄바꿈 제거',
    spaces: '연속 공백 정리', quotes: '따옴표 정리', numbering: '번호·기호 제거'
  };

  $$('[data-clean]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-clean');
      var before = ta.value;
      var after = OPS[key](before);
      if (after === before) {
        $('#cleanMsg').textContent = OP_NAME[key] + ': 정리할 내용이 없습니다.';
        return;
      }
      pushUndo();
      ta.value = after;
      update();
      var bLines = before.split('\n').length, aLines = after.split('\n').length;
      $('#cleanMsg').textContent = OP_NAME[key] + ' 적용 · ' + fmtInt(chars(before)) + '자 → ' + fmtInt(chars(after)) + '자, ' + bLines + '줄 → ' + aLines + '줄';
    });
  });

  $('#undoClean').addEventListener('click', function () {
    if (!undoStack.length) return;
    ta.value = undoStack.pop();
    $('#undoClean').disabled = undoStack.length === 0;
    update();
    $('#cleanMsg').textContent = '되돌렸습니다.';
  });

  $('#copyText').addEventListener('click', function () {
    copy(ta.value, '텍스트를 복사했습니다 (' + fmtInt(chars(ta.value)) + '자)');
  });

  $('#clearText').addEventListener('click', function () {
    if (ta.value === '') return;
    pushUndo();
    ta.value = '';
    update();
    $('#cleanMsg').textContent = '텍스트를 지웠습니다. 되돌리기로 복구할 수 있습니다.';
  });

  ta.addEventListener('input', function () {
    update();
    $('#cleanMsg').textContent = '';
  });

  update();
})();
