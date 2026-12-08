/* ════════════════════════════════════════════════════
   glow.js — 보드 상단 AI 글로우 · 아이템 첫 등장 재생바 (프로토타입 확인용, 실서비스에 옮기지 않음)
   글로우 모션은 CSS 만으로 재생됨 (glow.css · 시작은 .Screen.is-complete). 이 파일은 확인용 재생바만:
     window.boardGlow.scrub(0~1 진행 비율 | null) — 그 시점에 멈춤 / null 이면 멈춘 곳부터 다시 재생
     window.boardGlow.total() — 재생바 100% 가 되는 시간(ms) = 1회 번쩍 · 고정 배경 중 가장 늦게 끝나는 것 (루프는 계속 돌아서 제외)
   인덱스 옵션 '그라디언트 재생바' (src/js/options.js) · 실제 시간 재생은 [로딩 완료] (재생바로 보기가 꺼짐)
   ════════════════════════════════════════════════════ */
(function () {
    const screen = document.querySelector('.Screen');
    let scrubTime = null;   // 재생바로 멈춰 보는 중이면 그 시점(ms), 아니면 null

    function timeValue(name) {
        const value = getComputedStyle(screen).getPropertyValue(name).trim();
        const number = parseFloat(value);
        return Number.isFinite(number) ? Math.max(0, number * (value.endsWith('ms') ? 1 : 1000)) : 0;
    }
    function total() {
        return Math.max(
            timeValue('--board-glow-flash-fade-duration'),
            timeValue('--board-glow-flash-spin-duration'),
            timeValue('--board-glow-static-delay') + timeValue('--board-glow-static-duration'),
            window.itemLift ? window.itemLift.duration() : 0);   // Type 3 아이템 파형 (lift.js · 속도 옵션)
    }
    // 완료 화면 애니메이션: 글로우(boardGlow…) + 아이템 첫 등장(확대 ItemScale · 쉬머 ItemLight · 추천 목록 ItemOpacity, reveal.css)
    // + 사선 마스크(JS, index.js recommendFlow.revealAnimations) — 모두 완료 순간 0ms 에서 시작하는 같은 시계
    const NAMES = /^(boardGlow|ItemScale$|ItemLight$|ItemOpacity$)/;
    function animations() {
        if (!screen.classList.contains('is-complete')) return [];
        const css = screen.getAnimations({ subtree: true }).filter(a => NAMES.test(a.animationName || ''));
        const masks = window.recommendFlow?.revealAnimations ? window.recommendFlow.revealAnimations() : [];
        const lift = window.itemLift ? window.itemLift.animations() : [];   // Type 3 아이템 인식 효과 (lift.js)
        return css.concat(masks, lift);
    }
    function applyScrub() {
        if (scrubTime === null) return;
        animations().forEach(a => { a.pause(); a.currentTime = scrubTime; });
    }

    // 완료(다시 재생 → 로딩 완료) 때 새로 생긴 애니메이션에도 멈춘 시점을 다시 적용
    new MutationObserver(applyScrub).observe(screen, { attributes: true, attributeFilter: ['class'] });

    window.boardGlow = {
        total,
        scrub(progress) {
            scrubTime = progress === null ? null : Math.min(1, Math.max(0, progress)) * total();
            // 재생바 끔: 멈춘 곳부터 이어 재생. 이미 끝난 시점이면 finish() — play() 는 끝에서 처음으로 되감아 다시 재생함
            if (scrubTime === null) animations().forEach(a => (a.currentTime >= a.effect.getComputedTiming().endTime ? a.finish() : a.play()));
            else applyScrub();
        },
    };
})();
