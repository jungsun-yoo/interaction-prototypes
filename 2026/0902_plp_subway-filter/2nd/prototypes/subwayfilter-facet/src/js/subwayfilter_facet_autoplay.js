/* subwayfilter_facet_autoplay.js — 1줄 + 더보기 (모바일 패싯 있음) 자동 재생 시나리오 (인덱스 FLOW 카드 [자동 재생])
   캡/야구모자 → 1depth 등장 → 더보기(펼침) → 위로 스와이프(접힘) → 더보기(펼침) → 컬러 포인트
   → 2depth 가로 스크롤 → 경량 → 스트랩 조절 → 1depth × → 전체(필터 닫기)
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
            // 1. 2단 탭 '캡/야구모자' → 필터 열림 (높이 0 → 68, 400ms 뒤 1depth 등장)
            .then(function () { return play.tap('.TabContent .tab-cap'); })
            .then(function () { return play.wait(2.0); })
            // 2. 더보기 → 1depth 여러 줄로 펼침 + 딤
            .then(function () { return play.tap('.SubwayFilter .title-wrapper .sorting'); })
            .then(function () { return play.wait(1.0); })
            // 3. 펼친 리스트를 위로 스와이프 → 접힘 (터치 전용 기능을 보여 줌)
            .then(function () { return play.swipe(LIST, -120); })
            .then(function () { return play.wait(1.0); })
            // 4. 다시 더보기 → 펼침
            .then(function () { return play.tap('.SubwayFilter .title-wrapper .sorting'); })
            .then(function () { return play.wait(1.0); })
            // 5. '컬러 포인트' → 접힌 뒤 2depth 등장
            .then(function () { return play.tap(item('컬러 포인트')); })
            .then(function () { return play.wait(1.5); }) // 접힘 0.3초 + 2depth 등장 0.6초 + 보기
            // 6. 2depth 가로 스크롤 → 7. '경량' → 8. '스트랩 조절'
            .then(function () { return play.scrollXIntoView(DEPTH2, item('스트랩 조절', true)); })
            .then(function () { return play.wait(0.4); })
            .then(function () { return play.tap(item('경량', true)); })
            .then(function () { return play.wait(0.5); })
            .then(function () { return play.tap(item('스트랩 조절', true)); })
            .then(function () { return play.wait(0.8); })
            // 9. 선택한 1depth 의 × → 선택 해제 (1depth 1줄로 돌아옴)
            .then(function () {
                return play.tap(function () { var el = item('컬러 포인트')(); return el && el.querySelector('.ic-delete'); });
            })
            .then(function () { return play.wait(1.2); })
            // 10. 2단 탭 '전체' → 필터 닫기
            .then(function () { return play.tap('.TabContent .tab-all'); })
            .then(function () { return play.wait(1.0); });
    }, { scrollArea: '.scroll-area' });
})();
