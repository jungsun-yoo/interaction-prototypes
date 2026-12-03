/* Intro B — 52 이상 스크롤하면 앱바에 어두운 배경 (.AppBar.is-scrolled) */
(function () {
    var SCROLL_THRESHOLD = 52; // 앱바 높이
    var scrollArea = document.querySelector('.scroll-area');
    var appBar = document.querySelector('.AppBar');
    if (!scrollArea || !appBar) return;

    function updateAppBar() {
        appBar.classList.toggle('is-scrolled', scrollArea.scrollTop >= SCROLL_THRESHOLD);
    }

    scrollArea.addEventListener('scroll', updateAppBar, { passive: true });
    window.addEventListener('pageshow', updateAppBar);
    updateAppBar();
})();
