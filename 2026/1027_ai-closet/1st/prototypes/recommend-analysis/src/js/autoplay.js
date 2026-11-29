/* ════════════════════════════════════════════════════
   autoplay.js — 아이템 추천 영역 로딩 FLOW 자동 재생 시나리오 (프로토타입 확인용, 실서비스에 옮기지 않음)
   엔진: ../src/common/autoplay.js (공통 · 회색 원 이동 → 누름 → 실제 탭)
   - 사람이 누르는 것(보드 [다른 추천])만 회색 원이 누름
   - 시스템이 하는 것(추천 결과 도착)은 원 없이 시간이 지나면 진행 → recommendFlow.complete() (옵션 카드 [로딩 완료]와 같은 함수)
   흐름 (약 16초)
     분석 중 3초 → 추천 완료 (타이핑 끝까지 4.5초) → [다른 추천] 탭 → 다른 추천 중 3초 → 새 아이템 교체 (타이핑 끝까지 4.5초)
   ════════════════════════════════════════════════════ */
(function () {
    var flow = window.recommendFlow;   /* index.js */

    var ANALYSIS = 3;        /* 분석 중 보여 주는 시간 (초, 화면이 보인 순간부터) */
    var FIRST_VIEW = 0.8;    /* 인덱스가 시나리오 전에 첫 화면을 보여 주는 시간 (엔진 · 인덱스 공통) → 분석 중 3초에서 뺌 */
    var RESULT_VIEW = 4.5;   /* 추천 완료 뒤 보여 주는 시간: 아이템 등장 + 추천글 타이핑 끝까지 */
    var RETRY_LOADING = 3;   /* 다른 추천 중 (쉬머) 보여 주는 시간 */
    var SWAP_VIEW = 4.5;     /* 교체 뒤 보여 주는 시간: 사선 마스크 + 새 추천글 타이핑 끝까지 */

    protoAutoplay.scenario(function (play) {
        return play.wait(ANALYSIS - FIRST_VIEW)
            .then(function () { flow.complete(); })                      /* 추천 결과 도착 */
            .then(function () { return play.wait(RESULT_VIEW); })
            .then(function () { return play.tap('.BoardRetry'); })        /* 사람: [다른 추천] 탭 */
            .then(function () { return play.hide(); })
            .then(function () { return play.wait(RETRY_LOADING); })
            .then(function () { flow.complete(); })                      /* 새 추천 도착 → 교체 */
            .then(function () { return play.wait(SWAP_VIEW); });
    }, { scrollArea: '.Content' });
})();
