const items = [...document.querySelectorAll('.Loading')];
const completedAssets = [...document.querySelectorAll('.CompleteImage, .CompleteInfo img')];
const button = document.querySelector('.Button');
const completeTrigger = document.querySelector('.CompleteTrigger');
const label = button.querySelector('.ButtonLabel');
const spinner = button.querySelector('.dynamicLoading');
const content = document.querySelector('.Content');
const section = document.querySelector('.ItemSection');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let progressFrame;
let completionTimer;
let isCompleting = false;
let loadingOnly = false;   // 로딩만 보기: 자동 완료 없이 로딩 화면 유지 (인덱스 옵션 · src/js/options.js)

// 상태가 바뀌면 알림: loading(로딩 중) · done(로딩 완료)
function emitState(state) {
    document.dispatchEvent(new CustomEvent('analysis:state', { detail: { state } }));
}

function updateProgress(percent) {
    label.textContent = `${percent}% 완료`;
    button.setAttribute('aria-label', `아이템 분석 ${percent}% 완료`);
}

function stopProgress() {
    cancelAnimationFrame(progressFrame);
    clearTimeout(completionTimer);
}

function startProgress() {
    stopProgress();
    updateProgress(0);
    if (loadingOnly) return;
    const styles = getComputedStyle(document.documentElement);
    const loadingDuration = getDuration(styles, '--analysis-loading-duration', 5000);
    if (loadingDuration === 0) {
        completeLoading();
        return;
    }
    const started = performance.now();
    const update = now => {
        const percent = Math.min(Math.floor((now - started) / loadingDuration * 100), 100);
        updateProgress(percent);
        if (percent < 100) progressFrame = requestAnimationFrame(update);
        else completeLoading();
    };
    progressFrame = requestAnimationFrame(update);
    completionTimer = setTimeout(completeLoading, loadingDuration);
}

// CSS 시간 값을 ms로 변환합니다 (분석 시간). 잘못된 값은 기본값을 사용합니다.
function getDuration(styles, property, fallback) {
    const time = styles.getPropertyValue(property).trim().match(/^([+]?(?:\d+\.?\d*|\.\d+))(ms|s)$/);
    const duration = time ? Number(time[1]) * (time[2] === 's' ? 1000 : 1) : NaN;
    return Number.isFinite(duration) ? duration : fallback;
}

// 완료 교체: 완료 이미지 사선 마스크 등장(thumbnail.js) + 원본·이너글로우 페이드(thumbnail.css) + 스켈레톤 즉시 교체(skeleton.css)
async function revealComplete() {
    const transitions = reducedMotion.matches ? [] : [window.ThumbnailReveal.revealAll(items.map(item => item.querySelector('.CompleteImage')))];
    // 스켈레톤과 완료 정보는 CSS에서 즉시 교체합니다.
    document.body.classList.add('is-revealing');
    // 마스크보다 긴 로딩 페이드도 끝까지 재생한 뒤 로딩 이펙트를 숨깁니다.
    document.querySelectorAll('.OriginalImage, .AILoading').forEach(element => {
        element.getAnimations().forEach(animation => {
            transitions.push(animation.finished.catch(() => {}));
        });
    });
    await Promise.all(transitions);
    document.body.classList.add('is-complete');
    items.forEach((item, index) => {
        item.querySelector('.CompleteImage').removeAttribute('aria-hidden');
        item.querySelector('.OriginalImage').setAttribute('aria-hidden', 'true');
        item.setAttribute('aria-busy', 'false');
        item.setAttribute('aria-label', `아이템 ${index + 1} 정보 분석 완료`);
    });
    content.setAttribute('aria-label', '이미지 분석 결과');
    section.setAttribute('aria-busy', 'false');
    section.setAttribute('aria-label', '분석 완료된 아이템');
    spinner.hidden = true;
    label.textContent = '3개 아이템 등록하기';
    button.disabled = false;
    button.setAttribute('aria-busy', 'false');
    button.setAttribute('aria-label', '3개 아이템 등록하기');
}

function replayLoading() {
    document.body.classList.add('is-resetting');
    document.body.classList.remove('is-revealing', 'is-complete');
    items.forEach((item, index) => {
        item.querySelector('.CompleteImage').setAttribute('aria-hidden', 'true');
        item.querySelector('.OriginalImage').removeAttribute('aria-hidden');
        item.setAttribute('aria-busy', 'true');
        item.setAttribute('aria-label', `아이템 ${index + 1} 정보 분석 중`);
    });
    content.setAttribute('aria-label', '이미지 분석 중');
    section.setAttribute('aria-busy', 'true');
    section.setAttribute('aria-label', '분석 중인 아이템');
    spinner.hidden = false;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    completeTrigger.textContent = '로딩 완료';
    // 초기 스타일을 적용한 다음 다음 완료 전환의 CSS 애니메이션을 복원합니다.
    void document.body.offsetHeight;
    document.body.classList.remove('is-resetting');
    emitState('loading');
    startProgress();
}

// 수동 완료와 자동 완료는 같은 경로를 사용하며, 이미지 디코딩 후 전환합니다.
async function completeLoading() {
    if (isCompleting || document.body.classList.contains('is-complete')) return;
    isCompleting = true;
    stopProgress();
    updateProgress(100);
    completeTrigger.disabled = true;
    completeTrigger.setAttribute('aria-busy', 'true');
    completeTrigger.textContent = '완료 중…';
    try {
        await Promise.all(completedAssets.map(image => image.decode()));
        await revealComplete();
        completeTrigger.textContent = '다시 재생';
    } catch {
        spinner.hidden = true;
        label.textContent = '이미지를 불러오지 못했어요. 새로고침해 주세요';
        button.setAttribute('aria-busy', 'false');
        button.setAttribute('aria-label', label.textContent);
        completeTrigger.textContent = '완료 실패';
    } finally {
        isCompleting = false;
        completeTrigger.disabled = false;
        completeTrigger.setAttribute('aria-busy', 'false');
    }
    // 완료 처리가 다 끝난 뒤 알림 (알림을 받고 바로 다시 재생해도 막히지 않게)
    if (document.body.classList.contains('is-complete')) emitState('done');
}

completeTrigger.addEventListener('click', () => {
    if (isCompleting) return;
    if (document.body.classList.contains('is-complete')) replayLoading();
    else completeLoading();
});

// 인덱스 옵션 연결(src/js/options.js)에서 쓰는 함수
window.thumbAnalysis = {
    complete: completeLoading,
    replay: () => { if (!isCompleting) replayLoading(); },
    isComplete: () => document.body.classList.contains('is-complete'),
    setLoadingOnly: on => { loadingOnly = !!on; },
};

// 분석 진행은 화면이 보인 뒤 시작 (common.js 페이지 로딩)
(window.protoReady || Promise.resolve()).then(startProgress);
