/* ════════════════════════════════════════════════════
   index.js — 아이템 추천 영역 로딩 흐름 (가이드 interaction-guide.md 장 번호)
   상태는 .Screen 클래스로: (없음) 분석 중 → is-complete 추천 완료 → is-item-loading 다른 추천 중 → is-item-swapping 교체 중
     분석 중      : CSS 만 (loading.css). 결과 도착은 complete()
     추천 완료    : complete() — 로딩 레이어 페이드(1·2장) · 아이템 등장(2장) · 타이틀(3장) · 추천글 타이핑(4장)
     다른 추천    : 보드 [다른 추천] → startItemLoading() (5-1) → 새 추천 도착 → completeItemLoading() (5-2)
                    교체: swapItemImage() = 기존 페이드아웃 + revealWithMask() 사선 마스크
     다시 재생    : reset() — 처음(분석 중)으로 (프로토타입 확인용)
   실서비스: complete() · completeItemLoading() 을 결과가 오는 시점에 부르면 됨 (프로토타입은 [로딩 완료] 버튼)
   ════════════════════════════════════════════════════ */
const screen = document.querySelector('.Screen');
const content = screen.querySelector('.Content');
const board = screen.querySelector('.Board');
const hatEl = board.querySelector('.Hat');
const shoesEl = board.querySelector('.Shoes');
const boardRetry = board.querySelector('.BoardRetry');
const loadingLayers = screen.querySelectorAll('.AILoading, .Dim');
const aiSection = screen.querySelector('.AISection');
const description = screen.querySelector('.AIDescription');
const titleIcon = screen.querySelector('.AITitle .AIIcon');
const button = screen.querySelector('.CompletionControl');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// 다른 추천마다 순환하는 추천 세트 (프로토타입용 목업, 실서비스는 서버 추천). 첫 세트는 HTML에 적힌 내용과 같습니다.
const boardSets = [
    {
        hat: { src: 'src/img/board/hat.png', alt: '블랙 캡' },
        shoes: { src: 'src/img/board/shoes.png', alt: '그레이 스니커즈' },
        description: description.textContent,
    },
    {
        hat: { src: 'src/img/board/hat_2.png', alt: '네이비 캡' },
        shoes: { src: 'src/img/board/shoes_2.png', alt: '라이트 그레이 스니커즈' },
        description: '그레이 상의와 카키 팬츠 조합에, 네이비 캡으로 차분한 포인트를 주고 밝은 그레이 스니커즈로 톤을 가볍게 맞췄어요. 은은한 톤 대비라 데일리 캐주얼로 부담 없이 입기 좋아요.',
    },
];
boardSets.forEach(set => { new Image().src = set.hat.src; new Image().src = set.shoes.src; });
let boardSetIndex = 0;
let hideTimer;
let typingTimer;

const currentSet = () => boardSets[boardSetIndex];

function timeValue(name) {
    const value = getComputedStyle(screen).getPropertyValue(name).trim();
    const number = parseFloat(value);
    return Number.isFinite(number) ? Math.max(0, number * (value.endsWith('ms') ? 1 : 1000)) : 0;
}

function stopTimers() {
    clearTimeout(hideTimer);
    clearTimeout(typingTimer);
}

// ── 3장 AI 타이틀 아이콘: 등장 → 반복 ──
function startTitleLoop() {
    if (!screen.classList.contains('is-complete')) return;
    titleIcon.classList.remove('is-enterance');
    titleIcon.classList.add('is-loop');
}

function startTitleMotion() {
    titleIcon.classList.remove('is-loop');
    titleIcon.classList.add('is-enterance');
    if (reducedMotion.matches || timeValue('--ai-title-icon-enter-duration') === 0) startTitleLoop();
}

titleIcon.addEventListener('animationend', event => {
    if (event.target === titleIcon && event.animationName === 'AITitle-iconEnteranceRotate'
        && titleIcon.classList.contains('is-enterance')) startTitleLoop();
});

function finishImmediately() {
    stopTimers();
    startTitleLoop();
    loadingLayers.forEach(layer => { layer.hidden = true; });
    description.classList.remove('is-preparing');
    description.textContent = currentSet().description;
}

// ── 4장 추천글: 스켈레톤 → 타이핑 ──
// 접근성용 전체 문구를 유지하면서 화면의 글자만 순서대로 표시합니다.
function startTypingAnimation() {
    const text = currentSet().description;
    description.classList.remove('is-preparing');
    if (reducedMotion.matches) {
        description.textContent = text;
        return;
    }
    const characters = Array.from(text);
    const accessibleText = document.createElement('span');
    accessibleText.className = 'DescriptionAccessibleText';
    accessibleText.textContent = text;
    const skeleton = document.createElement('span');
    skeleton.className = 'DescriptionSkeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    for (let line = 0; line < 3; line++) {
        const bar = document.createElement('span');
        bar.className = 'DescriptionSkeleton-line';
        skeleton.append(bar);
    }
    const visualText = document.createElement('span');
    visualText.setAttribute('aria-hidden', 'true');
    description.replaceChildren(accessibleText, skeleton, visualText);
    description.classList.add('is-preparing');
    const interval = timeValue('--description-typing-interval');
    let index = 0;
    const typeNext = () => {
        if (index === 0) {
            description.classList.remove('is-preparing');
            skeleton.remove();
        }
        if (!interval) { visualText.textContent = text; return; }
        visualText.append(characters[index++]);
        if (index < characters.length) typingTimer = setTimeout(typeNext, interval);
    };
    typingTimer = setTimeout(typeNext, timeValue('--ai-module-reveal-duration') + timeValue('--description-typing-delay'));
}

