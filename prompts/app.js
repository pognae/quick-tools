/* 초간단 AI 프롬프트 복붙 허브 — 직장인 실무 템플릿 27종 */
(function () {
  'use strict';
  var $ = QT.$, $$ = QT.$$, copy = QT.copy, toast = QT.toast;

  var CATS = [
    { key: 'report', label: '보고·요약' },
    { key: 'mail', label: '메일·메신저' },
    { key: 'meeting', label: '회의·업무' },
    { key: 'excel', label: '엑셀·자료' },
    { key: 'career', label: '커리어·이직' },
    { key: 'review', label: '계약·검토' },
    { key: 'life', label: '생활·안내' }
  ];
  var CAT_LABEL = {};
  CATS.forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  var TEMPLATES = [
    /* ---------- 보고·요약 ---------- */
    {
      id: 'three-lines', cat: 'report', title: '보고서 3줄 요약',
      desc: '긴 내용을 상사 보고용 결론·근거·요청 3줄로 압축',
      tags: '보고 요약 상사 결론 3줄',
      body: '아래 내용을 직장 상사에게 보고하는 3줄 요약으로 정리해 주세요. ①결론 ②근거·숫자 ③요청·다음 단계 순서로, 각 줄은 한 문장으로 쓰세요. 과장이나 추측은 넣지 말고, 원문에 없는 내용은 덧붙이지 마세요.\n\n[원문 또는 상황]'
    },
    {
      id: 'weekly-report', cat: 'report', title: '주간 업무 보고 초안',
      desc: '한 주 업무를 4개 항목 주간 보고서로 정리',
      tags: '주간보고 업무보고 보고서 초안 불릿',
      body: '아래 이번 주 업무 내용을 주간 보고서로 정리해 주세요. ①이번 주 완료한 일 ②진행 중인 일(진척률 포함) ③문제·리스크 ④다음 주 계획 — 4개 제목으로 나누고 각 항목은 불릿 3개 이내로 짧게 쓰세요. 결정이 필요한 사항은 맨 앞에 표시해 주세요.\n\n[이번 주 업무 내용]'
    },
    {
      id: 'compare-summary', cat: 'report', title: '뉴스·자료 비교 요약',
      desc: '두 자료를 같은 기준으로 표로 비교하고 내 상황에 맞는 쪽 추천',
      tags: '비교 요약 뉴스 자료 표 장단점',
      body: '아래 자료들을 같은 기준으로 비교해 표로 정리해 주세요. 비교 기준: [비교 기준 1], [비교 기준 2], [비교 기준 3]. 마지막에 공통점 2가지와 차이점 3가지를 정리하고, [내 상황]에 더 맞는 쪽을 근거와 함께 알려 주세요. 각 자료에 없는 내용은 추측하지 말고 "자료 없음"으로 표시하세요.\n\n자료 A: [자료 A]\n자료 B: [자료 B]'
    },
    {
      id: 'numbers-read', cat: 'report', title: '숫자·표 해석',
      desc: '표나 지표에서 눈에 띄는 변화와 원인, 추가 확인 항목 뽑기',
      tags: '숫자 표 지표 분석 해석 데이터',
      body: '아래 숫자(표)를 읽고 ①가장 눈에 띄는 변화 3가지 ②그 원인으로 추정되는 요인 ③추가로 확인해야 할 데이터를 정리해 주세요. 숫자는 표에 있는 값을 그대로 인용하고, 추측은 "추정"이라고 표시해 주세요.\n\n[표 또는 숫자]'
    },

    /* ---------- 메일·메신저 ---------- */
    {
      id: 'refuse-mail', cat: 'mail', title: '정중한 거절 메일',
      desc: '관계를 지키면서 요청을 분명히 거절하는 메일',
      tags: '거절 메일 정중 업무 요청 불가',
      body: '아래 요청을 정중하게 거절하는 업무 메일을 써 주세요. 상대: [상대방], 거절할 요청: [요청 내용], 사유: [거절 사유 — 구체적으로 쓰기 어려우면 "일정상 어렵다"로]. 인사 → 감사 → 거절 → 대안 제시 → 마무리 순서, 250자 내외. 과하게 사과하지 말고 거절은 첫 문단에 분명히 쓰세요.'
    },
    {
      id: 'apology-mail', cat: 'mail', title: '사과·재발 방지 메일',
      desc: '실수 사실을 인정하고 조치와 재발 방지를 알리는 메일',
      tags: '사과 메일 실수 재발방지 고객 협력사',
      body: '아래 실수에 대해 사과하고 재발 방지 방안을 알리는 메일을 써 주세요. 대상: [고객/상사/협력사], 실수 내용: [무슨 일], 현재 조치: [조치 내용]. 변명은 넣지 말고 사실 → 사과 → 원인 → 재발 방지 → 후속 연락 순서로 300자 내외로 쓰세요.'
    },
    {
      id: 'schedule-mail', cat: 'mail', title: '일정 조율 메일',
      desc: '가능한 시간 선택지를 번호로 제시하는 미팅 조율 메일',
      tags: '일정 조율 미팅 약속 메일 시간',
      body: '아래 미팅 일정을 조율하는 메일을 써 주세요. 상대: [상대방], 안건: [안건], 내 가능 시간: [가능한 날짜·시간 2~3개], 소요 시간: [예: 30분]. 상대가 고를 수 있게 선택지를 번호로 제시하고, 확정되었을 때 보낼 회신 예시와 불가능할 때의 대안 문구도 함께 주세요.'
    },
    {
      id: 'eng-email', cat: 'mail', title: '영문 이메일 다듬기',
      desc: '한국어 메일을 자연스러운 비즈니스 영어로 번역·교정',
      tags: '영어 영문 이메일 번역 비즈니스 교정',
      body: '아래 한국어 이메일을 자연스러운 비즈니스 영어로 번역·다듬어 주세요. 수신자: [영문 이름/직함], 목적: [용건]. 제목 후보 3개와 본문을 주고, 정중하지만 과하지 않은 표현(Best regards 등)으로 쓰세요. 원문에 없는 내용은 추가하지 말고, 어색한 부분이 있으면 짧게 설명해 주세요.\n\n[한국어 이메일]'
    },

    /* ---------- 회의·업무 ---------- */
    {
      id: 'meeting-notes', cat: 'meeting', title: '회의록·액션아이템 정리',
      desc: '회의 메모를 결론·결정·담당자 표·다음 안건으로 정리',
      tags: '회의록 액션아이템 담당자 마감 결정 회의',
      body: '아래 회의 내용을 회의록으로 정리해 주세요. 형식: ①한 줄 결론 ②결정된 사항 ③액션아이템 표(담당자·할 일·마감일) ④다음 회의 안건. 결정되지 않은 것은 "보류"로 표시하고, 담당자나 날짜가 없는 항목은 "미정"으로 남겨 주세요.\n\n[회의 메모 또는 녹취 요약]'
    },
    {
      id: 'ppt-outline', cat: 'meeting', title: 'PPT 목차·슬라이드 구성',
      desc: '발표 시간과 청중에 맞춘 슬라이드별 제목·핵심 메시지·자료 제안',
      tags: 'PPT 발표 목차 슬라이드 프레젠테이션',
      body: '아래 주제로 [청중]에게 [발표 시간] 동안 발표할 PPT 목차를 잡아 주세요. 표지 → 목차 → 문제 → 근거 → 해결책 → 일정 → 마무리 순서로 슬라이드별 제목과 핵심 메시지 1줄씩 쓰고, 슬라이드마다 넣을 시각자료(차트·표·이미지) 제안도 적어 주세요.\n\n주제: [발표 주제]'
    },
    {
      id: 'role-split', cat: 'meeting', title: '업무 분장·역할 정리',
      desc: '업무를 팀원별로 나누고 협업 지점·마감 순서를 표로 정리',
      tags: '업무분장 역할 팀원 배분 협업',
      body: '아래 업무를 팀원에게 나누어 맡기려 합니다. 업무 목록을 담당자별로 배분하고, 각자 해야 할 일과 협업이 필요한 지점, 마감 순서를 표로 정리해 주세요. 업무량이 몰린 사람이 있으면 알려 주고, 조정안도 1개 제안해 주세요.\n\n업무 목록: [업무 목록]\n팀원: [이름/역할]'
    },
    {
      id: 'ideas-20', cat: 'meeting', title: '아이디어 20개 뽑기',
      desc: '실현 가능·참신·비용·엉뚱으로 나눠 각각 첫 실행 단계까지',
      tags: '아이디어 브레인스토밍 기획 회의',
      body: '[주제]에 대한 아이디어를 20개 제안해 주세요. 실현 가능성이 높은 것 5개, 참신하지만 시도해 볼 만한 것 5개, 비용이 드는 것 5개, 아예 엉뚱한 것 5개로 나누고 각각 한 줄 설명과 첫 실행 단계를 붙여 주세요. 조건: [예산/인원/기간]'
    },

    /* ---------- 엑셀·자료 ---------- */
    {
      id: 'excel-formula', cat: 'excel', title: '엑셀 수식·함수 요청',
      desc: '시트 구조를 알려 주면 수식·설명·오류 해결법까지',
      tags: '엑셀 수식 함수 엑셀함수 VLOOKUP IF 오류',
      body: '엑셀에서 아래 작업을 하는 수식을 알려 주세요. 엑셀 버전: [예: Microsoft 365], 시트 구조: [열 이름과 데이터 범위], 원하는 결과: [원하는 값]. 수식 하나와 함께 왜 그렇게 되는지 한 줄 설명, 자주 나는 오류와 해결법도 알려 주세요.'
    },
    {
      id: 'data-clean', cat: 'excel', title: '데이터 정리·분류 기준',
      desc: '뒤섞인 목록의 분류 기준과 표 열 구성을 설계',
      tags: '데이터 정리 분류 표 목록 중복',
      body: '아래 데이터를 정리해야 합니다. 먼저 입력값을 어떤 기준으로 분류하면 좋을지 기준 3~5개를 제안하고, 표로 정리할 열 구성을 잡아 주세요. 중복이나 오류 가능성이 보이는 부분은 따로 표시해 주세요.\n\n[데이터 설명 또는 샘플 몇 줄]'
    },
    {
      id: 'chart-idea', cat: 'excel', title: '차트·시각화 제안',
      desc: '데이터와 보고 대상에 맞는 차트 유형과 강조 포인트',
      tags: '차트 그래프 시각화 보고서 인포그래픽',
      body: '아래 데이터를 보고서용 차트로 만들려고 합니다. 가장 적합한 차트 유형 2가지와 그 이유, 축·범례 설정, 강조할 포인트, 피해야 할 표현을 알려 주세요.\n\n데이터: [데이터 설명]\n보고 대상: [보고 대상]'
    },
    {
      id: 'survey-design', cat: 'excel', title: '설문·조사 문항 설계',
      desc: '중립적인 선택형·척도·주관식 문항 8개 구성',
      tags: '설문 조사 문항 설문조사 피드백',
      body: '[목적]을 알아보기 위한 설문 문항 8개를 만들어 주세요. 선택형 5개, 5점 척도 2개, 주관식 1개로 구성하고, 유도 질문이 되지 않도록 중립적으로 써 주세요. 응답자: [대상]. 문항마다 알기 쉽게 한 줄 설명도 붙여 주세요.'
    },

    /* ---------- 커리어·이직 ---------- */
    {
      id: 'resign-reason', cat: 'career', title: '이직 사유 다듬기',
      desc: '불평을 빼고 성장 방향과 연결해 면접용·서면용으로 정리',
      tags: '이직 사유 면접 커리어 전직 퇴사',
      body: '아래 이직 사유를 면접에서 말해도 어색하지 않게 다듬어 주세요. 전 직장에 대한 불만은 줄이고, 성장 방향과 [지원 회사/직무]와의 연결로 바꿔 주세요. 30초 분량 말하기 버전과 3줄 서면 버전을 함께 주세요.\n\n현재 이직 사유: [이직 사유]'
    },
    {
      id: 'star-answer', cat: 'career', title: '면접 답변 STAR 정리',
      desc: '경험을 상황-과제-행동-결과 구조의 1분 답변과 꼬리 질문으로',
      tags: '면접 STAR 답변 경험 자기소개',
      body: '아래 경험을 STAR(상황-과제-행동-결과) 구조로 면접 답변으로 정리해 주세요. 1분 분량으로 말했을 때 자연스럽게, 결과는 숫자로 보여 줄 수 있게 써 주세요. 꼬리 질문으로 나올 만한 것 3개와 답변 방향도 알려 주세요.\n\n경험: [경험 또는 프로젝트]\n지원 직무: [직무]'
    },
    {
      id: 'cover-letter', cat: 'career', title: '자기소개서 문단 다듬기',
      desc: '추상 표현을 구체적 행동으로 바꿔 300자 내외로 교정',
      tags: '자기소개서 자소서 첨삭 문단 교정',
      body: '아래 자기소개서 문단을 다듬어 주세요. 회사·직무: [회사/직무], 꼭 유지할 강점: [강점]. 문장은 짧게, 추상적인 표현("열정", "최선")은 구체적인 행동으로 바꾸고 300자 내외로 맞춰 주세요. 원래 내용에 없는 경험은 지어내지 마세요.\n\n[자기소개서 문단]'
    },
    {
      id: 'salary-negotiation', cat: 'career', title: '연봉 협상 메일',
      desc: '오퍼에 감사하고 근거와 함께 조건을 조율하는 메일',
      tags: '연봉 협상 오퍼 처우 메일',
      body: '연봉 협상을 위한 메일을 써 주세요. 상황: [오퍼 내용], 희망: [희망 연봉/조건], 근거: [성과·시장가]. 감사 → 관심 표현 → 근거 → 요청 → 열린 마무리 순서로 250자 내외, 상대가 거절해도 관계가 남는 톤으로 써 주세요.'
    },

    /* ---------- 계약·검토 ---------- */
    {
      id: 'contract-check', cat: 'review', title: '계약서 독소조항 체크',
      desc: '불리한 조항·모호한 조항·수정 요청 문구를 나눠 검토',
      tags: '계약서 독소조항 검토 계약 수정 조항',
      body: '아래 계약 조항을 검토해 주세요. ①일방에게 불리한 조항 ②모호해서 분쟁 소지가 있는 조항 ③삭제·수정을 요청할 만한 문구(수정안 포함)로 나누고, 각 이유를 한 줄씩 설명해 주세요. 법률 자문이 아닌 참고 검토임을 전제로, 전문가 확인이 필요한 부분을 표시해 주세요.\n\n[계약 조항]'
    },
    {
      id: 'policy-summary', cat: 'review', title: '사내 규정·공지 요약',
      desc: '변경 사항·해당 조건·해야 할 행동·마감일을 직원 관점으로',
      tags: '사내규정 공지 요약 인사 변경',
      body: '아래 사내 규정(공지)을 직원 입장에서 정리해 주세요. ①핵심 변경 사항 ②나에게 해당되는지 확인할 조건 ③해야 할 행동과 마감일 ④애매하거나 확인이 필요한 부분. 원문 문구를 함께 인용해 주세요.\n\n[규정 또는 공지 원문]'
    },
    {
      id: 'quote-compare', cat: 'review', title: '견적서·제안서 비교',
      desc: '가격·포함 범위·일정·리스크를 비교하고 추가 질문 5개 제안',
      tags: '견적 제안서 비교 발주 구매',
      body: '아래 견적서(제안서) 2~3개를 비교해 주세요. 항목별 가격·포함 범위·일정·리스크를 표로 정리하고, 총액만으로는 보이지 않는 차이와 업체에 추가로 물어볼 질문 5개를 알려 주세요.\n\n견적 A: [견적 A]\n견적 B: [견적 B]'
    },

    /* ---------- 생활·안내 ---------- */
    {
      id: 'family-notice', cat: 'life', title: '가정통신문·안내문',
      desc: '일정·준비물·유의사항을 담은 공손한 가정 안내문',
      tags: '가정통신문 안내문 학부모 가정 육아',
      body: '아래 내용으로 가정통신문(안내문)을 써 주세요. 대상: [학부모/가족], 일정: [날짜·시간], 준비물: [준비물], 유의사항: [유의사항]. 존댓말로 공손하게 300자 내외, 제목과 문의처 안내를 포함해 주세요.'
    },
    {
      id: 'group-invite', cat: 'life', title: '모임·행사 안내문',
      desc: '단체 채팅방에 바로 보낼 수 있는 일정·장소·회신 안내',
      tags: '모임 행사 안내문 단체방 카톡 초대',
      body: '아래 모임(행사) 안내문을 카카오톡 단체방에 보낼 수 있게 써 주세요. 일시: [날짜·시간], 장소: [장소], 대상: [대상], 준비물·회비: [내용], 회신 기한: [기한]. 이모지는 최소화하고 한눈에 들어오게 정리해 주세요.'
    },
    {
      id: 'travel-plan', cat: 'life', title: '여행 일정표 만들기',
      desc: '오전·오후·저녁 동선, 예약처, 비용, 우천 대안까지 표로',
      tags: '여행 일정표 동선 예약 비용 가족여행',
      body: '[도시/지역] [기간] 여행 일정을 짜 주세요. 조건: [동행/예산/이동수단]. 날짜별 오전·오후·저녁으로 나눠 이동 동선이 꼬이지 않게 짜고, 예약이 필요한 곳과 대략 비용, 우천 시 대안을 표로 정리해 주세요.'
    },
    {
      id: 'school-notice', cat: 'life', title: '학교·학원 공지문',
      desc: '행사·변경 사항을 번호 목록과 문의처로 정리한 공지문',
      tags: '학교 학원 공지문 학부모 행사 변경',
      body: '학교(학원)에서 학부모에게 보낼 공지문을 써 주세요. 내용: [행사/변경 사항], 일시: [일시], 대상: [대상], 협조 사항: [협조]. 제목 → 인사 → 본문(번호 목록) → 문의처 순서로 400자 내외로 작성해 주세요.'
    }
  ];

  var st = { q: '', cat: 'all', sel: null, values: {} };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function placeholders(body) {
    var out = [], seen = {}, m, re = /\[[^\[\]\n]+\]/g;
    while ((m = re.exec(body))) {
      if (!seen[m[0]]) { seen[m[0]] = 1; out.push(m[0]); }
    }
    return out;
  }
  function labelOf(ph) { return ph.replace(/^\[|\]$/g, ''); }

  function renderCats() {
    var counts = {};
    TEMPLATES.forEach(function (t) { counts[t.cat] = (counts[t.cat] || 0) + 1; });
    var html = '<button class="chipbtn' + (st.cat === 'all' ? ' is-active' : '') + '" type="button" data-pcat="all">전체<span class="cnt">' + TEMPLATES.length + '</span></button>';
    html += CATS.map(function (c) {
      return '<button class="chipbtn' + (st.cat === c.key ? ' is-active' : '') + '" type="button" data-pcat="' + c.key + '">' + c.label + '<span class="cnt">' + (counts[c.key] || 0) + '</span></button>';
    }).join('');
    $('#pCats').innerHTML = html;
    $$('#pCats [data-pcat]').forEach(function (b) {
      b.addEventListener('click', function () { st.cat = b.getAttribute('data-pcat'); renderCats(); apply(); });
    });
  }

  function matches(t, toks) {
    if (!toks.length) return true;
    var hay = (t.title + ' ' + t.desc + ' ' + t.tags + ' ' + CAT_LABEL[t.cat] + ' ' + t.body).toLowerCase();
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) === -1) return false;
    return true;
  }

  function apply() {
    var toks = st.q.toLowerCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    var shown = TEMPLATES.filter(function (t) {
      return (st.cat === 'all' || t.cat === st.cat) && matches(t, toks);
    });
    $('#pList').innerHTML = shown.map(function (t) {
      return '<article class="tpl-card' + (st.sel === t.id ? ' is-active' : '') + '" data-id="' + t.id + '" tabindex="0">' +
        '<div class="row" style="justify-content:space-between"><span class="badge cat">' + CAT_LABEL[t.cat] + '</span><span class="note">' + esc(t.tags.split(' ')[0]) + '</span></div>' +
        '<h3>' + esc(t.title) + '</h3>' +
        '<p>' + esc(t.desc) + '</p>' +
        '<div class="tpl-snip">' + esc(t.body).replace(/\n+/g, ' ') + '</div>' +
        '<div class="tpl-foot"><span class="go">빈칸 채우기 →</span><button class="btn sm" type="button" data-quick-copy="' + t.id + '">복사</button></div>' +
        '</article>';
    }).join('');
    $('#pEmpty').hidden = shown.length !== 0;
    $('#pCount').textContent = '프롬프트 ' + TEMPLATES.length + '종 중 ' + shown.length + '개 표시' + (st.q.trim() ? ' · 검색어 “' + st.q.trim() + '”' : '');
    $$('#pList .tpl-card').forEach(function (card) {
      var id = card.getAttribute('data-id');
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-quick-copy]')) return;
        select(id);
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); }
      });
    });
    $$('#pList [data-quick-copy]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var t = TEMPLATES.filter(function (x) { return x.id === btn.getAttribute('data-quick-copy'); })[0];
        if (!t) return;
        copy(t.body, '복사됨 — 빈칸 [ ]만 바꿔 붙여넣으세요');
      });
    });
  }

  function current() {
    return TEMPLATES.filter(function (t) { return t.id === st.sel; })[0] || null;
  }

  function compose() {
    var t = current();
    if (!t) return '';
    var text = t.body;
    placeholders(t.body).forEach(function (ph) {
      var v = (st.values[ph] || '').trim();
      if (v) {
        text = text.split(ph).join(v);
      }
    });
    return text;
  }

  function updateOut() {
    var t = current();
    $('#pOut').textContent = t ? compose() : '';
    $('#pCopy').disabled = !t;
    $('#pReset').disabled = !t;
  }

  function select(id) {
    st.sel = id;
    st.values = {};
    var t = current();
    $('#pSelTitle').textContent = t ? t.title + ' · ' + CAT_LABEL[t.cat] : '템플릿을 선택하세요.';
    var phs = t ? placeholders(t.body) : [];
    $('#pFields').innerHTML = phs.length ? phs.map(function (ph, i) {
      return '<div class="field"><label for="pf' + i + '">' + esc(labelOf(ph)) + '</label>' +
        '<input type="text" id="pf' + i + '" data-ph="' + esc(ph) + '" placeholder="' + esc(labelOf(ph)) + ' 입력" autocomplete="off"></div>';
    }).join('') : '<p class="note">이 템플릿에는 채울 빈칸이 없습니다. 그대로 복사하세요.</p>';
    $$('#pFields input[data-ph]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        st.values[inp.getAttribute('data-ph')] = inp.value;
        updateOut();
      });
    });
    $$('#pList .tpl-card').forEach(function (c) {
      c.classList.toggle('is-active', c.getAttribute('data-id') === id);
    });
    updateOut();
  }

  $('#pSearch').addEventListener('input', function (e) { st.q = e.target.value; apply(); });
  $('#pCopy').addEventListener('click', function () {
    var t = current();
    if (!t) return;
    copy(compose(), '복사 완료 — AI 대화창에 붙여넣으세요');
    var btn = $('#pCopy');
    btn.textContent = '복사됨 ✓';
    setTimeout(function () { btn.textContent = '복사'; }, 1600);
  });
  $('#pReset').addEventListener('click', function () {
    st.values = {};
    $$('#pFields input[data-ph]').forEach(function (inp) { inp.value = ''; });
    updateOut();
    toast('빈칸을 비웠습니다');
  });

  renderCats();
  apply();
  select(TEMPLATES[0].id);
})();
