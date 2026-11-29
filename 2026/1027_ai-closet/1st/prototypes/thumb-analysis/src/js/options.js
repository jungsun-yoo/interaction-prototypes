/* ════════════════════════════════════════════════════
   options.js — 인덱스 옵션 카드 연결 (프로토타입 확인용, 실서비스에 옮기지 않음)
   인덱스 CONFIG items[thumb].options 가 이 화면 옵션 (공통 틀 방식: common.js protoOptions)
   - 로딩만 보기 (loading-only: on | off): 켜면 자동 완료 없이 로딩 화면만 계속
   - 분석 시간 (analysis-time: 1~10, 초): 이 시간이 지나면 자동으로 로딩 완료
     → 두 값이 바뀌면 로딩부터 다시 (window 'proto-options' 이벤트 + protoOptions.get)
   - 버튼 (window 'proto-action', e.detail.id): complete 로딩 완료 · restart 다시 재생
   - 상태 (protoOptions.report → 카드 '상태' 줄): 분석 중 · 분석 완료 → 인덱스가 보고 버튼을 흐리게 (분석 중엔 [다시 재생], 완료 후엔 [로딩 완료])
   폰(QR)도 같은 길로 받음: 주소 ?opt- 값 · 서버 실시간 옵션 · 버튼 신호 (proto_server.py)
   ════════════════════════════════════════════════════ */
(function () {
    var api = window.thumbAnalysis;   /* index.js */
    var root = document.documentElement;
    var DEFAULT_TIME = 4;             /* 분석 시간 기본값 (초) — 인덱스 CONFIG 와 layout.css --analysis-loading-duration 과 같게 */
    var TIME_MIN = 1;
    var TIME_MAX = 10;

    /* 인덱스 안: 인덱스 카드의 [로딩 완료]·[다시 재생]을 쓰므로 화면 안 버튼 숨김 (layout.css :root[data-in-index]) */
    if (window.parent !== window) root.setAttribute('data-in-index', '');

    function get(id) { return window.protoOptions && protoOptions.get ? protoOptions.get(id) : root.getAttribute('data-' + id); }
    function loadingOnly() { return get('loading-only') === 'on'; }
    function analysisSec() {
        var n = parseFloat(get('analysis-time'));
        return isFinite(n) ? Math.min(TIME_MAX, Math.max(TIME_MIN, n)) : DEFAULT_TIME;
    }

    /* 지금 값을 화면에 넣음: 분석 시간은 index.js 가 읽는 CSS 변수로 */
    function apply() {
        root.style.setProperty('--analysis-loading-duration', analysisSec() + 's');
        api.setLoadingOnly(loadingOnly());
    }

    /* 옵션 값이 바뀌면 로딩부터 다시 (같은 값이면 그대로) */
    var last = loadingOnly() + '|' + analysisSec();
    window.addEventListener('proto-options', function () {
        var now = loadingOnly() + '|' + analysisSec();
        if (now === last) return;
        last = now;
        apply();
        api.replay();
    });

    /* 버튼 */
    window.addEventListener('proto-action', function (e) {
        var id = e.detail && e.detail.id;
        if (id === 'complete') api.complete();
        else if (id === 'restart') api.replay();
    });

    /* 상태: index.js 가 알려 주는 loading · done (자동 완료 포함) → 인덱스 카드 '상태' 줄 */
    var state = '분석 중';
    function report() {
        if (window.protoOptions && protoOptions.report) protoOptions.report({ 'analysis-state': state });
    }
    document.addEventListener('analysis:state', function (e) {
        state = e.detail.state === 'done' ? '분석 완료' : '분석 중';
        report();
    });

    apply();
    report();
})();
