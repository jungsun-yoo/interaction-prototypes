/* ════════════════════════════════════════════════════
   lift.js — 아이템 파형: 아이템 인식 효과 (iOS 사진 앱 '피사체 들어올리기' 참고)
     스캔 물결: 아이템 중앙에서 울렁이는 흰 빛 선(두 색 번짐)이 바깥으로 퍼짐 · 아이템 모양 안에서만 보임 · 아이템 모두 동시에
   캔버스로 그림 (iOS 사파리는 SVG filter 블러를 그리지 않아서 SVG 로 만들지 않음)
   값은 motion.css --lift-* · 시계는 Animation 하나 → 재생바(glow.js)가 멈추고 시점을 옮길 수 있음
     window.itemLift.play(item, { image, delay, run }) — run 이 바뀌면(다시 재생) 멈춤
     window.itemLift.animations() · cancelAll()
   ════════════════════════════════════════════════════ */
(function () {
    const screen = document.querySelector('.Screen');
    const PAD = 16;   // 캔버스 여유(px) — reveal.css .ItemLift inset 과 같게
    const running = new Map();   // item → { animation, canvas }

    function cssNumber(name, fallback) {
        const v = parseFloat(getComputedStyle(screen).getPropertyValue(name));
        return Number.isFinite(v) ? v : fallback;
    }
    // 물결 시간 ms (motion.css --lift-wave-duration · 단위 없는 숫자 · 인덱스 옵션 '아이템 파형 › 속도')
    const duration = () => Math.max(100, cssNumber('--lift-wave-duration', 800));
    const clamp01 = v => Math.min(1, Math.max(0, v));
    // 빛 색: 원본(iOS)은 어두운 피사체 위 흰 빛 → 밝은 상품 위에서도 보이게 흰 심 + 두 색 번짐 (motion.css --lift-color-1 · 2)
    const cssColor = (name, fallback) => getComputedStyle(screen).getPropertyValue(name).trim() || fallback;
    const easeOut = p => 1 - Math.pow(1 - p, 3);          // 물결 퍼짐 (power3.easeOut)

    function layer(w, h) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w));
        c.height = Math.max(1, Math.round(h));
        return c;
    }

    // 아이템 모양(흰색): 이미지를 object-fit: contain 처럼 놓고 알파만 남김 (PAD 만큼 안쪽에)
    function shapeOf(image, boxW, boxH, dpr) {
        const c = layer((boxW + PAD * 2) * dpr, (boxH + PAD * 2) * dpr);
        const ctx = c.getContext('2d');
        const nw = image.naturalWidth || boxW;
        const nh = image.naturalHeight || boxH;
        const s = Math.min(boxW / nw, boxH / nh);
        const dw = nw * s;
        const dh = nh * s;
        ctx.drawImage(image, (PAD + (boxW - dw) / 2) * dpr, (PAD + (boxH - dh) / 2) * dpr, dw * dpr, dh * dpr);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        return { canvas: c, box: { x: (PAD + (boxW - dw) / 2) * dpr, y: (PAD + (boxH - dh) / 2) * dpr, w: dw * dpr, h: dh * dpr } };
    }

    // 울렁이는 덩어리 경로 (반지름 r, 위상 phase)
    function blobPath(ctx, cx, cy, r, phase, wobble) {
        ctx.beginPath();
        for (let i = 0; i <= 72; i += 1) {
            const t = (i / 72) * Math.PI * 2;
            const k = 1 + wobble * (0.6 * Math.sin(3 * t + phase) + 0.35 * Math.sin(5 * t - phase * 1.7) + 0.25 * Math.sin(2 * t + 1.3));
            const x = cx + Math.cos(t) * r * k;
            const y = cy + Math.sin(t) * r * k * 0.9;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
    }

    // 두 색을 고리 둘레(각도)에 따라 섞음: 1 → 2 → 1 (원뿔 그라디언트가 없는 브라우저는 대각선)
    function twoColor(ctx, cx, cy, box, turn) {
        const c1 = cssColor('--lift-color-1', '#E476FF');
        const c2 = cssColor('--lift-color-2', '#878FFF');
        let g;
        if (typeof ctx.createConicGradient === 'function') g = ctx.createConicGradient(turn - Math.PI / 2, cx, cy);
        else g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
        g.addColorStop(0, c1);
        g.addColorStop(0.5, c2);
        g.addColorStop(1, c1);
        return g;
    }

    // glow: 색 번짐용 작업 캔버스 (모양은 검정 알파로 그린 뒤 두 색으로 칠함)
    function drawWave(work, glow, shape, box, p, dpr) {
        const ctx = work.getContext('2d');
        ctx.clearRect(0, 0, work.width, work.height);
        if (p <= 0 || p >= 1) return;
        const cx = box.x + box.w * 0.5;
        const cy = box.y + box.h * cssNumber('--lift-wave-origin-y', 0.5);
        const far = Math.max(Math.hypot(box.x - cx, box.y - cy), Math.hypot(box.x + box.w - cx, box.y - cy),
            Math.hypot(box.x - cx, box.y + box.h - cy), Math.hypot(box.x + box.w - cx, box.y + box.h - cy));
        const r = Math.max(1, easeOut(p) * far * 1.15);
        const alpha = Math.min(1, p / 0.12) * (1 - clamp01((p - 0.6) / 0.4));   // 처음 살짝 페이드인 · 끝 40% 페이드아웃
        const wobble = cssNumber('--lift-wave-wobble', 0.12);
        const phase = p * Math.PI * 1.6;
        const lineWidth = cssNumber('--lift-wave-line', 2.5) * dpr;

        // ① 색 번짐: 선 뒤 옅은 빛(가장자리 쪽이 밝음) + 선 주변 블러 → 두 색으로 칠함
        const g = glow.getContext('2d');
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, glow.width, glow.height);
        const fill = g.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.1);
        fill.addColorStop(0, 'rgba(0,0,0,0)');
        fill.addColorStop(0.85, `rgba(0,0,0,${cssNumber('--lift-wave-fill', 0.28) * alpha})`);
        fill.addColorStop(1, 'rgba(0,0,0,0)');
        blobPath(g, cx, cy, r, phase, wobble);
        g.fillStyle = fill;
        g.fill();
        g.lineJoin = 'round';
        g.shadowColor = `rgba(0,0,0,${alpha})`;
        g.shadowBlur = 10 * dpr;
        g.strokeStyle = `rgba(0,0,0,${alpha})`;
        g.lineWidth = lineWidth;
        blobPath(g, cx, cy, r, phase, wobble);
        g.stroke();
        g.shadowBlur = 0;
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = twoColor(g, cx, cy, box, phase * 0.5);   // 퍼지면서 색 자리가 조금 돎
        g.fillRect(0, 0, glow.width, glow.height);
        ctx.drawImage(glow, 0, 0);

        // ② 흰 빛 선 (심)
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(255,255,255,${0.95 * alpha})`;
        ctx.lineWidth = lineWidth;
        blobPath(ctx, cx, cy, r, phase, wobble);
        ctx.stroke();

        // 아이템 모양 안에서만
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shape, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
    }

    function stop(item) {
        const r = running.get(item);
        if (!r) return;
        r.animation.cancel();
        r.canvas.remove();
        running.delete(item);
    }

    async function play(item, { image = item.querySelector('img'), delay = 0, run, isCurrent } = {}) {
        stop(item);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        await image.decode().catch(() => {});
        if (isCurrent && !isCurrent()) return;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        const boxW = item.clientWidth;
        const boxH = item.clientHeight;
        if (!boxW || !boxH) return;
        const shapeInfo = shapeOf(image, boxW, boxH, dpr);
        const canvas = layer(shapeInfo.canvas.width, shapeInfo.canvas.height);
        canvas.className = 'ItemLift';
        canvas.setAttribute('aria-hidden', 'true');
        item.append(canvas);
        const glow = layer(canvas.width, canvas.height);

        const waveDur = duration();
        const effect = new KeyframeEffect(null, [], { duration: waveDur, delay, fill: 'both' });
        const animation = new Animation(effect, document.timeline);
        running.set(item, { animation, canvas, run });
        animation.play();
        const draw = () => {
            if (running.get(item)?.animation !== animation) return;
            if (isCurrent && !isCurrent()) { stop(item); return; }
            const t = (effect.getComputedTiming().localTime ?? 0) - delay;
            drawWave(canvas, glow, shapeInfo.canvas, shapeInfo.box, t / waveDur, dpr);
            // 재생바로 멈춘 동안(paused)은 계속 그림 → 앞뒤로 옮기면 그 시점
            if (animation.playState !== 'finished') requestAnimationFrame(draw);
            else stop(item);
        };
        requestAnimationFrame(draw);
    }

    window.itemLift = {
        play,
        duration,   // 재생바 전체 길이 계산용 (glow.js)
        cancelAll() { [...running.keys()].forEach(stop); },
        animations: () => [...running.values()].filter(r => r.run !== undefined).map(r => r.animation),   // 첫 등장만 재생바에 묶음
    };
})();
