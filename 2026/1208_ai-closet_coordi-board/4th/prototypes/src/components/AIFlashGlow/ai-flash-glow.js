/* ════════════════════════════════════════════════════
   AIFlashGlow — 지면 크기에 맞춘 배율 계산 (ai-flash-glow.css 와 한 쌍)
   빛은 기준 지면(375 × 450)으로 그려져 있고, 여기서 실제 너비 · 높이와의 배율을 넣음 — 지면 크기가 바뀔 때만 (ResizeObserver)
     --ai-flash-glow-scale-x = 너비 ÷ 375 · --ai-flash-glow-scale-y = 높이 ÷ 450
   페이지에 넣기만 하면 .ai-flash-glow 를 모두 찾아 붙음 (나중에 생긴 것은 AIFlashGlow.init(요소 또는 상위 요소))
   ════════════════════════════════════════════════════ */
(function () {
    var REF_WIDTH = 375;
    var REF_HEIGHT = 450;
    var observed = [];
    var observer = window.ResizeObserver ? new ResizeObserver(function (entries) {
        entries.forEach(function (entry) { update(entry.target); });
    }) : null;

    function update(el) {
        var w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;   /* 숨겨져 있으면 건너뜀 → 보일 때 ResizeObserver 가 다시 부름 */
        el.style.setProperty('--ai-flash-glow-scale-x', (w / REF_WIDTH).toFixed(4));
        el.style.setProperty('--ai-flash-glow-scale-y', (h / REF_HEIGHT).toFixed(4));
    }

    function init(scope) {
        var root = scope || document;
        var list = root.matches && root.matches('.ai-flash-glow') ? [root] : root.querySelectorAll('.ai-flash-glow');
        Array.prototype.forEach.call(list, function (el) {
            if (observed.indexOf(el) !== -1) return;
            observed.push(el);
            if (observer) observer.observe(el);
            update(el);
        });
    }

    if (!observer) window.addEventListener('resize', function () { observed.forEach(update); });
    window.AIFlashGlow = { init: init };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
    else init();
})();
