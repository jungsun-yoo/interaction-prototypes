/* ════════════════════════════════════════════════════
   AIEdgeGlow — 가로 늘이기 배율 · 회전 상자 크기 계산 (ai-edge-glow.css 와 한 쌍)
   회전은 CSS transform 이 하고, 여기서는 지면 크기가 바뀔 때만(ResizeObserver) 두 값을 그 요소에 넣음
     --ai-edge-glow-stretch   : max(1, (너비 / 높이) / 기준 비율)  — 기준보다 가로로 긴 만큼만 늘림 (폰 캔버스는 거의 1)
     --ai-edge-glow-spin-size : 늘이기 전 상자(너비 / 배율 × 높이)의 대각선 + 4px
   쓰는 법
     페이지에 넣기만 하면 .ai-edge-glow 를 모두 찾아 붙음 (나중에 생긴 것은 AIEdgeGlow.init(요소 또는 상위 요소))
     CSS 값(--ai-edge-glow-fit · ref-aspect)을 바꾼 뒤엔 AIEdgeGlow.refresh() — 크기 변화는 자동
   ════════════════════════════════════════════════════ */
(function () {
    var observed = [];
    var observer = window.ResizeObserver ? new ResizeObserver(function (entries) {
        entries.forEach(function (entry) { update(entry.target); });
    }) : null;

    function update(el) {
        var w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;   /* 숨겨져 있으면 건너뜀 → 보일 때 ResizeObserver 가 다시 부름 */
        var style = getComputedStyle(el);
        var fit = style.getPropertyValue('--ai-edge-glow-fit').trim() !== 'none';
        var ref = parseFloat(style.getPropertyValue('--ai-edge-glow-ref-aspect')) || 343 / 120;
        var stretch = fit ? Math.max(1, w / h / ref) : 1;
        var size = Math.ceil(Math.hypot(w / stretch, h)) + 4;
        el.style.setProperty('--ai-edge-glow-stretch', stretch.toFixed(4));
        el.style.setProperty('--ai-edge-glow-spin-size', size + 'px');
    }

    function init(scope) {
        var root = scope || document;
        var list = root.matches && root.matches('.ai-edge-glow') ? [root] : root.querySelectorAll('.ai-edge-glow');
        Array.prototype.forEach.call(list, function (el) {
            if (observed.indexOf(el) !== -1) return;
            observed.push(el);
            if (observer) observer.observe(el);
            update(el);
        });
    }

    function refresh() { observed.forEach(update); }

    if (!observer) window.addEventListener('resize', refresh);
    window.AIEdgeGlow = { init: init, refresh: refresh };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
    else init();
})();
