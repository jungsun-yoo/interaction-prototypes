/* ════════════════════════════════════════════════════
   autoplay.js — 아이템 변경 FLOW 자동 재생 시나리오 (프로토타입 확인용, 실서비스에 옮기지 않음)
   엔진: ../src/common/autoplay.js (공통 · 회색 원 이동 → 누름 → 실제 탭)
   흐름 (약 8초): 보드 상의 탭 → 바텀시트 열림 · 선택 아이템 빛 → 상품 1 선택 (보드에 바로 반영) → [변경 완료] → 닫힘
   ════════════════════════════════════════════════════ */
(function () {
    var OPEN_VIEW = 1.6;     /* 열림(0.45초) 뒤 선택 아이템 빛이 한 번 지나가는 걸 보여 주는 시간 (초) */
    var PICK_VIEW = 1.2;     /* 상품을 고른 뒤 보드에 반영된 걸 보여 주는 시간 */
    var CLOSE_VIEW = 1.2;    /* 닫힘(0.3초) · 주변 UI가 다시 나타나는 걸 보여 주는 시간 */

    protoAutoplay.scenario(function (play) {
        return play.wait(0.4)
            .then(function () { return play.tap('.Board-item--top'); })          /* 보드 상의 탭 → 바텀시트 열림 */
            .then(function () { return play.wait(OPEN_VIEW); })
            .then(function () { return play.tap('.ProductChoice--1'); })         /* 상품 1 선택 → 보드 상의가 바뀜 */
            .then(function () { return play.wait(PICK_VIEW); })
            .then(function () { return play.tap('.ButtonFloating-button'); })    /* [변경 완료] → 닫힘 */
            .then(function () { return play.hide(); })
            .then(function () { return play.wait(CLOSE_VIEW); });
    }, { scrollArea: '.Content' });
})();
