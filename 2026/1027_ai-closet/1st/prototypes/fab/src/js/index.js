// :root 의 시간 변수(s/ms)를 ms 로 읽습니다. 글로우·롤링·5초 고정·툴팁(tooltip.js)이 함께 씁니다.
function readCssTime(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const number = parseFloat(value);
    return Number.isFinite(number) ? Math.max(0, number * (value.endsWith('ms') ? 1 : 1000)) : fallback;
}

// FAB 코디 글로우
const codiGlow = document.querySelector('#codiGlow');
if (codiGlow) {
    function cubicBez(x1, y1, x2, y2) {
        const c = (a, b, t) => 3*a*t*(1-t)**2 + 3*b*t*t*(1-t) + t**3;
        return x => {
            let lo = 0, hi = 1;
            for (let i = 0; i < 30; i++) { const m = (lo+hi)/2; if (c(x1,x2,m) < x) lo = m; else hi = m; }
            return c(y1, y2, (lo+hi)/2);
        };
    }
    // MDS 이징 토큰(공통 mds-motion.css)을 읽어 이징 함수로 (못 읽으면 같은 값의 기본값)
    function tokenBez(name, fallback) {
        const points = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
            .match(/^cubic-bezier\(([^)]+)\)$/)?.[1].split(',').map(Number);
        return cubicBez(...(points?.length === 4 && points.every(Number.isFinite) ? points : fallback));
    }
    const strongOut = tokenBez('--mds-motion-power3-easeInOut', [0.33, 0, 0.2, 1]);   // MDS Power3 · EaseInOut
    const linear = x => x;
    const easeDown = cubicBez(.3, 0, .8, .15);   // MDS 외 곡선 (글로우 등장 투명도 후반부 전용)
    
    // 등장할 때 블러 //
    const entranceOpacityFrames = [
        { at: 0,   value: 0, ease: strongOut },
        { at: .25, value: 1, ease: linear },
        { at: .5, value: 1, ease: easeDown },
        { at: 1,   value: 0, ease: linear },
    ];
    const entranceBlurFrames = [
        { at: 0,   value: 0,  ease: linear },
        { at: .15, value: 16, ease: linear },
        { at: .25, value: 12, ease: linear },
        { at: .45, value: 8,  ease: linear },
        { at: 1,   value: 0,  ease: linear },
    ];
    
    // 등장 이후 루핑 때 블러 //
    const repeatBlurFrames = [
        { at: 0,   value: 1,  ease: linear },
        { at: .25, value: 6,  ease: linear },
        { at: .75, value: 4,  ease: linear },
        { at: 1,   value: 1,  ease: linear },
    ];
    const repeatOpacityFrames = [
        { at: 0,   value: 0, ease: strongOut },
        { at: .1, value: 1, ease: linear },
        { at: .9, value: 1, ease: linear },
        { at: 1,   value: 0, ease: linear },
    ];
    function sample(frames, p) {
        const next = frames.findIndex(f => f.at >= p);
        if (next <= 0) return frames[Math.max(next, 0)].value;
        const a = frames[next-1], b = frames[next];
        return a.value + (b.value - a.value) * a.ease((p - a.at) / (b.at - a.at));
    }
    const easeInOut = tokenBez('--mds-motion-ease', [0.25, 0.1, 0.25, 1]);   // MDS Ease (보더·텍스트 페이드인)
    const codiFab = document.querySelector('.FAB_Codi');
    const codiRolling = codiFab ? codiFab.querySelector('.FAB_Codi-rolling') : null;
    let glowRaf = 0;

    // :root 의 이징(linear 또는 cubic-bezier) 변수를 읽습니다.
    const rootStyle = () => getComputedStyle(document.documentElement);
    function readEasing(name) {
        const value = rootStyle().getPropertyValue(name).trim();
        if (value === 'linear') return linear;
        const points = value.match(/^cubic-bezier\(([^)]+)\)$/)?.[1].split(',').map(Number);
        return points?.length === 4 && points.every(Number.isFinite) ? cubicBez(...points) : strongOut;
    }
    const enterGlow = () => ({
        duration: readCssTime('--codi-glow-enter-duration', 1200),
        ease: readEasing('--codi-glow-enter-easing'),
        opacityFrames: entranceOpacityFrames,
        blurFrames: entranceBlurFrames,
    });
    const repeatGlow = () => ({
        duration: readCssTime('--codi-glow-repeat-duration', 2500),
        ease: readEasing('--codi-glow-repeat-easing'),
        opacityFrames: repeatOpacityFrames,
        blurFrames: repeatBlurFrames,
    });

    // rotation: 회전 진행률, keyframe: 투명도·블러 키프레임 진행률
    function renderGlow(rotation, keyframe, { opacityFrames, blurFrames }) {
        const k = Math.min(1, Math.max(0, keyframe));
        codiGlow.style.setProperty('--mask-angle', `${108 + 360 * rotation}deg`);
        codiGlow.style.setProperty('--color-angle', `${170 + 55 * rotation}deg`);
        codiGlow.style.setProperty('--soft-blur', `${sample(blurFrames, k)}px`);
        codiGlow.style.opacity = String(sample(opacityFrames, k));
    }
    // 등장: 이징은 회전에만 적용하고, 투명도·블러는 시간 비율에 맞춰 재생합니다.
    function drawGlow(p, glow) {
        renderGlow(glow.ease(p), p, glow);
    }
    // 루핑: 투명도·블러도 회전 이징을 따라가서, 빛이 돌기 시작할 때 밝아집니다.
    function drawRepeatGlow(p, glow) {
        const e = glow.ease(p);
        renderGlow(e, e, glow);
    }
    // 테두리와 텍스트는 등장 시간의 60% 지점부터 나머지 40% 동안 나타납니다.
    function fadeInProgress(p) {
        const t = Math.min(1, Math.max(0, (p - 0.6) / 0.4));
        return t <= 0 ? 0 : easeInOut(t);
    }
    function drawEntrance(p, glow) {
        drawGlow(p, glow);
        const opacity = fadeInProgress(p);
        if (codiFab) codiFab.style.setProperty('--border-opacity', String(opacity));
        if (codiRolling) codiRolling.style.opacity = opacity;
    }

    function play(draw, glow, onEnd) {
        cancelAnimationFrame(glowRaf);
        const start = performance.now();
        function tick(now) {
            const p = glow.duration ? Math.min(1, (now - start) / glow.duration) : 1;
            draw(p, glow);
            if (p < 1) glowRaf = requestAnimationFrame(tick);
            else onEnd();
        }
        draw(0, glow);
        glowRaf = requestAnimationFrame(tick);
    }

    // 루핑 글로우: 텍스트로 넘어가기 시작할 때 재생합니다. (FAB이 숨겨진 동안은 건너뜀)
    // 버튼 안쪽을 비우고 바깥에만 그리며, 재생 시간을 돌려줍니다.
    function playGlowRepeat() {
        if (document.querySelector('.FAB').classList.contains('is-scroll-down')) return 0;
        const glow = repeatGlow();
        codiGlow.classList.add('is-repeat');
        play(drawRepeatGlow, glow, () => {});
        return glow.duration;
    }

    // 상하 롤링: 텍스트 고정 → 아이콘으로 전환(아이콘 모션 재생) → 아이콘 고정 → 텍스트로 전환(루핑 글로우 재생), 반복
    const rollingTrack = codiFab ? codiFab.querySelector('.FAB_Codi-rollingTrack') : null;
    const codiIcon = rollingTrack ? rollingTrack.querySelector('.fab-codi-icon') : null;
    // 아이콘 모션(CSS)을 처음부터 다시 재생합니다.
    function playCodiIcon() {
        codiIcon.classList.remove('is-play');
        void codiIcon.getBoundingClientRect();
        codiIcon.classList.add('is-play');
    }

    function rollTo(step, onEnd) {
        const slot = rollingTrack.firstElementChild.offsetHeight;
        const roll = rollingTrack.animate(
            [{ transform: `translateY(${-slot * step}px)` }, { transform: `translateY(${-slot * (step + 1)}px)` }],
            {
                duration: readCssTime('--codi-roll-transition-duration', 500),
                easing: rootStyle().getPropertyValue('--codi-roll-easing').trim() || 'ease-in-out',
                fill: 'forwards',
            }
        );
        roll.finished.then(onEnd, () => {});
    }
    const rollHold = () => readCssTime('--codi-roll-hold-duration', 2000);
    // 아이콘으로 넘어가는 순간 아이콘 모션을 처음부터 재생합니다.
    function rollToIcon() {
        if (codiIcon) playCodiIcon();
        rollTo(0, () => setTimeout(rollToText, rollHold()));
    }
    // 텍스트로 넘어가는 순간 루핑 글로우를 시작하고, 글로우가 끝날 때까지 텍스트에 머뭅니다.
    // 마지막 텍스트 칸에 도착하면 같은 모습인 첫 칸으로 되돌려 끊김 없이 반복합니다.
    function rollToText() {
        const glowDuration = playGlowRepeat();
        const transition = readCssTime('--codi-roll-transition-duration', 500);
        rollTo(1, () => setTimeout(rollToIcon, Math.max(rollHold(), glowDuration - transition)));
    }
    function startRolling() {
        if (rollingTrack) setTimeout(rollToIcon, rollHold());
    }

    // 랜딩 등장 글로우는 첫 방문·재방문 모두 재생합니다. (첫 방문만 다른 건 툴팁: tooltip.js)
    // 진입 모션은 화면이 보인 뒤 시작 (common.js 페이지 로딩)
    (window.protoReady || Promise.resolve()).then(() => play(drawEntrance, enterGlow(), startRolling));
}
const content = document.querySelector('.Content');
const topButton = document.querySelector('.FAB-top');
const topButtonThreshold = 100;
// 랜딩 후 --fab-fixed-duration 동안 코디 FAB을 화면에 고정합니다. (첫 방문 연출·툴팁 보호, 재방문도 동일)
// 탑버튼은 고정과 관계없이 100px 이상 스크롤되면 나옵니다.
let fabFixed = true;
const fabFixedDuration = () => readCssTime('--fab-fixed-duration', 5000);

