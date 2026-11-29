// 툴팁: 모션 라이브러리는 공통 틀과 같은 motion@14 (index.html 에서 불러옴, window.Motion)
(() => {
    const { animate } = window.Motion;
    const fab = document.querySelector('.FAB');
    const tooltip = document.querySelector('.FAB_Codi-tooltip');

    const scaleFrom = 0.75;
    const visibleDuration = 4;
    // MDS 스프링 토큰 Elastic (공통 mds-motion.css: stiffness 550 · damping 24)
    const rootStyle = getComputedStyle(document.documentElement);
    const token = (name, fallback) => Number(rootStyle.getPropertyValue(name)) || fallback;
    const spring = {
        type: 'spring',
        stiffness: token('--mds-motion-spring-elastic-stiffness', 550),
        damping: token('--mds-motion-spring-elastic-damping', 24),
        mass: 1,
    };

    let currentScale = scaleFrom;
    let currentOpacity = 0;
    let scaleAnim, opacityAnim;
    let shown = false;
    let dismissed = false;
    let closeTimer;

    function animateVisibility(visible) {
        scaleAnim?.stop();
        opacityAnim?.stop();
        scaleAnim = animate(currentScale, visible ? 1 : scaleFrom, {
            ...spring,
            onUpdate(v) { currentScale = v; tooltip.style.transform = `scale(${v})`; },
        });
        opacityAnim = animate(currentOpacity, visible ? 1 : 0, {
            duration: 0.15,
            ease: 'linear',
            onUpdate(v) { currentOpacity = v; tooltip.style.opacity = String(v); },
        });
        return Promise.all([scaleAnim, opacityAnim]);
    }

    function dismiss() {
        if (dismissed) return;
        dismissed = true;
        clearTimeout(closeTimer);
        tooltip.style.pointerEvents = 'none';
        if (shown) animateVisibility(false);
    }

    // 스크롤 다운 시 — 즉시 숨김 (애니메이션 없이)
    function dismissSilent() {
        if (dismissed) return;
        dismissed = true;
        shown = false;
        clearTimeout(closeTimer);
        scaleAnim?.stop();
        opacityAnim?.stop();
        currentScale = scaleFrom;
        currentOpacity = 0;
        tooltip.style.transform = `scale(${scaleFrom})`;
        tooltip.style.opacity = '0';
        tooltip.style.pointerEvents = 'none';
    }

    function show() {
        if (dismissed || shown) return;
        if (fab.classList.contains('is-scroll-down')) { dismissSilent(); return; }
        shown = true;
        tooltip.style.pointerEvents = 'auto';
        animateVisibility(true).then(() => {
            if (dismissed) return;
            closeTimer = setTimeout(dismiss, visibleDuration * 1000);
        });
    }

    // 툴팁 클릭 시 닫기
    tooltip.addEventListener('click', (e) => { e.stopPropagation(); dismiss(); });

    // 스크롤 다운 시 — 애니메이션 없이 상태만 초기화 (FAB와 함께 사라짐)
    const observeScroll = () => { if (fab.classList.contains('is-scroll-down')) dismissSilent(); };
    new MutationObserver(observeScroll).observe(fab, { attributes: true, attributeFilter: ['class'] });

    // 글로우 등장(--codi-glow-enter-duration)이 끝나기 0.2s 전에 툴팁이 등장합니다.
    function entranceDelay() {
        return Math.max(0, readCssTime('--codi-glow-enter-duration', 1000) - 200);
    }

    // 툴팁은 첫 방문 연출과 함께만 나옵니다. (intro.js)
    // 화면이 보인 뒤(common.js protoReady) 글로우와 같은 시점부터 셉니다.
    if (window.codiIntro?.play !== false) {
        (window.protoReady || Promise.resolve()).then(() => setTimeout(show, entranceDelay()));
    }
})();
