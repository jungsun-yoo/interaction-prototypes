/* ════════════════════════════════════════════════════
   index.js — 아이템 변경 흐름 (최종 공유본 src/index.js 그대로, 이미지 이름만 최적화 결과에 맞춤)
   ① 보드 상의 탭 → 바텀시트 열림 (.Page.is-changing · 스크롤 맨 위로 복귀)
   ② 상품 선택 → 보드 상의를 바로 그 상품으로 바꿔 보여 줌 · [변경 완료] 켜짐
   ③ [변경 완료] → 바뀐 상의 유지 / 닫기 · Esc → 원래 상의로 되돌림 → 바텀시트 닫힘 (.Page.is-closing)
   ════════════════════════════════════════════════════ */
// 바꿀 상의 이미지 (목록 1~6번). 이미지 최적화로 형식이 섞여 있음 (png · webp)
const ITEM_TOP_FILES = ['ItemTop_1.png', 'ItemTop_2.webp', 'ItemTop_3.png', 'ItemTop_4.webp', 'ItemTop_5.webp', 'ItemTop_6.png'];

const page = document.querySelector('.Page');
const topTrigger = page.querySelector('.Board-item--top');
const appbar = page.querySelector('.Appbar');
const content = page.querySelector('.Content');
const fadingElements = page.querySelectorAll('.Board-pin, .Board-tagButtons, .Board-reImage, .AISection, .RecommendationContent');

const sheet = page.querySelector('.BottomSheet');
const closeButton = sheet.querySelector('.BottomSheet-close');
let scrollFrame = 0;
let closeTimer = 0;
let state = 'closed';
const topImage = topTrigger.querySelector('img');
const itemChoices = sheet.querySelectorAll('input[name="replacement-item"]');
const completeButton = sheet.querySelector('.ButtonFloating-button');
const imageAttributes = ['src', 'alt', 'width', 'height'];
let originalTopImage = null;

function syncSelectedItemMask() {
    topTrigger.style.setProperty('--selected-item-image', `url("${topImage.src}")`);
}
syncSelectedItemMask();

function clearItemSelection() {
    itemChoices.forEach((choice) => { choice.checked = false; });
    completeButton.disabled = true;
}

itemChoices.forEach((choice) => {
    choice.addEventListener('change', () => {
        if (state !== 'open' || !choice.checked) return;
        const itemNumber = Number(choice.value);
        if (!Number.isInteger(itemNumber) || itemNumber < 1 || itemNumber > 6) return;
        topImage.src = `./src/img/${ITEM_TOP_FILES[itemNumber - 1]}`;
        topImage.alt = `추천 상의 ${itemNumber}`;
        syncSelectedItemMask();
        completeButton.disabled = false;
    });
});

// 앱바와 같은 CSS 시간·이징으로 스크롤 위치를 매 프레임 보간합니다.
function returnScrollToTop() {
    const styles = getComputedStyle(appbar);
    const durationValue = styles.transitionDuration.split(',')[0].trim();
    const duration = parseFloat(durationValue) * (durationValue.endsWith('ms') ? 1 : 1000);
    // 브라우저가 CSS 이징을 계산하므로 ease·linear·cubic-bezier 모두 동기화됩니다.
    const effect = new KeyframeEffect(null, [], {
        duration,
        easing: styles.transitionTimingFunction,
        fill: 'both',
    });
    const easingClock = new Animation(effect);
    const start = { top: content.scrollTop, left: content.scrollLeft, windowX: window.scrollX, windowY: window.scrollY };
    const startedAt = performance.now();
    const tick = (now) => {
        const progress = duration > 0 ? Math.min(1, (now - startedAt) / duration) : 1;
        easingClock.currentTime = progress * duration;
        const remaining = progress === 1 ? 0 : 1 - effect.getComputedTiming().progress;
        content.scrollTo({ top: start.top * remaining, left: start.left * remaining, behavior: 'instant' });
        window.scrollTo({ top: start.windowY * remaining, left: start.windowX * remaining, behavior: 'instant' });
        if (progress < 1) scrollFrame = requestAnimationFrame(tick);
        else page.classList.add('is-scroll-settled');
    };
    scrollFrame = requestAnimationFrame(tick);
}

function setBackgroundHidden(hidden) {
    [appbar, ...fadingElements].forEach((element) => {
        element.inert = hidden;
        if (hidden) element.setAttribute('aria-hidden', 'true');
        else element.removeAttribute('aria-hidden');
    });
}

topTrigger.addEventListener('click', () => {
    if (state !== 'closed') return;
    syncSelectedItemMask();
    originalTopImage = Object.fromEntries(imageAttributes.map((name) => [name, topImage.getAttribute(name)]));
    clearItemSelection();
    state = 'open';
    clearTimeout(closeTimer);
    page.classList.remove('is-closing', 'is-scroll-settled');
    sheet.hidden = false;
    sheet.inert = false;
    // 숨김을 해제한 뒤 화면 아래쪽 시작 위치를 확정합니다.
    void sheet.offsetHeight;
    document.documentElement.classList.add('is-scroll-locked');
    page.classList.add('is-changing');
    sheet.classList.add('is-open');
    returnScrollToTop();
    setBackgroundHidden(true);
    closeButton.focus({ preventScroll: true });
});

function closeSheet(commit = false) {
    if (state !== 'open') return;
    state = 'closing';
    if (!commit && originalTopImage) {
        imageAttributes.forEach((name) => {
            const value = originalTopImage[name];
            if (value === null) topImage.removeAttribute(name);
            else topImage.setAttribute(name, value);
        });
    }
    syncSelectedItemMask();
    clearItemSelection();
    cancelAnimationFrame(scrollFrame);
    page.classList.add('is-closing');
    page.classList.remove('is-changing', 'is-scroll-settled');
    sheet.classList.remove('is-open');
    const value = getComputedStyle(sheet).transitionDuration.split(',')[0].trim();
    const duration = parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
    // 등장 도중 닫아도 닫힘 시간·이징에 맞춰 스크롤 복귀를 마칩니다.
    returnScrollToTop();
    closeTimer = setTimeout(() => {
        if (state !== 'closing') return;
        cancelAnimationFrame(scrollFrame);
        content.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        sheet.hidden = true;
        sheet.inert = true;
        page.classList.remove('is-closing', 'is-scroll-settled');
        document.documentElement.classList.remove('is-scroll-locked');
        setBackgroundHidden(false);
        state = 'closed';
        topTrigger.focus({ preventScroll: true });
    }, (Number.isFinite(duration) ? duration : 450) + 30);

}

closeButton.addEventListener('click', () => closeSheet());
completeButton.addEventListener('click', () => {
    if (!completeButton.disabled) closeSheet(true);
});

sheet.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        event.preventDefault();
        closeSheet();
    }
});
