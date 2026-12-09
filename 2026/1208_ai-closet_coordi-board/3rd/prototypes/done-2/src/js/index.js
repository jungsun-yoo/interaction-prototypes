/* ════════════════════════════════════════════════════
   index.js — 코디 조합 보드 흐름 (2nd: 추천이 끝난 뒤의 상황)
   상태는 .Screen 클래스로: is-complete 추천 완료(처음부터) → is-item-loading 다시 추천 중 → is-item-swapping 교체 중
     처음         : 보드가 다 보인 채 시작 (로딩 · 첫 등장 효과 없음 — HTML 에 is-complete)
     다시 추천    : 보드 [추천] → startItemLoading() → 새 추천 도착 → completeItemLoading()
     추천 아이템  : 기본 상의 · 신발 (팬츠 고정) · 인덱스 옵션 '고정 아이템' = 상의 면 하의 · 신발 (applyFixedItem)
                    교체: swapItemImage() = 기존 페이드아웃 + revealWithMask() 사선 마스크 + 아이템 파형(lift.js)
     처음으로     : reset() — 첫 추천 세트로 되돌림 (프로토타입 확인용)
   실서비스: completeItemLoading() 을 새 추천 결과가 오는 시점에 부르면 됨 (프로토타입은 2초 뒤 자동 · [로딩 완료] 버튼)
   ════════════════════════════════════════════════════ */
const screen = document.querySelector('.Screen');
const content = screen.querySelector('.Content');
const board = screen.querySelector('.Board');
const topEl = board.querySelector('.Top');
const pantsEl = board.querySelector('.Pants');
const shoesEl = board.querySelector('.Shoes');
const itemEls = { top: topEl, pants: pantsEl, shoes: shoesEl };
const boardRetry = board.querySelector('.BoardRetry');
const button = screen.querySelector('.CompletionControl');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// [추천]마다 순환하는 추천 세트 (프로토타입용 목업, 실서비스는 서버 추천). 첫 세트는 HTML에 적힌 내용과 같습니다.
const boardSets = [
    {
        top: { src: 'src/img/board/top.webp', alt: 'EL ONEMORE 스몰로고 트랙 카라 티셔츠' },
        pants: { src: 'src/img/board/pants.webp', alt: '커브드 이지 팬츠 (라이트 올리브)' },
        shoes: { src: 'src/img/board/shoes.webp', alt: '뉴발란스 574 그레이' },
    },
    {
        top: { src: 'src/img/board/top_2.webp', alt: '스트라이프 포켓 긴팔 티셔츠' },
        pants: { src: 'src/img/board/pants.webp', alt: '커브드 이지 팬츠 (라이트 올리브)' },   // 하의 다른 목업 이미지 없음 → 같은 팬츠
        shoes: { src: 'src/img/board/shoes_2.webp', alt: '블랙 캔버스 스니커즈' },
    },
];
boardSets.forEach(set => Object.values(set).forEach(item => { new Image().src = item.src; }));
let boardSetIndex = 0;
let retryTimer;   // 다른 추천: 2초 뒤 새 아이템 자동 도착 (프로토타입 확인용 · 실서비스는 결과 도착 시점)

const currentSet = () => boardSets[boardSetIndex];

// ── 고정 아이템 (인덱스 옵션 '고정 아이템', 프로토타입 확인용) ──
// 기본: 팬츠 고정(PDP 상품) · 상의 · 신발 추천 / 상의: 상의 고정 · 하의 · 신발 추천
// 추천 아이템은 .is-recommend → 다른 추천 쉬머(retry.css) · 교체 대상
let recommendKeys = ['top', 'shoes'];
const recommended = () => recommendKeys.map(key => itemEls[key]);
const fixedKey = () => (document.documentElement.dataset.fixedItem === 'top' ? 'top' : 'pants');
const pinNames = { top: '상의', pants: '팬츠', shoes: '신발' };
function applyFixedItem() {
    const fixed = fixedKey();
    recommendKeys = Object.keys(itemEls).filter(key => key !== fixed);
    Object.entries(itemEls).forEach(([key, el]) => {
        el.classList.toggle('is-recommend', key !== fixed);
        const pin = board.querySelector(`.BoardPin--${key}`);
        pin.src = `src/img/board/IconPin${key === fixed ? 'On' : 'Off'}.svg`;
        pin.alt = `${pinNames[key]} ${key === fixed ? '고정됨' : '고정 안 됨'}`;
    });
}

