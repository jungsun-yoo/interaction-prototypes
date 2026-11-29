/* ════════════════════════════════════════════════════
   options.js — 인덱스 옵션 카드 연결 (프로토타입 확인용, 실서비스에 옮기지 않음)
   인덱스 CONFIG items[img-generation].options (공통 틀 방식: common.js protoOptions)
   - 버튼 (window 'proto-action', e.detail.id): complete 로딩 완료(바로 완료) · restart 다시 재생
   - 상태 (protoOptions.report → 카드 '상태', 카드엔 숨김): 생성 중 · 생성 완료 → 인덱스가 보고 버튼을 흐리게
   폰(QR)도 버튼 신호를 받음 (proto_server.py /api/action)
   ════════════════════════════════════════════════════ */
(function () {
    var flow = window.imageGeneration;   /* index.js */

    window.addEventListener('proto-action', function (e) {
        var id = e.detail && e.detail.id;
        if (id === 'complete') flow.complete();
        else if (id === 'restart') flow.replay();
    });

    var state = '생성 중';
    function report() {
        if (window.protoOptions && protoOptions.report) protoOptions.report({ 'generation-state': state });
    }
    document.addEventListener('generation:state', function (e) {
        state = e.detail.state === 'done' ? '생성 완료' : '생성 중';
        report();
    });
    report();
})();
