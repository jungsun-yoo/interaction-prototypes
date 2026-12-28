/* type_1.js — Type 1 전용 동작
   1. 로티 버전: [data-lottie] 칸마다 src/lottie/<이름>.json 을 반복 재생
   2. 무배당발 탭(TabOutlinedItem): 누르면 선택 ↔ 미선택 (aria-pressed)
      가이드 6장 — 상태가 바뀌어도 모션은 재생 중이던 위치에서 이어서 재생 (로티 · CSS 둘 다)
      두 상태의 모션을 겹쳐 두고 함께 재생하므로, 보이는 쪽만 바꾸면 위치가 그대로 이어짐
   3. 페이지 로딩(protoReady)이 끝나 화면이 보인 뒤 로티 재생 시작 (CSS 는 common.css proto-play 로 같은 때 시작) */
(function () {
    var lottieAnims = [];   /* { el, anim } */

    if (window.lottie) {
        [].forEach.call(document.querySelectorAll('[data-lottie]'), function (el) {
            lottieAnims.push({
                el: el,
                anim: lottie.loadAnimation({
                    container: el,
                    renderer: 'svg',
                    loop: true,
                    autoplay: false, /* 화면이 보인 뒤(protoReady) 재생 */
                    path: './src/lottie/' + el.dataset.lottie + '.json'
                })
            });
        });
    }

    (window.protoReady || Promise.resolve()).then(function () {
        lottieAnims.forEach(function (item) { item.anim.goToAndPlay(0, true); });
    });

    /* 프로토타입 확인용: 지면 탭(세일판 · 랭킹판)을 바꿔 새 지면을 열 때만 씀 */
    function restartMotion(root) {
        /* 로티: 0프레임부터 다시 */
        lottieAnims.forEach(function (item) {
            if (root.contains(item.el)) item.anim.goToAndPlay(0, true);
        });
        /* CSS: is-play 를 뗐다 붙여야 0% 부터 다시 시작 */
        var boxes = root.querySelectorAll('.mbdb-icon-motion');
        [].forEach.call(boxes, function (box) { box.classList.remove('is-play'); });
        void root.offsetWidth;
        [].forEach.call(boxes, function (box) { box.classList.add('is-play'); });
    }

    /* 지면 탭: 고른 지면만 보이고, 그 지면 모션을 처음부터 다시 */
    var surfaceTabs = document.querySelectorAll('.surface-tab');
    [].forEach.call(surfaceTabs, function (tab) {
        tab.addEventListener('click', function () {
            var surface = tab.dataset.surface;
            [].forEach.call(surfaceTabs, function (t) { t.setAttribute('aria-selected', String(t === tab)); });
            [].forEach.call(document.querySelectorAll('.cmp-row[data-surface]'), function (row) {
                row.hidden = row.dataset.surface !== surface;
                if (!row.hidden) restartMotion(row);
            });
        });
    });

    [].forEach.call(document.querySelectorAll('button.mbdb-tab'), function (tab) {
        tab.addEventListener('click', function () {
            var next = tab.getAttribute('aria-pressed') !== 'true';
            tab.setAttribute('aria-pressed', String(next)); /* 색만 바꿈. 모션은 건드리지 않음 (이어서 재생) */
        });
    });
})();