// CSS 시간 변수(ms) — calc(var(--opt-…) * 1ms) 처럼 인덱스 옵션으로 정한 값도 브라우저가 계산한 시간으로 읽음
const timeProbe = document.createElement('i');
timeProbe.hidden = true;
screen.append(timeProbe);
function timeValue(name) {
    timeProbe.style.transitionDuration = `var(${name})`;
    const seconds = parseFloat(getComputedStyle(timeProbe).transitionDuration);
    return Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : 0;
}

// CSS 변수 속 url()은 css 파일 기준으로 해석되므로 절대 경로로 넣습니다.
function setSilhouette(el, src) {
    el.style.setProperty('--item-silhouette', `url('${new URL(src, document.baseURI).href}')`);
}

function applyItemImage(el, item) {
    const image = el.querySelector('img');
    image.src = item.src;
    image.alt = item.alt;
    setSilhouette(el, item.src);
}

// ── 다시 추천 ──
// [추천] 탭: 보드 블러 없이 현재 상의 · 신발 위에만 로딩 쉬머를 반복 재생합니다.
function startItemLoading() {
    content.scrollTop = 0;
    recommended().forEach(el => el.classList.remove('is-mask-swap'));
    screen.classList.add('is-item-loading');
    boardRetry.disabled = true;
    button.textContent = '로딩 완료';
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
        if (screen.classList.contains('is-item-loading')) completeItemLoading();
    }, timeValue('--item-retry-auto-delay'));
}

function setMask(image, mask) {
    image.style.maskImage = mask;
    image.style.webkitMaskImage = mask;
}
function clearMask(image) {
    image.style.removeProperty('mask-image');
    image.style.removeProperty('-webkit-mask-image');
}

// 부드러운 사선 경계가 지나가며 새 이미지를 드러냅니다.
function revealWithMask(image) {
    const maskAngle = parseFloat(getComputedStyle(screen).getPropertyValue('--item-mask-angle')) || 105;
    let easing = getComputedStyle(screen).getPropertyValue('--item-mask-easing').trim();
    try { new KeyframeEffect(null, [], { easing }); } catch { easing = 'ease'; }
    const angle = maskAngle * Math.PI / 180;
    const x = Math.abs(Math.sin(angle));
    const y = Math.abs(Math.cos(angle));
    const width = image.clientWidth;
    const height = image.clientHeight;
    const length = width * x + height * y;
    const feather = width * 3 * x + height * y;
    const start = -feather / 2 - 1;
    const end = length + feather / 2 + 1;
    const effect = new KeyframeEffect(null, [], { duration: timeValue('--item-swap-mask-duration'),
        easing, fill: 'both' });
    const animation = new Animation(effect, document.timeline);
    setMask(image, 'linear-gradient(transparent, transparent)');   // 첫 프레임 전에 보이지 않게
    return new Promise(resolve => {
        const done = () => { animation.cancel(); resolve(); };
        const draw = () => {
            const edge = start + (end - start) * (effect.getComputedTiming().progress ?? 0);
            setMask(image, `linear-gradient(${maskAngle}deg, #000 ${edge - feather / 2}px, transparent ${edge + feather / 2}px)`);
            if (animation.playState !== 'finished') requestAnimationFrame(draw);
            else done();
        };
        animation.play();
        requestAnimationFrame(draw);
    });
}

// 쉬머(::after)를 지금 투명도에서 0 으로 — CSS 쉬머 애니메이션은 그대로 흐르게 두고 그 위에 덧씌움 (스크립트 애니메이션이 CSS 보다 우선)
const shimmerFades = new Set();
function clearShimmerFades() {
    shimmerFades.forEach(a => a.cancel());
    shimmerFades.clear();
}
function fadeShimmer(el) {
    try {
        shimmerFades.add(el.animate({ opacity: [getComputedStyle(el, '::after').opacity, 0] }, {
            pseudoElement: '::after',
            duration: timeValue('--item-loading-light-out-duration'),
            easing: getComputedStyle(screen).getPropertyValue('--item-loading-light-out-easing').trim() || 'ease',
            fill: 'forwards',
        }));
    } catch { /* ::after 애니메이션을 못 쓰는 브라우저: 교체가 끝날 때 쉬머가 바로 꺼짐 */ }
}

