/* ════════════════════════════════════════════════════
   index.js — 코디 조합 캔버스 흐름
   상태는 .Screen 클래스로: (없음) 분석 중 → is-complete 추천 완료 → is-item-loading 다른 추천 중 → is-item-swapping 교체 중
     1. 분석 중    : CSS 만 (loading.css · surface.css · topglow.css). 결과 도착은 complete()
     2. 추천 완료  : complete() — 로딩 레이어 페이드 · 상의 · 신발 사선 마스크 등장 (reveal.css) · 섬광 글로우 1회(AIFlashGlow .is-playing) · 파형(wave.js)은 is-complete 를 보고 시작
     3. 다른 추천  : 캔버스 [추천] → startItemLoading() → 새 추천 도착 → completeItemLoading()
                    교체: swapItemImage() = 기존 페이드아웃 + revealWithMask() 사선 마스크 + playSwapLight() AI 컬러 빛
     다시 재생     : reset() — 처음(분석 중)으로 (프로토타입 확인용)
   실서비스: complete() · completeItemLoading() 을 결과가 오는 시점에 부르면 됨 (프로토타입은 [로딩 완료] 버튼 · 다른 추천은 2초 뒤 자동)
   ════════════════════════════════════════════════════ */
const screen = document.querySelector('.Screen');
const content = screen.querySelector('.Content');
const codiCanvas = screen.querySelector('.CodiCanvas');
const flashGlow = screen.querySelector('.CodiCanvas-flash');   // 섬광 글로우 (공통 컴포넌트 AIFlashGlow)
const topEl = codiCanvas.querySelector('.Top');
const shoesEl = codiCanvas.querySelector('.Shoes');
const retryButton = codiCanvas.querySelector('.CodiCanvas-retry');
const loadingLayer = screen.querySelector('.AILoading');
const button = screen.querySelector('.CompletionControl');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// [추천]마다 순환하는 추천 세트 (프로토타입용 목업, 실서비스는 서버 추천). 첫 세트는 HTML에 적힌 내용과 같습니다.
const itemSets = [
    {
        top: { src: 'src/img/canvas/top.webp', alt: 'EL ONEMORE 스몰로고 트랙 카라 티셔츠' },
        shoes: { src: 'src/img/canvas/shoes.webp', alt: '뉴발란스 574 그레이' },
    },
    {
        top: { src: 'src/img/canvas/top_2.webp', alt: '스트라이프 포켓 긴팔 티셔츠' },
        shoes: { src: 'src/img/canvas/shoes_2.webp', alt: '블랙 캔버스 스니커즈' },
    },
];
itemSets.forEach(set => { new Image().src = set.top.src; new Image().src = set.shoes.src; });
let itemSetIndex = 0;
let hideTimer;
let revealRun = 0;   // 다시 재생하면 올려서 진행 중인 첫 등장 마스크를 멈춤
const revealAnimations = new Set();   // 진행 중인 첫 등장 마스크 (재생바 확인용 · recommendFlow.revealAnimations)
let retryTimer;   // 다른 추천: 2초 뒤 새 아이템 자동 도착 (프로토타입 확인용 · 실서비스는 결과 도착 시점)

const currentSet = () => itemSets[itemSetIndex];