// CSS 변수 속 url()은 css/layout.css 기준으로 해석되므로 절대 경로로 넣습니다.
function setSilhouette(el, src) {
    el.style.setProperty('--item-silhouette', `url('${new URL(src, document.baseURI).href}')`);
}

function applyItemImage(el, item) {
    const image = el.querySelector('img');
    image.src = item.src;
    image.alt = item.alt;
    setSilhouette(el, item.src);
}

// ── 2장 추천 완료 ──
function complete() {
    stopTimers();
    startTypingAnimation();
    screen.classList.add('is-complete');
    startTitleMotion();
    content.setAttribute('aria-busy', 'false');
    content.setAttribute('aria-label', '코디 조합 추천 결과');
    board.removeAttribute('aria-hidden');
    aiSection.removeAttribute('aria-hidden');
    aiSection.inert = false;
    button.textContent = '다시 재생';
    if (reducedMotion.matches) { finishImmediately(); return; }
    hideTimer = setTimeout(() => loadingLayers.forEach(layer => { layer.hidden = true; }), timeValue('--loading-fade-duration'));
}

// ── 5장 다른 추천 ──
// 5-1 [다른 추천] 탭: 보드 블러 없이 현재 모자·신발 위에만 로딩 쉬머를 반복 재생합니다.
function startItemLoading() {
    stopTimers();
    content.scrollTop = 0;
    [hatEl, shoesEl].forEach(el => el.classList.remove('is-mask-swap'));
    screen.classList.add('is-item-loading');
    boardRetry.disabled = true;
    button.textContent = '로딩 완료';
}

function setMask(image, mask) {
    image.style.maskImage = mask;
    image.style.webkitMaskImage = mask;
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
    const effect = new KeyframeEffect(null, [], { duration: timeValue('--item-mask-duration'), easing, fill: 'both' });
    const animation = new Animation(effect, document.timeline);
    return new Promise(resolve => {
        const draw = () => {
            const edge = start + (end - start) * (effect.getComputedTiming().progress ?? 0);
            setMask(image, `linear-gradient(${maskAngle}deg, #000 ${edge - feather / 2}px, transparent ${edge + feather / 2}px)`);
            if (animation.playState !== 'finished') requestAnimationFrame(draw);
            else { animation.cancel(); resolve(); }
        };
        animation.play();
        requestAnimationFrame(draw);
    });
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
    const fade = oldImage.animate({ opacity: [1, 0] }, {
        duration: timeValue('--item-swap-fade-duration'),
        easing: getComputedStyle(screen).getPropertyValue('--item-swap-fade-easing').trim() || 'ease',
        fill: 'forwards',
    });
    await Promise.all([revealWithMask(newImage), fade.finished.catch(() => {})]);
    oldImage.remove();
    newImage.classList.remove('ItemSwapImage');
    newImage.style.removeProperty('mask-image');
    newImage.style.removeProperty('-webkit-mask-image');
}

// 5-2 새 추천 도착: 로딩 쉬머를 멈추고 새 아이템을 마스크로 등장시키며 추천 문구를 다시 재생합니다.
async function completeItemLoading() {
    if (screen.classList.contains('is-item-swapping')) return;
    stopTimers();
    boardSetIndex = (boardSetIndex + 1) % boardSets.length;
    const set = currentSet();
    const items = [[hatEl, set.hat], [shoesEl, set.shoes]];
    items.forEach(([el, item]) => {
        el.classList.add('is-mask-swap');
        setSilhouette(el, item.src);
    });
    screen.classList.remove('is-item-loading');
    screen.classList.add('is-item-swapping');
    startTitleMotion();
    startTypingAnimation();
    button.textContent = '다시 재생';
    if (reducedMotion.matches) {
        items.forEach(([el, item]) => applyItemImage(el, item));
    } else {
        await Promise.all(items.map(([el, item]) => swapItemImage(el, item)));
    }
    screen.classList.remove('is-item-swapping');
    boardRetry.disabled = false;
}

// ── 다시 재생 (프로토타입 확인용): 처음 분석 중으로 ──
function reset() {
    if (screen.classList.contains('is-item-swapping')) return;
    stopTimers();
    boardSetIndex = 0;
    applyItemImage(hatEl, currentSet().hat);
    applyItemImage(shoesEl, currentSet().shoes);
    [hatEl, shoesEl].forEach(el => el.classList.remove('is-mask-swap'));
    boardRetry.disabled = false;
    screen.classList.add('is-resetting');
    screen.classList.remove('is-complete', 'is-item-loading');
    titleIcon.classList.remove('is-enterance', 'is-loop');
    loadingLayers.forEach(layer => { layer.hidden = false; });
    content.setAttribute('aria-busy', 'true');
    content.setAttribute('aria-label', '코디 조합 로딩');
    board.setAttribute('aria-hidden', 'true');
    aiSection.setAttribute('aria-hidden', 'true');
    aiSection.inert = true;
    description.classList.remove('is-preparing');
    description.textContent = currentSet().description;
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
boardRetry.addEventListener('click', startItemLoading);
reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && screen.classList.contains('is-complete')) finishImmediately();
});

// 인덱스 옵션 연결(src/js/options.js)에서 쓰는 함수
// state: 분석 중 · 추천 완료 · 다른 추천 중 (Screen 클래스 기준)
window.recommendFlow = {
    complete() {
        if (screen.classList.contains('is-item-loading')) completeItemLoading();
        else if (!screen.classList.contains('is-complete')) complete();
    },
    replay: reset,
    state() {
        if (screen.classList.contains('is-item-loading')) return '다른 추천 중';
        return screen.classList.contains('is-complete') ? '추천 완료' : '분석 중';
    },
    screen,
};
