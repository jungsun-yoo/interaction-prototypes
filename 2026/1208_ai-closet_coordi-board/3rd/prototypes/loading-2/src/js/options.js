/* ════════════════════════════════════════════════════
   options.js — 인덱스 옵션 카드 연결 (프로토타입 확인용, 실서비스에 옮기지 않음)
   인덱스 CONFIG items[recommend].options 가 이 화면 옵션 (공통 틀 방식: common.js protoOptions)
   - 버튼 (window 'proto-action', e.detail.id): complete 로딩 완료 · restart 로딩 화면으로
     · 로딩 완료: 분석 중이면 추천 완료로, 다른 추천 중이면 새 아이템으로 교체
   - 상태 (protoOptions.report → 카드 '상태' 줄): 분석 중 · 추천 완료 · 다른 추천 중
     → 인덱스가 보고 버튼을 흐리게 (추천 완료엔 [로딩 완료], 분석 중엔 [로딩 화면으로])
   폰(QR)도 버튼 신호를 받음 (proto_server.py /api/action). 상태 줄은 인덱스 안에서만
   ════════════════════════════════════════════════════ */
(function () {
    var flow = window.recommendFlow;   /* index.js */
    var root = document.documentElement;

    /* 인덱스 안: 인덱스 카드의 버튼을 쓰므로 화면 안 [로딩 완료] 버튼 숨김 (layout.css :root[data-in-index]) */
    if (window.parent !== window) root.setAttribute('data-in-index', '');

    /* 버튼 */
    window.addEventListener('proto-action', function (e) {
        var id = e.detail && e.detail.id;
        if (id === 'complete') flow.complete();
        else if (id === 'restart') flow.replay();
    });

    /* 상태: Screen 클래스(is-complete · is-item-loading)가 바뀔 때마다 알림 (보드 [다른 추천]을 눌러도) */
    var last = '';
    function report() {
        var state = flow.state();
        if (state === last) return;
        last = state;
        if (window.protoOptions && protoOptions.report) protoOptions.report({ 'recommend-state': state });
    }
    new MutationObserver(report).observe(flow.screen, { attributes: true, attributeFilter: ['class'] });
    report();
    /* 인덱스가 프레임을 다 불러온 뒤 상태 표시를 처음 값(분석 중)으로 되돌리고 옵션을 다시 보냄 →
       그 전에 이미 추천 완료가 됐으면(재생바로 보기 켜짐 등) 알림이 묻혀 버튼이 거꾸로 됨. 옵션을 받을 때마다 지금 상태를 다시 알림 */
    window.addEventListener('proto-options', function () { last = ''; report(); });

    /* 점 간격 · 점 최대 크기(--opt-dot-gap · --opt-dot-max)는 CSS 변수로 바로 들어감 → 재생바로 멈춰 보는 중이면 아래 syncWave 가 다시 그림
       파형 재생바 (Type 2): 'wave-scrub' 켜면 자동 재생 대신 'wave-time'(파형 전체의 %) 장면에 멈춤 · 드래그하면 바로 그 장면
       재생 위치 0% = 로딩 화면(분석 중) · 0% 를 넘기면 추천 완료로 넘김 (파형 · 아이템 등장은 완료 화면에서만) — Type 1 과 같음 */
    function syncWave() {
        if (!window.boardWave) return;
        var on = protoOptions.get('wave-scrub') === 'on';
        var time = +(protoOptions.get('wave-time') || 0);
        if (on && time <= 0 && flow.state() === '추천 완료') flow.replay();
        else if (on && time > 0 && flow.state() === '분석 중') flow.complete();
        window.boardWave.scrub(on ? time / 100 : null);   /* 재생 위치 % → 0~1 */
    }
    window.addEventListener('proto-options', syncWave);
    syncWave();
})();
