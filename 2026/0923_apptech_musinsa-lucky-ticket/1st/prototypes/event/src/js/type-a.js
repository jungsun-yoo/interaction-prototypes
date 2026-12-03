/* Event A타입 · 스크래치
   - 카드를 누른 채 한 번에 50% 이상(SCRATCH_THRESHOLD) 긁고 떼면 결과 화면으로 (EventResult.enter, result.js)
   - 덜 긁고 떼면 카드를 처음 상태로 되돌림 */
(() => {
    'use strict';

    const motionEasing = MDSMotion.easing; // MDS 이징 토큰 → WAAPI 용 값 (mds-motion.js)
    const canvas = document.getElementById('scratchCanvas');
    const context = canvas.getContext('2d');
    const scratchContainer = document.querySelector('.scratch_container');
    const scratchInner = document.querySelector('.scratch_inner');
    const scratchImage = new Image();
    const SCRATCH_RADIUS = 40; // 긁는 브러시 반지름 (픽셀 단위)
    const SCRATCH_THRESHOLD = 50; // 긁힌 영역 비율 임계값 (퍼센트 단위)

    let isExiting = false;
    let isReady = false;
    let activePointerId = null;
    let previousPoint = null;

    // 스크래치 캔버스 초기화
    function initializeScratchCanvas() {
        if (!context) throw new Error('Canvas is unavailable');
        const pixelRatio = window.devicePixelRatio || 1;
        canvas.width = Math.round(canvas.clientWidth * pixelRatio);
        canvas.height = Math.round(canvas.clientHeight * pixelRatio);
        context.drawImage(scratchImage, 0, 0, canvas.width, canvas.height);
        canvas.style.backgroundImage = 'none';
        isReady = true;
    }

    // 스크래치 이미지를 준비합니다.
    function initializeScratch() {
        scratchImage.src = './src/img/type-a/scratch.png';

        // 이미지 준비 전에는 isReady를 false로 유지하여 빈 캔버스를 긁지 못하게 합니다.
        const imageReady = scratchImage.decode
            ? scratchImage.decode()
            : new Promise((resolve, reject) => {
                if (scratchImage.complete) {
                    if (scratchImage.naturalWidth) resolve();
                    else reject(new Error('Image loading failed'));
                    return;
                }
                scratchImage.onload = resolve;
                scratchImage.onerror = () => reject(new Error('Image loading failed'));
            });
        return imageReady.then(initializeScratchCanvas).catch(error => {
            console.error('Scratch image could not be prepared:', error);
        });
    }

    function eraseAt(event) {
        const bounds = canvas.getBoundingClientRect();
        const point = {
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top,
        };

        // 고해상도 화면에서도 좌표 · 브러시 크기는 CSS 픽셀 기준
        context.setTransform(canvas.width / bounds.width, 0, 0,
            canvas.height / bounds.height, 0, 0);
        context.globalCompositeOperation = 'destination-out';
        context.lineWidth = SCRATCH_RADIUS * 2;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.beginPath();
        if (previousPoint) {
            context.moveTo(previousPoint.x, previousPoint.y);
            context.lineTo(point.x, point.y);
            context.stroke();
        } else {
            context.arc(point.x, point.y, SCRATCH_RADIUS, 0, Math.PI * 2);
            context.fill();
        }
        previousPoint = point;
    }

    function calcScratched() {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        for (let index = 3; index < pixels.length; index += 4) {
            if (pixels[index] === 0) cleared++;
        }
        return Number(((cleared / (canvas.width * canvas.height)) * 100).toFixed(1));
    }

    function resetCanvas() {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalCompositeOperation = 'source-over';
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(scratchImage, 0, 0, canvas.width, canvas.height);
    }

    function finishScratch(event) {
        if (activePointerId === null) return;
        if (event && event.pointerId !== activePointerId) return;

        const pointerId = activePointerId;
        activePointerId = null;
        previousPoint = null;
        const scratchedPercent = calcScratched();
        const isComplete = event?.type === 'pointerup' && scratchedPercent >= SCRATCH_THRESHOLD;
        if (!isComplete) {
            scratchContainer.classList.remove('is-scratching');
            resetCanvas();
            scratchContainer.classList.remove('has-scratched');
            scratchInner.classList.add('is-ready');
        } else {
            exitScratch();
        }
        if (scratchContainer.hasPointerCapture(pointerId)) {
            scratchContainer.releasePointerCapture(pointerId);
        }
    }

    scratchContainer.addEventListener('pointerdown', (event) => {
        if (isExiting || !isReady || activePointerId !== null || !event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        activePointerId = event.pointerId;
        scratchContainer.setPointerCapture(activePointerId);
        scratchInner.classList.remove('is-ready');
        scratchContainer.classList.add('is-scratching', 'has-scratched');
        // 누른 상태로 바뀐 뒤의 카드 위치로 계산
        eraseAt(event);
    });

    scratchContainer.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;
        event.preventDefault();
        eraseAt(event);
    });

    scratchContainer.addEventListener('pointerup', (event) => {
        if (event.pointerId !== activePointerId) return;
        eraseAt(event);
        finishScratch(event);
    });
    scratchContainer.addEventListener('pointercancel', finishScratch);
    scratchContainer.addEventListener('lostpointercapture', finishScratch);
    window.addEventListener('blur', () => finishScratch());

    // 카드 뒤집기 퇴장(.3s) · 글로우와 안내 문구 페이드(.2s) 뒤 결과 화면으로
    function exitScratch() {
        if (isExiting) return;
        isExiting = true;
        const keyVisual = document.querySelector('.keyVisual');
        const cardBounds = scratchContainer.getBoundingClientRect();
        const startCenter = { x: cardBounds.left + cardBounds.width / 2, y: cardBounds.top + cardBounds.height / 2 };
        const selectedState = EventResult.state(); // 결과 분기 (result.js)
        const reveal = () => {
            keyVisual.remove();
            EventResult.enter({ startCenter, selectedState });
        };

        const fadeOptions = { duration: 200, easing: motionEasing('ease'), fill: 'forwards' }; // 글로우 · 안내 문구 페이드아웃
        const animations = [
            keyVisual.querySelector('.back_glow').animate(
                [{ opacity: 1 }, { opacity: 0 }], fadeOptions),
            keyVisual.querySelector('.description').animate(
                [{ opacity: 1 }, { opacity: 0 }], fadeOptions),
            scratchContainer.animate([
                { transform: 'perspective(800px) rotateX(0deg)' },
                { transform: 'perspective(800px) rotateX(90deg)' },
            ], { duration: 300, easing: motionEasing('power2-easeIn'), fill: 'forwards' }), // 스크래치 카드 뒤집기
        ];
        Promise.all(animations.map((animation) => animation.finished))
            .then(reveal)
            .catch(reveal);
    }

    initializeScratch();
})();