const cssText = name => getComputedStyle(screen).getPropertyValue(name).trim();
function timeValue(name) {
    const value = cssText(name);
    const number = parseFloat(value);
    return Number.isFinite(number) ? Math.max(0, number * (value.endsWith('ms') ? 1 : 1000)) : 0;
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

// ── 추천 완료 ──
function complete() {
    clearTimeout(hideTimer);
    screen.classList.add('is-complete');
    flashGlow.classList.add('is-playing');
    content.setAttribute('aria-busy', 'false');
    content.setAttribute('aria-label', '코디 조합 추천 결과');
    codiCanvas.removeAttribute('aria-hidden');
    button.textContent = '로딩 화면으로';
    if (reducedMotion.matches) { loadingLayer.hidden = true; return; }
    revealItems();
    hideTimer = setTimeout(() => { loadingLayer.hidden = true; }, timeValue('--loading-fade-duration'));
}

// 상의 · 신발 첫 등장: 사선 마스크 (확대 · 빛은 reveal.css)
function revealItems() {
    const run = revealRun;
    [topEl, shoesEl].forEach(el => {
        const image = el.querySelector('img');
        revealWithMask(image, run).then(() => clearMask(image));
    });
}

// ── 다른 추천 ──
// [추천] 탭: 현재 상의 · 신발 위에만 흰 쉬머를 반복 재생합니다 (분석 중 로딩은 다시 나오지 않음).
function startItemLoading() {
    clearTimeout(hideTimer);
    clearShimmerFades();   // 지난 교체의 쉬머 페이드아웃(투명도 0 유지) 정리 — 남겨 두면 이번 쉬머가 안 보임
    content.scrollTop = 0;
    [topEl, shoesEl].forEach(el => el.classList.remove('is-mask-swap'));
    screen.classList.add('is-item-loading');
    retryButton.disabled = true;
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

// 부드러운 사선 경계가 지나가며 이미지를 드러냅니다.
// run 을 주면 첫 등장(1s · 다시 재생으로 revealRun 이 바뀌면 멈춤), 없으면 다른 추천 교체(0.6s)
function revealWithMask(image, run) {
    const maskAngle = parseFloat(cssText('--item-mask-angle')) || 105;
    let easing = cssText('--item-mask-easing');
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
    const duration = timeValue(run !== undefined ? '--item-reveal-mask-duration' : '--item-swap-mask-duration');
    const effect = new KeyframeEffect(null, [], { duration, easing, fill: 'both' });
    const animation = new Animation(effect, document.timeline);
    if (run !== undefined) revealAnimations.add(animation);   // 첫 등장만: 재생바(wave.js)가 멈추고 시점을 옮길 수 있게
    setMask(image, 'linear-gradient(transparent, transparent)');   // 첫 프레임 전에 보이지 않게
    return new Promise(resolve => {
        const done = () => { revealAnimations.delete(animation); animation.cancel(); resolve(); };
        const draw = () => {
            if (run !== undefined && run !== revealRun) { done(); return; }
            const edge = start + (end - start) * (effect.getComputedTiming().progress ?? 0);
            setMask(image, `linear-gradient(${maskAngle}deg, #000 ${edge - feather / 2}px, transparent ${edge + feather / 2}px)`);
            // 재생바로 멈춘 동안(paused)은 끝 시점이어도 계속 그림 → 재생바를 앞뒤로 움직이면 그 시점 마스크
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
// 투명도 0 에 닿은 뒤에도 애니메이션을 끝내지 않고 길게 유지(SHIMMER_HOLD) — iPhone 사파리는 ::after 의 JS 애니메이션이 '끝나면'
// fill: 'forwards' 를 지키지 않고 아래 흐르던 쉬머 CSS(진하기 0.7)를 다시 보여 줌 → 교체가 끝날 때까지(약 0.2초) 흰 쉬머가 번쩍
// (시뮬레이터 녹화로 확인). 유지 중인 애니메이션은 다음 [추천] · 다시 재생 때 clearShimmerFades 가 뗌
const SHIMMER_HOLD = 60000;
function fadeShimmer(el) {
    try {
        const out = timeValue('--item-loading-light-out-duration');
        const fade = el.animate([
            { opacity: getComputedStyle(el, '::after').opacity, easing: cssText('--item-loading-light-out-easing') || 'ease' },
            { opacity: 0, offset: out / (out + SHIMMER_HOLD) },
            { opacity: 0 },
        ], {
            pseudoElement: '::after',
            duration: out + SHIMMER_HOLD,
            fill: 'forwards',
        });
        shimmerFades.add(fade);
    } catch { /* ::after 애니메이션을 못 쓰는 브라우저: 교체가 끝날 때 쉬머가 바로 꺼짐 */ }
}

// 새 아이템 위 AI 컬러 빛 (retry.css .ItemSwapLight · 0.6s) — 끝나면 뗌
function playSwapLight(el, src) {
    const light = document.createElement('span');
    light.className = 'ItemSwapLight';
    light.setAttribute('aria-hidden', 'true');
    light.style.setProperty('--item-silhouette', `url('${new URL(src, document.baseURI).href}')`);
    el.append(light);
    const animation = light.getAnimations()[0];
    const finished = animation ? animation.finished.catch(() => {}) : Promise.resolve();
    return finished.then(() => light.remove());
}

// 새 이미지는 사선 마스크 + AI 컬러 빛으로 등장하고(확대 없음), 기존 이미지는 마스크 없이 빠르게 페이드아웃합니다.
async function swapItemImage(el, item) {
    const oldImage = el.querySelector('img:not(.ItemSwapImage)');
    const newImage = oldImage.cloneNode();
    newImage.src = item.src;
    newImage.alt = item.alt;
    newImage.classList.add('ItemSwapImage');
    setMask(newImage, 'linear-gradient(transparent, transparent)');
    await newImage.decode().catch(() => {});
    el.prepend(newImage);
    fadeShimmer(el);   // 새 이미지가 준비된 뒤 기존 이미지 페이드 · 새 이미지 마스크와 같은 순간에 시작
    const fade = oldImage.animate({ opacity: [1, 0] }, {
        duration: timeValue('--item-swap-fade-duration'),
        easing: cssText('--item-swap-fade-easing') || 'ease',
        fill: 'forwards',
    });
    await Promise.all([revealWithMask(newImage), fade.finished.catch(() => {}), playSwapLight(el, item.src)]);
    oldImage.remove();
    newImage.classList.remove('ItemSwapImage');
    clearMask(newImage);
}

// 새 추천 도착: 바로 새 아이템을 마스크로 등장시킴 · 쉬머는 같은 속도로 계속 흐르며 마스크 동안 페이드아웃 (fadeShimmer)
async function completeItemLoading() {
    clearTimeout(retryTimer);
    if (screen.classList.contains('is-item-swapping')) return;
    itemSetIndex = (itemSetIndex + 1) % itemSets.length;
    const set = currentSet();
    const items = [[topEl, set.top], [shoesEl, set.shoes]];
    // 교체가 끝날 때까지 is-item-loading 을 그대로 둠 — 쉬머 CSS 애니메이션을 건드리면 iPhone 사파리가 쉬머를 1~2프레임 끊었다 다시 그려 튀어 보임
    // 쉬머 페이드아웃은 JS(fadeShimmer)로 위에 덧씌우고, 모양(--item-silhouette)도 교체가 끝난 뒤 바꿈
    screen.classList.add('is-item-swapping');
    button.textContent = '로딩 화면으로';
    if (reducedMotion.matches) {
        items.forEach(([el, item]) => applyItemImage(el, item));
    } else {
        await Promise.all(items.map(([el, item]) => swapItemImage(el, item)));
    }
    items.forEach(([el]) => el.classList.add('is-mask-swap'));
    screen.classList.remove('is-item-loading', 'is-item-swapping');
    // 쉬머 페이드아웃(JS · 투명도 0 유지)은 여기서 떼지 않음 — 쉬머 CSS 를 뗀 같은 순간에 같이 떼면
    // iPhone 사파리가 흰 쉬머를 진하기 0.7 로 약 0.2초 다시 그려 번쩍임 (시뮬레이터 녹화로 확인). 다음 [추천] · 다시 재생 때 뗌
    if (!reducedMotion.matches) items.forEach(([el, item]) => setSilhouette(el, item.src));   // 쉬머 모양도 쉬머를 뗀 뒤에 새 아이템으로
    retryButton.disabled = false;
}

// ── 다시 재생 (프로토타입 확인용): 처음 분석 중으로 ──
function reset() {
    clearTimeout(retryTimer);
    if (screen.classList.contains('is-item-swapping')) return;
    clearTimeout(hideTimer);
    clearShimmerFades();   // 남겨 두면 첫 등장 AI 컬러 빛(::after)이 안 보임
    revealRun += 1;
    itemSetIndex = 0;
    applyItemImage(topEl, currentSet().top);
    applyItemImage(shoesEl, currentSet().shoes);
    [topEl, shoesEl].forEach(el => {
        clearMask(el.querySelector('img'));
        el.classList.remove('is-mask-swap');
    });
    retryButton.disabled = false;
    screen.classList.add('is-resetting');
    screen.classList.remove('is-complete', 'is-item-loading');
    flashGlow.classList.remove('is-playing');
    loadingLayer.hidden = false;
    content.setAttribute('aria-busy', 'true');
    content.setAttribute('aria-label', '코디 조합 로딩');
    codiCanvas.setAttribute('aria-hidden', 'true');
    content.scrollTop = 0;
    button.textContent = '로딩 완료';
    void screen.offsetHeight;
    screen.classList.remove('is-resetting');
}

button.addEventListener('click', () => {
    if (screen.classList.contains('is-item-loading')) completeItemLoading();
    else if (screen.classList.contains('is-complete')) reset();
    else complete();
});
retryButton.addEventListener('click', startItemLoading);

// 프로토타입 확인용: 인덱스 카드 연결(src/js/options.js) · 재생바(wave.js)에서 씀
// state: 분석 중 · 추천 완료 · 다시 추천 중 (Screen 클래스 기준 · 인덱스 버튼 조건과 같은 글자)
window.recommendFlow = {
    complete() {
        if (screen.classList.contains('is-item-loading')) completeItemLoading();
        else if (!screen.classList.contains('is-complete')) complete();
    },
    replay: reset,
    retry() {   // 인덱스 [다시 추천] = 캔버스 [추천]
        if (screen.classList.contains('is-complete') && !screen.classList.contains('is-item-loading')) startItemLoading();
    },
    revealAnimations: () => [...revealAnimations],   // 재생바(wave.js)가 첫 등장 마스크도 같이 멈춤
    state() {
        if (screen.classList.contains('is-item-loading')) return '다시 추천 중';
        return screen.classList.contains('is-complete') ? '추천 완료' : '분석 중';
    },
    screen,
};
