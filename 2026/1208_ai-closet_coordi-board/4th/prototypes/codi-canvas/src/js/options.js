/* ════════════════════════════════════════════════════
   options.js — 인덱스 카드 연결 (프로토타입 확인용, 실서비스에 옮기지 않음)
   인덱스 CONFIG items[codi-canvas].options (공통 틀 방식: common.js protoOptions)
   - 버튼 (window 'proto-action', e.detail.id): complete 로딩 완료 · restart 로딩 화면으로 · retry 다시 추천
   - 상태 (protoOptions.report → 'recommend-state'): 분석 중 · 추천 완료 · 다시 추천 중 → 인덱스가 보고 버튼을 흐리게
   - 파형 재생바 ('wave-scrub' · 'wave-time'): 자동 재생 대신 그 장면에 멈춤 (wave.js canvasWave.scrub)
   폰(QR)도 버튼 · 재생바 신호를 받음 (proto_server.py /api/action · /api/options). 상태 줄은 인덱스 안에서만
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
        else if (id === 'retry') flow.retry();
    });

    /* PC 인덱스 안에서 캔버스 [추천]을 직접 누르면 연결된 폰도 같이 다시 추천 (인덱스가 서버 /api/action 으로 전달 · 폰 동기화 켜졌을 때만)
       인덱스 [다시 추천] 버튼은 원래 폰에도 감 · 폰에서 누른 건 폰에서만 */
    var retryButton = document.querySelector('.CodiCanvas-retry');
    if (retryButton && window.parent !== window) {
        retryButton.addEventListener('click', function () {
            try { window.parent.postMessage({ type: 'proto-forward-action', id: 'retry' }, location.origin); } catch (e) { /* 다른 출처 */ }
        });
    }

    /* 상태: Screen 클래스(is-complete · is-item-loading)가 바뀔 때마다 알림 (캔버스 [추천]을 눌러도) */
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

    /* 파형 재생바: 'wave-scrub' 켜면 자동 재생 대신 'wave-time'(파형 전체의 %) 장면에 멈춤 · 드래그하면 바로 그 장면
       재생 위치 0% = 로딩 화면(분석 중) · 0% 를 넘기면 추천 완료로 넘김 (파형 · 아이템 등장은 완료 화면에서만) */
    /* 폰(QR)도 PC 재생바를 따라감: 켜기 · 재생 위치를 바꾸면 폰도 같은 장면
       단, 폰에서 화면 안 [로딩 완료 / 로딩 화면으로]를 직접 누르면 그 폰만 재생바를 잠시 놓고 실제 시간으로 재생 (localFree)
       → PC 에서 재생바 값(켜기 · 위치)을 다시 바꾸면 그때부터 다시 따라감 (전엔 재생바가 켜진 채라 폰 화면이 멈춰 보였음) */
    var localFree = false;
    var lastScrubKey = '';
    function scrubKey() { return protoOptions.get('wave-scrub') + '|' + protoOptions.get('wave-time'); }
    function syncWave() {
        if (!window.canvasWave) return;
        var key = scrubKey();
        if (key !== lastScrubKey) { lastScrubKey = key; localFree = false; }   /* PC 가 재생바 값을 바꿈 → 다시 따라감 */
        var on = !localFree && protoOptions.get('wave-scrub') === 'on';
        var time = +(protoOptions.get('wave-time') || 0);
        if (on && time <= 0 && flow.state() === '추천 완료') flow.replay();
        else if (on && time > 0 && flow.state() === '분석 중') flow.complete();
        window.canvasWave.scrub(on ? time / 100 : null);   /* 재생 위치 % → 0~1 */
    }
    window.addEventListener('proto-options', syncWave);
    syncWave();

    /* 화면 안 확인용 버튼(폰에서만 보임) — index.js 의 처리보다 먼저(캡처) 재생바를 풀어서, 로딩 완료 · 로딩 화면이 실제 시간으로 재생되게 */
    var completionControl = document.querySelector('.CompletionControl');
    document.addEventListener('click', function (e) {
        if (!completionControl || !completionControl.contains(e.target)) return;
        if (localFree || protoOptions.get('wave-scrub') !== 'on') return;
        localFree = true;
        if (window.canvasWave) window.canvasWave.scrub(null);
    }, true);
})();