const fab = document.querySelector('.FAB');
const codiButtons = [...fab.querySelectorAll('.FAB_Codi')];
let previousScrollTop = Math.max(0, content.scrollTop);

function updateTopButton() {
    const scrollTop = Math.max(0, Math.min(content.scrollTop, content.scrollHeight - content.clientHeight));
    const thresholdReached = scrollTop >= topButtonThreshold;
    topButton.hidden = !thresholdReached;
    // 코디 FAB 숨김: 고정이 풀린 뒤, 100px 이상에서 아래로 스크롤할 때만
    let hide = fab.classList.contains('is-scroll-down');
    if (fabFixed || !thresholdReached) hide = false;
    else if (scrollTop > previousScrollTop) hide = true;
    else if (scrollTop < previousScrollTop) hide = false;
    fab.classList.toggle('is-scroll-down', hide);
    codiButtons.forEach((button) => {
        button.inert = hide;
        if (hide) button.setAttribute('aria-hidden', 'true');
        else button.removeAttribute('aria-hidden');
    });
    previousScrollTop = scrollTop;
}
content.addEventListener('scroll', updateTopButton, { passive: true });
// 탑버튼: 이 이동만 부드럽게 (스크롤 영역 전체에 smooth 를 두면 공통 휠 넘기기와 충돌)
topButton.addEventListener('click', () => content.scrollTo({ top: 0, behavior: 'smooth' }));
updateTopButton();
// 고정이 풀린 뒤 FAB 숨김은 다음 아래 스크롤부터 적용됩니다. (풀리는 순간 갑자기 숨지 않음)
(window.protoReady || Promise.resolve()).then(() => setTimeout(() => {
    fabFixed = false;
    updateTopButton();
}, fabFixedDuration()));
