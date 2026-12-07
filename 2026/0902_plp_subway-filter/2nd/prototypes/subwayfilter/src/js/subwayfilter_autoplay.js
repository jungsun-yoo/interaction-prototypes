/* subwayfilter_autoplay.js — 2줄 노출 (PC · 모바일 패싯 없음) 자동 재생 시나리오 (인덱스 FLOW 카드 [자동 재생])
   캡/야구모자 → 가로 스크롤 → 스포츠 브랜드 → 가로 스크롤 → 경량 → 스트랩 조절 → 1depth × → 전체(필터 닫기)
   도구 설명: src/common/autoplay.js 맨 위 */

(function () {
    var LIST = '.SubwayFilter .list';
    var DEPTH2 = LIST + ' .depth2-list'; // 1depth 를 고르면 1depth · 디바이더는 고정, 2depth 만 따로 가로 스크롤

    /* 라벨로 subway-item 찾기 (depth2: true 면 2depth 에서) */
    function item(label, depth2) {
        return function () {
            var sel = LIST + ' .subway-item' + (depth2 ? '.is-2depth' : ':not(.is-2depth)');
            return Array.prototype.find.call(document.querySelectorAll(sel), function (el) {
                return el.querySelector('.label').textContent.trim() === label;
            }) || null;
        };
    }

    protoAutoplay.scenario(function (play) {
        return play.wait(0.6)
            // 1. 2단 탭 '캡/야구모자' → 필터 열림 (높이 0 → 104 한 번에, 400ms 뒤 1depth 등장)
            .then(function () { return play.tap('.TabContent .tab-cap'); })
            .then(function () { return play.wait(2.0); })
            // 2. 1depth 가로 스크롤 → 3. '스포츠 브랜드'
            .then(function () { return play.scrollXIntoView(LIST, item('스포츠 브랜드')); })
            .then(function () { return play.wait(0.4); })
            .then(function () { return play.tap(item('스포츠 브랜드')); })
            .then(function () { return play.wait(1.2); }) // 2depth 등장 0.6초 + 보기
            // 4. 2depth 가로 스크롤 → 5. '경량' → 6. '스트랩 조절'
            .then(function () { return play.scrollXIntoView(DEPTH2, item('스트랩 조절', true)); })
            .then(function () { return play.wait(0.4); })
            .then(function () { return play.tap(item('경량', true)); })
            .then(function () { return play.wait(0.5); })
            .then(function () { return play.tap(item('스트랩 조절', true)); })
            .then(function () { return play.wait(0.8); })
            // 7. 선택한 1depth 의 × → 선택 해제 (1depth 2줄로 돌아옴)
            .then(function () {
                return play.tap(function () { var el = item('스포츠 브랜드')(); return el && el.querySelector('.ic-delete'); });
            })
            .then(function () { return play.wait(1.2); })
            // 8. 2단 탭 '전체' → 필터 닫기
            .then(function () { return play.tap('.TabContent .tab-all'); })
            .then(function () { return play.wait(1.0); });
    }, { scrollArea: '.scroll-area' });
})();