// 새 이미지는 사선 마스크로 등장하고, 기존 이미지는 마스크 없이 빠르게 페이드아웃합니다.
async function swapItemImage(el, item) {
    const oldImage = el.querySelector('img:not(.ItemSwapImage)');
    const newImage = oldImage.cloneNode();
    newImage.src = item.src;
    newImage.alt = item.alt;
    newImage.classList.add('ItemSwapImage');
    setMask(newImage, 'linear-gradient(transparent, transparent)');
    await newImage.decode().catch(() => {});
    el.prepend(newImage);
    fadeShimmer(el);
    window.itemLift?.play(el, { image: newImage });   // 아이템 파형: 새 아이템 중앙에서 물결
    // 새 이미지가 준비된 뒤 기존 이미지 페이드 · 새 이미지 마스크와 같은 순간에 시작
    const fade = oldImage.animate({ opacity: [1, 0] }, {
        duration: timeValue('--item-swap-fade-duration'),
        easing: getComputedStyle(screen).getPropertyValue('--item-swap-fade-easing').trim() || 'ease',
        fill: 'forwards',
    });
    await Promise.all([revealWithMask(newImage), fade.finished.catch(() => {})]);
    oldImage.remove();
    newImage.classList.remove('ItemSwapImage');
    clearMask(newImage);
}

// 새 추천 도착: 바로 새 아이템을 마스크로 등장시킴 · 쉬머는 같은 속도로 계속 흐르며 마스크 동안 페이드아웃 (fadeShimmer)
async function completeItemLoading() {
    clearTimeout(retryTimer);
    if (screen.classList.contains('is-item-swapping')) return;
    boardSetIndex = (boardSetIndex + 1) % boardSets.length;
    const set = currentSet();
    const items = recommendKeys.map(key => [itemEls[key], set[key]]);
    // 교체가 끝날 때까지 is-item-loading 을 그대로 둠 — 쉬머 CSS 애니메이션을 건드리면 iPhone 사파리가 쉬머를 1~2프레임 끊었다 다시 그려 튀어 보임
    // 쉬머 페이드아웃은 JS(fadeShimmer)로 위에 덧씌우고, 모양(--item-silhouette)도 교체가 끝난 뒤 바꿈
    screen.classList.add('is-item-swapping');
    button.textContent = '처음으로';
    if (reducedMotion.matches) {
        items.forEach(([el, item]) => applyItemImage(el, item));
    } else {
        await Promise.all(items.map(([el, item]) => swapItemImage(el, item)));
        items.forEach(([el, item]) => setSilhouette(el, item.src));
    }
    items.forEach(([el]) => el.classList.add('is-mask-swap'));
    screen.classList.remove('is-item-loading', 'is-item-swapping');
    clearShimmerFades();   // 쉬머 페이드아웃(JS) 정리 — 남겨 두면 투명도 0 이 계속 덮여 다음 [추천] 때 쉬머가 안 보임
    boardRetry.disabled = false;
}

// ── 처음으로 (프로토타입 확인용): 첫 추천 세트 · 추천 완료 화면 ──
function reset() {
    clearTimeout(retryTimer);
    if (screen.classList.contains('is-item-swapping')) return;
    window.itemLift?.cancelAll();
    boardSetIndex = 0;
    Object.entries(itemEls).forEach(([key, el]) => {
        applyItemImage(el, currentSet()[key]);
        clearMask(el.querySelector('img'));
        el.classList.remove('is-mask-swap');
    });
    boardRetry.disabled = false;
    screen.classList.remove('is-item-loading');
    content.scrollTop = 0;
    button.textContent = '처음으로';
}

button.addEventListener('click', () => {
    if (screen.classList.contains('is-item-loading')) completeItemLoading();
    else reset();
});
boardRetry.addEventListener('click', startItemLoading);

// 고정 아이템을 바꾸면 처음 추천 세트로
applyFixedItem();
window.addEventListener('proto-options', () => {
    if (recommendKeys.includes(fixedKey())) { applyFixedItem(); reset(); }
});

// 인덱스 옵션 연결(src/js/options.js)에서 쓰는 함수
// state: 추천 완료 · 다시 추천 중 (Screen 클래스 기준)
window.recommendFlow = {
    retry() { if (!screen.classList.contains('is-item-loading') && !boardRetry.disabled) startItemLoading(); },
    complete() { if (screen.classList.contains('is-item-loading')) completeItemLoading(); },
    replay: reset,
    state() { return screen.classList.contains('is-item-loading') ? '다시 추천 중' : '추천 완료'; },
    screen,
};
