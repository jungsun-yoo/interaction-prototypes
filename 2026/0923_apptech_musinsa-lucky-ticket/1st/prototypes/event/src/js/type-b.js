/* Event B타입 · 카드 선택
   - 등장: 카드 9장이 부채꼴로 펼쳐진 뒤(CSS) 1 → 9번 순서로 3×3 제자리로 이동(JS), 이어서 반복 라이팅
   - 선택: 한 장을 누르면 타이틀 교체 → 9장 모두 뒤집기 → 미선택 · 선택 카드 퇴장 → 결과 화면 (EventResult.enter, result.js)
   - 모션 시간 · 이징은 type-b.css 의 :root 변수에서 읽음 (여기 숫자는 변수를 못 읽을 때의 예비값)
   - 실서비스로 바꿀 값: 다른 카드에 보여 줄 결과(OTHER_RESULTS), 당첨 문구(WIN_TEXT) — 결과 분기는 result.js */
(() => {
    'use strict';

    const CARD_COUNT = 9;
    const CARD_IMAGES = {
        back: './src/img/type-b/card_back.png',   // 뒷면 (고르기 전)
        front: './src/img/type-b/card_front.png', // 고른 카드 앞면
        lose: './src/img/type-b/card_lose.png'    // 고르지 않은 카드 앞면
    };
    const WIN_TEXT = '3000원';
    const LOSE_TEXT = '꽝';
    const OTHER_RESULTS = ['1000원', '꽝', '꽝', '500원', '2000원', '7000원', '5000원', '300원']; // 고르지 않은 8장

    /* CSS 변수 읽기: 시간('0.3s' · '300ms' → ms), 단위 없는 숫자. 못 읽으면 예비값 */
    function readTime(element, name, fallback) {
        const match = getComputedStyle(element).getPropertyValue(name).trim().match(/^([\d.]+)(ms|s)$/);
        const value = match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : NaN;
        return Number.isFinite(value) ? Math.max(0, value) : fallback;
    }
    function readNumber(element, name, fallback) {
        const raw = getComputedStyle(element).getPropertyValue(name).trim();
        const value = Number(raw);
        return raw && Number.isFinite(value) && value >= 0 ? value : fallback;
    }

    // ── 카드 템플릿 · 라이팅 · 누름 반응 ──

    /* 
    * 첫 카드 생성 시 공통 라이팅 정의를 문서에 한 번 추가
    */
    function ensureLightDefs() {
        if (document.getElementById('cardLightDefs')) return;
        const definitions = document.createElement('template');
        definitions.innerHTML = `
        <svg id="cardLightDefs" class="cardLightDefs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
                <!-- 카드 내부 클립 경로 -->
                <clipPath id="cardLightInner" clipPathUnits="userSpaceOnUse">
                    <rect x="15.5" y="15" width="227" height="312" rx="24"/>
                </clipPath>
                <!-- 빛효과 그라디언트 -->
                <linearGradient id="cardLightGradient" gradientUnits="userSpaceOnUse" x1="-249.013" y1="0" x2="251.791" y2="0">
                    <stop offset="0" stop-color="white" stop-opacity="0"/>
                    <stop offset=".5" stop-color="white"/>
                    <stop offset="1" stop-color="white" stop-opacity="0"/>
                </linearGradient>
            </defs>
        </svg>
        `;
        document.body.append(definitions.content);
    }

    // 모든 카드가 아래 템플릿과 공통 라이팅 정의를 공유합니다.
    const template = document.createElement('template');
    template.innerHTML = `
    <button class="card" type="button">
        <!-- 바깥 card는 누름 반응과 퇴장, 안쪽 rotator는 Y축 회전 담당 -->
        <span class="card_rotator">
            <span class="card_face card_face_back" aria-hidden="true">
                    <img class="card_back" width="86" height="114" alt="" draggable="false">
                    <!-- 등장 완료 후 반복 라이팅 -->
                    <svg class="card_light_loop" viewBox="0 0 258 342" aria-hidden="true" focusable="false">
                        <g clip-path="url(#cardLightInner)">
                            <g class="card_light_loop_sweep">
                                <g transform="rotate(36)">
                                    <rect x="-250" y="-250" width="500" height="500" fill="url(#cardLightGradient)"/>
                                </g>
                            </g>
                        </g>
                    </svg>
            </span>
            <span class="card_face card_face_front" aria-hidden="true">
                <img class="card_result" width="86" height="114" alt="" draggable="false">
                <span class="card_result_text"></span>
            </span>
        </span>
    </button>
    `;

    async function prepareImage(image, source) {
        image.src = source;
        if (!image.complete) {
            await new Promise((resolve, reject) => {
                const cleanup = () => {
                    image.removeEventListener('load', loaded);
                    image.removeEventListener('error', failed);
                };
                const loaded = () => { cleanup(); resolve(); };
                const failed = () => { cleanup(); reject(new Error(`Card image failed: ${source}`)); };
                image.addEventListener('load', loaded);
                image.addEventListener('error', failed);
            });
        }
        if (!image.naturalWidth) throw new Error(`Card image failed: ${source}`);
        if (image.decode) await image.decode();
    }

    // index는 0부터 시작합니다. 이미지 경로를 바꾸어 같은 카드를 재사용할 수 있습니다.
    function createCard({
        index = 0,
        backSource = CARD_IMAGES.back,
        frontSource = CARD_IMAGES.front,
        loseSource = CARD_IMAGES.lose
    } = {}) {
        ensureLightDefs();
        const element = template.content.firstElementChild.cloneNode(true);
        const resultImage = element.querySelector('.card_result');
        const resultText = element.querySelector('.card_result_text');
        element.querySelector('.card_back').src = backSource;
        element.setAttribute('aria-label', `${index + 1}번 카드 선택`);

        /*
        * 카드 누름 반응: pointerdown, pointerup, pointercancel, pointerleave, lostpointercapture, blur, keydown, keyup
        * - pointerdown: 마우스 왼쪽 버튼 또는 터치 시작 시 is-pressed 클래스 추가
        * - pointerup, pointercancel, pointerleave, lostpointercapture: 누름 해제 시 is-pressed 클래스 제거
        * - blur: 포커스가 사라질 때 is-pressed 클래스 제거
        * - keydown: 스페이스바 또는 엔터키 눌림 시 is-pressed 클래스 추가
        * - keyup: 스페이스바 또는 엔터키 떼어짐 시 is-pressed 클래스 제거
        * - 카드가 눌릴 때, 모바일 앱에서 햅틱 제공 할 것 ( ios: impact medium, android: default )
        */
        let pressedPointer = null;
        function releasePress() {
            pressedPointer = null;
            element.classList.remove('is-pressed');
        }
        element.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0 || element.getAttribute('aria-disabled') === 'true') return;
            pressedPointer = event.pointerId;
            element.classList.add('is-pressed');
        });
        for (const eventName of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
            element.addEventListener(eventName, event => {
                if (event.pointerId === pressedPointer) releasePress();
            });
        }
        element.addEventListener('blur', releasePress);
        element.addEventListener('keydown', event => {
            if ((event.key === ' ' || event.key === 'Enter') && element.getAttribute('aria-disabled') !== 'true') {
                element.classList.add('is-pressed');
            }
        });
        element.addEventListener('keyup', event => {
            if (event.key === ' ' || event.key === 'Enter') releasePress();
        });

        return {
            element,
            async setResult({ selected, text }) {
                await prepareImage(resultImage, selected ? frontSource : loseSource);
                resultText.textContent = text;
                element.setAttribute('aria-label', `${index + 1}번 카드: ${selected ? '선택한 카드' : '미선택 카드'}, ${text}`);
            },
            setDisabled(disabled) {
                // 포커스를 유지하면서 선택 잠금 상태를 전달합니다. 중복 선택은 화면에서 제어합니다.
                if (disabled) {
                    releasePress();
                    element.setAttribute('aria-disabled', 'true');
                }
                else element.removeAttribute('aria-disabled');
            },
            removeLighting() {
                element.querySelectorAll('.card_light_loop').forEach(light => light.remove());
            },
            setExitRotation(maxDegrees = 0, minDegrees = 0) {
                const limit = Number.isFinite(maxDegrees) ? Math.max(0, maxDegrees) : 0;
                const minimum = Number.isFinite(minDegrees) ? Math.min(limit, Math.max(0, minDegrees)) : 0;
                const magnitude = minimum + Math.random() * (limit - minimum);
                const degrees = limit === 0 ? 0 : magnitude * (Math.random() < .5 ? -1 : 1);
                element.style.setProperty('--card-exit-rotation', `${degrees}deg`);
            }
        };
    }

    // 카드 생성 · 선택 · 회전 · 결과 화면 전환

    const container = document.querySelector('.cards_container');
    if (!container) return;
    const title = document.getElementById('cardTitle');
    const keyVisual = container.closest('.keyVisual');

    const cards = Array.from({ length: CARD_COUNT }, (_, index) => createCard({ index }));
    const fragment = document.createDocumentFragment();
    cards.forEach((card, index) => {
        // 5번 중앙, 1~4번 오른쪽 / 6~9번 왼쪽. 각도 간격은 CSS에서 지정합니다.
        card.element.style.setProperty('--card-fan-order', 4 - index);
        card.element.style.setProperty('--card-fan-layer', 9 - index);
        if (container.classList.contains('is-fan-preview')) card.setDisabled(true);
        fragment.append(card.element);
    });
    container.replaceChildren(fragment);

    // CSS 펼침·묶음 페이드인 → 대기 → 1~9번 이동 → 라이팅·선택 활성화.
    function showIntroTextImmediately() {
        if (keyVisual.classList.contains('is-text-ready')) return;
        keyVisual.style.setProperty('--intro-title-delay', '0s');
        keyVisual.style.setProperty('--intro-description-delay', '0s');
        keyVisual.classList.add('is-text-ready');
    }

    async function playCardIntro() {
        if (!container.classList.contains('is-fan-preview')) {
            container.classList.add('is-intro-complete');
            showIntroTextImmediately();
            return;
        }
        container.setAttribute('aria-busy', 'true');
        const opening = container.getAnimations({ subtree: true });
        const flights = [];
        let completed = false;
        let holdTimer;
        let resolveHold;
        function finishIntro() {
            if (completed) return;
            completed = true;
            clearTimeout(holdTimer);
            resolveHold?.();
            container.classList.remove('is-fan-preview');
            opening.forEach(animation => animation.cancel());
            flights.forEach(animation => animation.cancel());
            cards.forEach(card => card.setDisabled(false));
            container.removeAttribute('aria-busy');
            container.classList.add('is-intro-complete');
            showIntroTextImmediately();
            window.removeEventListener('resize', finishIntro);
        }
        // 회전·화면 크기 변경 시 새 그리드에 바로 정렬하여 이전 좌표가 남지 않게 합니다.
        window.addEventListener('resize', finishIntro);
        try {
            await Promise.allSettled(opening.map(animation => animation.finished));
            if (completed) return;
            const style = getComputedStyle(container);
            await new Promise(resolve => {
                resolveHold = resolve;
                holdTimer = setTimeout(resolve, readTime(container, '--card-deal-delay', 300));
            });
            if (completed) return;
            const columns = style.gridTemplateColumns.split(/\s+/).map(parseFloat);
            const rows = style.gridTemplateRows.split(/\s+/).map(parseFloat);
            const gapX = parseFloat(style.columnGap) || 0;
            const gapY = parseFloat(style.rowGap) || 0;
            const duration = readTime(container, '--card-deal-duration', 350);
            const stagger = readTime(container, '--card-deal-stagger', 100);
            const easing = style.getPropertyValue('--card-deal-easing').trim() || 'ease-in-out';
            // 레이아웃은 시작 시 한 번 읽고, 이동 중에는 transform만 변경합니다.
            const starts = cards.map(card => ({
                transform: getComputedStyle(card.element).transform,
                left: card.element.offsetLeft,
                top: card.element.offsetTop
            }));
            keyVisual.classList.add('is-text-ready');
            cards.forEach((card, index) => {
                const column = index % 3;
                const row = Math.floor(index / 3);
                const left = columns.slice(0, column).reduce((sum, width) => sum + width + gapX, 0);
                const top = rows.slice(0, row).reduce((sum, height) => sum + height + gapY, 0);
                flights.push(card.element.animate([
                    { transform: starts[index].transform },
                    { transform: `translate(${left - starts[index].left}px, ${top - starts[index].top}px) rotate(0deg)` }
                ], { duration, delay: index * stagger, easing, fill: 'both' }));
            });
            await Promise.allSettled(flights.map(animation => animation.finished));
        } catch (error) {
            console.error('카드 등장 모션을 완료하지 못했습니다.', error);
        } finally {
            finishIntro();
        }
    }
    playCardIntro();

    let isSelecting = false;

    function buildResultTitle() {
        const lines = ['축하드려요!', '당신의 리워드는'];
        title.setAttribute('aria-label', lines.join(' '));
        title.replaceChildren(...lines.map((text, index) => {
            const line = document.createElement('span');
            line.className = 'resultTitleLine';
            line.setAttribute('aria-hidden', 'true');
            line.textContent = text;
            line.style.setProperty('--title-line-index', index);
            return line;
        }));
    }

    cards.forEach((card, selectedIndex) => {
        card.element.addEventListener('click', async () => {
            if (isSelecting || container.classList.contains('is-fan-preview')) return;
            isSelecting = true;
            // 타이틀 길이와 무관하게 선택 시점부터 대기합니다.
            let flipTimer;
            const flipReady = new Promise(resolve => {
                flipTimer = setTimeout(resolve, readTime(container, '--card-flip-delay', 1000));
            });
            const previousTitle = Array.from(title.childNodes, node => node.cloneNode(true));
            const previousTitleLabel = title.getAttribute('aria-label');
            buildResultTitle();
            title.classList.add('is-result-entering');
            const titleAnimations = title.getAnimations({ subtree: true });
            const selectedState = EventResult.state(); // 결과 분기 (result.js)
            const isLoss = selectedState === 'lose';
            // CSS 변수는 단위 없는 각도입니다. 선택 시 한 번만 카드별 랜덤값을 정합니다.
            const rotationMax = readNumber(container, '--card-exit-rotation-max', 10);
            const rotationMin = readNumber(container, '--card-exit-rotation-min', 4);
            cards.forEach((item, index) => {
                item.element.classList.toggle('is-selected', index === selectedIndex);
                item.removeLighting();
                item.setDisabled(true);
                item.setExitRotation(index === selectedIndex ? 0 : rotationMax, rotationMin);
            });
            container.classList.add('has-selection');
            container.setAttribute('aria-busy', 'true');

            try {
                let otherResultIndex = 0;
                const imagesReady = Promise.allSettled(cards.map((item, index) => {
                    const selected = index === selectedIndex;
                    const text = selected ? (isLoss ? LOSE_TEXT : WIN_TEXT) : OTHER_RESULTS[otherResultIndex++];
                    return item.setResult({ selected, text });
                })).then(results => {
                    const failure = results.find(result => result.status === 'rejected');
                    if (failure) throw failure.reason;
                });
                // 대기 중 이미지를 준비하고, 지정한 시간이 지나면 회전을 시작합니다.
                await Promise.all([flipReady, imagesReady]);
                container.classList.add('is-revealed');
                keyVisual.classList.add('is-revealed');
                // CSS의 딜레이·시간 변경을 그대로 따르며 모든 퇴장이 끝나면 공간까지 비웁니다.
                const exitNames = new Set(['cardExit', 'cardExitRotate', 'selectedCardExit', 'sceneExit']);
                const exitAnimations = keyVisual.getAnimations({ subtree: true })
                    .filter(animation => exitNames.has(animation.animationName));
                await Promise.allSettled(exitAnimations.map(animation => animation.finished));
                const bounds = card.element.getBoundingClientRect();
                const startCenter = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
                keyVisual.remove();
                EventResult.enter({ startCenter, selectedState });
            } catch (error) {
                console.error('카드 결과를 준비하지 못했습니다.', error);
                titleAnimations.forEach(animation => animation.cancel());
                title.classList.remove('is-result-entering');
                title.replaceChildren(...previousTitle);
                if (previousTitleLabel === null) title.removeAttribute('aria-label');
                else title.setAttribute('aria-label', previousTitleLabel);
                isSelecting = false;
                container.classList.remove('has-selection');
                cards.forEach(item => item.element.classList.remove('is-selected'));
                cards.forEach(item => item.setDisabled(false));
            } finally {
                clearTimeout(flipTimer);
                container.removeAttribute('aria-busy');
            }
        });
    });
})();
