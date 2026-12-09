/* ════════════════════════════════════════════════════
   options.js — 인덱스 옵션 카드 연결 (프로토타입 확인용, 실서비스에 옮기지 않음)
   인덱스 CONFIG items[recommend].options 가 이 화면 옵션 (공통 틀 방식: common.js protoOptions)
   - 버튼 (window 'proto-action', e.detail.id): retry 다시 추천 · complete 새 추천 도착 · restart 처음으로
   - 상태 (protoOptions.report → 카드 '상태' 줄): 추천 완료 · 다시 추천 중
     → 인덱스가 보고 버튼을 흐리게 (다시 추천 중엔 [다시 추천], 추천 완료엔 [새 추천 도착])
   폰(QR)도 버튼 신호를 받음 (proto_server.py /api/action). 상태 줄은 인덱스 안에서만
   ════════════════════════════════════════════════════ */
(function () {
    var flow = window.recommendFlow;   /* index.js */
    var root = document.documentElement;

    /* 인덱스 안: 인덱스 카드의 버튼을 쓰므로 화면 안 버튼 숨김 (layout.css :root[data-in-index]) */
    if (window.parent !== window) root.setAttribute('data-in-index', '');

    /* 버튼 */
    window.addEventListener('proto-action', function (e) {
        var id = e.detail && e.detail.id;
        if (id === 'retry') flow.retry();
        else if (id === 'complete') flow.complete();
        else if (id === 'restart') flow.replay();
    });

    /* 상태: Screen 클래스(is-item-loading)가 바뀔 때마다 알림 (보드 [추천]을 눌러도) */
    var last = '';
    function report() {
        var state = flow.state();
        if (state === last) return;
        last = state;
        if (window.protoOptions && protoOptions.report) protoOptions.report({ 'recommend-state': state });
    }
    new MutationObserver(report).observe(flow.screen, { attributes: true, attributeFilter: ['class'] });
    report();
    /* 인덱스가 프레임을 다 불러온 뒤 상태 표시를 처음 값으로 되돌리므로 옵션을 받을 때마다 지금 상태를 다시 알림 */
    window.addEventListener('proto-options', function () { last = ''; report(); });
})();
