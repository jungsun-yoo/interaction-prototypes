/* ════════════════════════════════════════════════════
   glow-cover.js — 1회 번쩍 마스크를 원본 덮개와 같은 모양으로 (인덱스 옵션 '번쩍 마스크' = 원본 덮개)
   원본: 번쩍 위에 바탕색 덮개(위 20px · 너비 120% 가운데 · 높이 150% · 모서리 25% · blur 16px)를 덮어 위쪽만 보이게 함
   여기서는 그 덮개가 가리는 정도를 그대로 마스크로: "덮개 바깥" 모양을 같은 블러로 흐린 SVG → 알파 = 1 − 덮개
     → 흰 바탕에서는 원본과 같은 모습, 점 배경은 지우지 않음
   띠 크기(px)에 따라 모양이 달라서 띠 크기가 바뀔 때마다 다시 그림 → .BoardGlow 의 --board-glow-flash-cover
   ════════════════════════════════════════════════════ */
(function () {
    const band = document.querySelector('.BoardGlow');
    if (!band) return;
    const COVER = { top: 20, width: 1.2, height: 1.5, radius: 0.25, blur: 16 };   // 원본 덮개 값

    function roundedRect(x, y, w, h, rx, ry) {
        // 반시계 방향 (바깥 사각형과 반대 → evenodd 로 구멍)
        return `M${x + rx},${y} A${rx},${ry} 0 0 0 ${x},${y + ry} V${y + h - ry} A${rx},${ry} 0 0 0 ${x + rx},${y + h}`
            + ` H${x + w - rx} A${rx},${ry} 0 0 0 ${x + w},${y + h - ry} V${y + ry} A${rx},${ry} 0 0 0 ${x + w - rx},${y} Z`;
    }
    function draw() {
        const W = band.clientWidth;
        const H = band.clientHeight;
        if (!W || !H) return;
        const w = W * COVER.width;
        const h = H * COVER.height;
        const x = (W - w) / 2;
        const pad = COVER.blur * 4 + w;   // 바깥 사각형을 충분히 크게 (블러가 가장자리에서 옅어지지 않게)
        const outer = `M${-pad},${-pad} H${W + pad} V${H + pad} H${-pad} Z`;
        const hole = roundedRect(x, COVER.top, w, h, w * COVER.radius, h * COVER.radius);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
            + `<filter id="b" filterUnits="userSpaceOnUse" x="${-pad}" y="${-pad}" width="${W + pad * 2}" height="${H + pad * 2}">`
            + `<feGaussianBlur stdDeviation="${COVER.blur}"/></filter>`
            + `<path d="${outer} ${hole}" fill="#000" fill-rule="evenodd" filter="url(#b)"/></svg>`;
        band.style.setProperty('--board-glow-flash-cover', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    }

    /* 좌 · 상 · 우 (인덱스 옵션 번쩍 마스크 = 좌 · 상 · 우): 왼쪽 · 위 · 오른쪽 가장자리가 진하고 안쪽으로 흐려짐, 안쪽 모서리는 둥글게
       "안쪽 구멍" = 가장자리에서 두께의 절반 들어온 둥근 사각형(아래는 띠 밖까지) → 블러(두께 ÷ 4)로 흐림
       → 가장자리 ≈ 1 · 구멍 경계(두께의 반) 0.5 · 두께만큼 들어오면 ≈ 0 */
    function optionNumber(name, fallback) {
        const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
        return Number.isFinite(v) ? v : fallback;
    }
    function drawEdges() {
        const W = band.clientWidth;
        const H = band.clientHeight;
        if (!W || !H) return;
        const edge = Math.max(1, optionNumber('--opt-glow-edge', 100));
        const blur = edge / 4;
        const inset = edge / 2;
        const w = Math.max(1, W - inset * 2);
        const h = H - inset + blur * 3;   // 구멍 아래는 띠 밖으로(블러 3배) → 아래 가장자리는 흐려지지 않음 (바깥 사각형 안에 머묾)
        const r = Math.min(optionNumber('--opt-glow-edge-radius', 0), w / 2, h / 2);
        const pad = blur * 4 + W;
        const outer = `M${-pad},${-pad} H${W + pad} V${H + pad} H${-pad} Z`;
        const hole = r > 0 ? roundedRect(inset, inset, w, h, r, r) : `M${inset},${inset} V${inset + h} H${inset + w} V${inset} Z`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
            + `<filter id="b" filterUnits="userSpaceOnUse" x="${-pad}" y="${-pad}" width="${W + pad * 2}" height="${H + pad * 2}">`
            + `<feGaussianBlur stdDeviation="${blur}"/></filter>`
            + `<path d="${outer} ${hole}" fill="#000" fill-rule="evenodd" filter="url(#b)"/></svg>`;
        band.style.setProperty('--board-glow-flash-edges', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    }
    function drawAll() { draw(); drawEdges(); }
    new ResizeObserver(drawAll).observe(band);
    window.addEventListener('proto-options', drawEdges);   // 두께 · 둥글기 바꾸면 다시 그림
    drawAll();
})();
