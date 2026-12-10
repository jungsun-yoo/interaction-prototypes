/* ════════════════════════════════════════════════════
   wave.js — 2. 로딩 완료 파형: .Screen 에 is-complete 가 붙는 순간 캔버스 가운데에서 물결이 바깥으로 퍼짐
   캔버스(.CodiCanvas-wave)에 격자 점을 그림: 물결 띠에 걸린 자리에만 AI 색 점이 나타났다 사라짐 (회색 · 구름 도트와 같은 자리)
   점 세기 = 가우시안 띠 × 시작 페이드인(앞 30%, smoothstep) × 끝 페이드아웃(1 - p³) · 색은 캔버스 가운데 기준 각도로 세 색을 섞음
   값은 전부 motion.css --wave-* (시간은 단위 없이 ms) · 다시 재생(reset)하면 지우고 다음 완료 때 다시 재생
   프로토타입 확인용 재생바: window.canvasWave.scrub(0~1 | null) — 인덱스 '파형 재생바' 카드 (src/js/options.js)
     파형과 함께 아이템 첫 등장 · 도트 등장도 같은 시계로 멈춤 (실서비스에 옮기지 않음)
   ════════════════════════════════════════════════════ */
(() => {
    const screen = document.querySelector('.Screen');
    const canvas = document.querySelector('.CodiCanvas-wave');
    if (!screen || !canvas) return;
    const ctx = canvas.getContext('2d');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    const DOT_RADIUS = 1.5;

    let width = 0;
    let height = 0;
    let frame = 0;

    const cssValue = name => getComputedStyle(screen).getPropertyValue(name).trim();
    const numberValue = (name, fallback) => {
        const number = parseFloat(cssValue(name));
        return Number.isFinite(number) ? number : fallback;
    };
    const hexToRgb = hex => {
        const h = hex.replace('#', '');
        return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    };

    // cubic-bezier(x1, y1, x2, y2) 문자열 → 진행 함수 (MDS 토큰 값을 그대로 씀)
    function easingFrom(value) {
        const match = value.match(/cubic-bezier\(([^)]+)\)/);
        if (!match) return t => 1 - Math.pow(1 - t, 3);
        const [x1, y1, x2, y2] = match[1].split(',').map(Number);
        const bez = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
        return x => {
            let lo = 0;
            let hi = 1;
            for (let i = 0; i < 24; i += 1) {
                const mid = (lo + hi) / 2;
                if (bez(x1, x2, mid) < x) lo = mid; else hi = mid;
            }
            return bez(y1, y2, (lo + hi) / 2);
        };
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function clear() {
        cancelAnimationFrame(frame);
        ctx.clearRect(0, 0, width, height);
    }

    // 지금 motion.css 값으로 물결 설정을 읽음 (재생 · 재생바 모두)
    function readSettings() {
        // 기본값(두 번째 인자)은 motion.css 값과 같게 — 변수를 못 읽어도 같은 모양
        const duration = Math.max(100, numberValue('--wave-duration', 1500));   // ms
        const gap = Math.max(0, numberValue('--wave-gap', 350));                 // ms
        const count = Math.max(1, Math.round(numberValue('--wave-count', 1)));
        const band = Math.max(4, numberValue('--wave-width', 52));
        const dotGap = Math.max(4, numberValue('--wave-dot-gap', 12));   // 점 간격 px
        // 격자 시작 위치 = 회색 · 구름 도트와 같은 --codi-canvas-dot-offset (5px -6px)
        const [offsetX = 5, offsetY = -6] = cssValue('--codi-canvas-dot-offset').split(/\s+/).map(parseFloat).filter(Number.isFinite);
        return {
            duration, gap, count, band, dotGap, offsetX, offsetY,
            scale: numberValue('--wave-dot-scale', 1),
            peakOpacity: numberValue('--wave-opacity', 1),
            fadeIn: Math.min(0.9, Math.max(0, numberValue('--wave-fade-in', 30) / 100)),   // 물결 시간 중 페이드인 비율
            ease: easingFrom(cssValue('--wave-easing')),
            colors: ['--wave-color-1', '--wave-color-2', '--wave-color-3'].map(name => hexToRgb(cssValue(name))),
            total: duration + gap * (count - 1),
        };
    }

    // 시작 후 elapsed(ms) 시점의 한 장면을 그림
    function drawFrame(elapsed, set) {
        ctx.clearRect(0, 0, width, height);
        const cx = width / 2;
        const cy = height / 2;
        const reach = Math.hypot(cx, cy) + set.band * 2;   // 물결이 캔버스 모서리 밖까지 나가야 끝
        // 각도에 따라 세 색을 이어 섞음 (한 바퀴에 1 → 2 → 3 → 1)
        const colorAt = angle => {
            const t = ((angle / (Math.PI * 2)) % 1 + 1) % 1 * set.colors.length;
            const i = Math.floor(t);
            const f = t - i;
            const a = set.colors[i];
            const b = set.colors[(i + 1) % set.colors.length];
            return a.map((v, k) => v + (b[k] - v) * f);
        };
        const fronts = [];
        for (let i = 0; i < set.count; i += 1) {
            const p = (elapsed - set.gap * i) / set.duration;
            // 세기: 시작 페이드인(앞 fadeIn 동안 0 → 1, 부드럽게) × 끝 페이드아웃(1 - p³)
            const t = set.fadeIn > 0 ? Math.min(1, p / set.fadeIn) : 1;
            const fadeIn = t * t * (3 - 2 * t);
            if (p > 0 && p < 1) fronts.push({ r: set.ease(p) * reach, fade: fadeIn * (1 - p * p * p) });
        }
        if (!fronts.length) return;
        // 점 자리 = 기준 위치(5px -6px) 칸 가운데, 캔버스 위 · 왼쪽 밖 칸부터 (회색 · 구름 도트와 같은 자리)
        const step = set.dotGap;
        const startX = ((set.offsetX + step / 2) % step + step) % step - step;
        const startY = ((set.offsetY + step / 2) % step + step) % step - step;
        for (let y = startY; y < height + step; y += step) {
            for (let x = startX; x < width + step; x += step) {
                const d = Math.hypot(x - cx, y - cy);
                let level = 0;
                fronts.forEach(({ r, fade }) => {
                    const k = (d - r) / set.band;
                    level = Math.max(level, Math.exp(-k * k) * fade);
                });
                if (level < 0.02) continue;
                // 물결 세기만큼 AI 색이 나타남 (회색 도트 색을 섞지 않음 → 회색 도트와 독립)
                const tint = colorAt(Math.atan2(y - cy, x - cx)).map(Math.round);
                ctx.fillStyle = `rgb(${tint.join(' ')} / ${set.peakOpacity * level})`;
                ctx.beginPath();
                ctx.arc(x, y, DOT_RADIUS * (1 + (set.scale - 1) * level), 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    let scrubTime = null;   // 재생바로 멈춰 보는 중이면 그 시점(ms), 아니면 null

    // from(ms) 부터 실제 시간으로 재생 (완료 순간은 0 · 재생바를 끄면 멈춘 곳부터 이어서)
    function play(from = 0) {
        clear();
        if (scrubTime !== null) { drawFrame(scrubTime, readSettings()); return; }
        if (reducedMotion.matches || !width) return;
        const set = readSettings();
        if (from >= set.total) return;
        const start = performance.now() - from;
        const draw = now => {
            const elapsed = now - start;
            drawFrame(elapsed, set);
            if (elapsed < set.total) frame = requestAnimationFrame(draw);
            else ctx.clearRect(0, 0, width, height);
        };
        frame = requestAnimationFrame(draw);
    }

    // 재생바: 완료 화면 등장(reveal.css: 확대 ItemScale · 빛 ItemLight · 완료 요소 페이드 ItemOpacity · surface.css 바탕 · 도트 · topglow.css 글로우 등장 CanvasDotsIn · 섬광 ai-flash-glow-* · clouddot.css 구름 출발 CanvasCloudStart)
    // + 상의 · 신발 사선 마스크(JS, index.js recommendFlow.revealAnimations)도 파형과 같은 시계로 멈춤
    const ITEM_NAMES = /^(ItemScale|ItemLight|ItemOpacity|CanvasDotsIn|CanvasCloudStart|ai-flash-glow-out|ai-flash-glow-spin|ai-flash-glow-in)$/;
    function itemAnimations() {
        if (!screen.classList.contains('is-complete')) return [];
        const css = screen.getAnimations({ subtree: true }).filter(a => ITEM_NAMES.test(a.animationName || ''));
        const masks = window.recommendFlow?.revealAnimations ? window.recommendFlow.revealAnimations() : [];
        return css.concat(masks);
    }
    function applyItemScrub() {
        if (scrubTime === null) return;
        itemAnimations().forEach(a => { a.pause(); a.currentTime = scrubTime; });
    }

    // 프로토타입 확인용 재생바 (src/js/options.js): 진행 비율 0~1 을 주면 그 장면에 멈춤, null 이면 멈춘 곳부터 이어서 재생 (1 = 파형 끝)
    window.canvasWave = {
        scrub(progress) {
            const was = scrubTime;
            scrubTime = progress === null ? null : Math.min(1, Math.max(0, progress)) * readSettings().total;
            if (scrubTime === null) {
                // 이미 끝난 시점이면 finish() — play() 는 끝에서 처음으로 되감아 다시 재생함
                itemAnimations().forEach(a => (a.currentTime >= a.effect.getComputedTiming().endTime ? a.finish() : a.play()));
                if (was !== null && screen.classList.contains('is-complete')) play(was); else clear();
                return;
            }
            clear();
            if (screen.classList.contains('is-complete')) drawFrame(scrubTime, readSettings());
            applyItemScrub();
        },
    };

    // 크기가 바뀌면 캔버스가 비워지므로, 재생바로 멈춰 보는 중이면 그 장면을 다시 그림
    new ResizeObserver(() => {
        resize();
        if (scrubTime !== null && screen.classList.contains('is-complete')) drawFrame(scrubTime, readSettings());
    }).observe(canvas);
    resize();

    // is-complete 가 새로 붙을 때 재생 · 빠지면(다시 재생) 지움
    let wasComplete = screen.classList.contains('is-complete');
    new MutationObserver(() => {
        const isComplete = screen.classList.contains('is-complete');
        if (isComplete && !wasComplete) { play(); applyItemScrub(); }
        if (!isComplete && wasComplete) clear();
        wasComplete = isComplete;
    }).observe(screen, { attributes: true, attributeFilter: ['class'] });
})();
