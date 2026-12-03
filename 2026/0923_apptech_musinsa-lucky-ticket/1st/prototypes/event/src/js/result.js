/* 결과 화면 (Event A·B 공통) — 당첨 · 낙첨 분기, 결과 로티, 금액 롤링, 하단 플로팅 등장
   - 필요: lottie-web, mds-motion.js(MDSMotion), amount-counter.js(AmountCounter)
   - 사용: 각 타입의 퇴장이 끝나면 EventResult.enter({ startCenter, selectedState })
           startCenter = 당첨 로티가 출발할 화면 좌표 (A: 스크래치 카드 중심, B: 고른 카드)
   - 실서비스로 바꿀 값: 결과 분기(readSelectedState), 상금(REWARD_AMOUNT), 혜택 목록(SAMPLE_MISSIONS) */
(() => {
    'use strict';
    const isCardType = document.body.dataset.eventType === 'b';
    const motionEasing = MDSMotion.easing; // MDS 이징 토큰 → WAAPI 용 값 (mds-motion.js)
    const RESULT_STATE_DEFAULT = 'lose';

    /* 결과 분기: 인덱스 옵션 카드 '결과 상태' (<html data-result>, common.js protoOptions)
       실서비스에서는 서버 응답으로 바꿀 값 */
    function readSelectedState() {
        const state = window.protoOptions && protoOptions.get('result');
        return state || RESULT_STATE_DEFAULT;
    }

    /* 
    * 가격 카운팅 모션 
    */
    const REWARD_AMOUNT = 3000;         // 상금 금액
    const AMOUNT_ROLL_DURATION = 1000;  // 금액 롤링 애니메이션 지속 시간
    const AMOUNT_STAGGER = 100;         // 금액 롤링 애니메이션 지연 시간 (각 자리수별로 stagger 적용)
    const AMOUNT_WIDTH_DELAY = 200;    // 너비 확장 시작 지연
    const AMOUNT_WIDTH_BASE = 400;     // 기본 확장 시간
    const AMOUNT_WIDTH_PER_DIGIT = 200; // 두 자리를 넘는 각 자리당 추가 시간
    const AMOUNT_COMMA_DELAY = 300;    // 콤마 등장 지연 (롤링 시작 기준)
    const AMOUNT_COMMA_DURATION = 200; // 콤마 페이드인 시간
    let amountCounter;
    function initializeAmountCounter() {
        amountCounter = new AmountCounter(document.querySelector('.rewardAmount'), {
            amount: REWARD_AMOUNT,
            easing: motionEasing('ease'),
            delay: 0,
            duration: AMOUNT_ROLL_DURATION,
            stagger: AMOUNT_STAGGER,
            commaDelay: AMOUNT_COMMA_DELAY,
            commaDuration: AMOUNT_COMMA_DURATION,
            widthDelay: AMOUNT_WIDTH_DELAY,
            widthDuration: (digits) => AMOUNT_WIDTH_BASE + Math.max(0, digits - 2) * AMOUNT_WIDTH_PER_DIGIT,
        });
    }

    /**
     * 결과 페이지 내용들
     */
    const RESULT_STATES = {
        'logged-in': { description: '결제 시 현금처럼 사용할 수 있어요', showInfo: false },
        'money-nonmember': { description: '결제시 현금처럼 사용할 수 있는 결제수단으로,\n무신사머니 가입 후 사용할 수 있어요', showInfo: false },
        'logged-out': { description: '결제 시 현금처럼 사용할 수 있어요', showInfo: true },
    };

    const RESULT_MOTION = {
        loseTitleDelay: 600,        // 낙첨 결과 텍스트 시작 지연 시간
        loseTitleFadeDuration: 600, // 낙첨 결과 텍스트 페이드인 시간
        loseCoinDuration: 1000,     // 낙첨 로티 이동 시간
        loseCoinOffset: 60,        // 낙첨 로티 시작 위치(px, 아래쪽)
        loseListMoveDuration: 600, // 낙첨 혜택 리스트 이동·페이드인 시간
        loseRemainingDelay: 1500,  // 낙첨일 때, 나머지 요소 등장 지연 시간

        winTitleDelay: 400,            // 결과 텍스트와 금액 카운팅 시작 지연 시간
        winTitleFadeDuration: 300,     // 결과 텍스트와 금액 카운팅 페이드인 시간
        winCoinDuration: 1000,         // 당첨 결과 로티가 이동하는 시간
        winRemainingDelay: 2000,       // 당첨일 때, 나머지 요소 등장 지연 시간
        winRemainingFadeDuration: 300, // 당첨일 때, 나머지 요소 등장 시간

        floatingDuration: 500,      // 바텀플로팅 등장 시간
        floatingFabDuration: 200,   // FAB 등장 시간
    };
    /**
     * 당첨일 때, 로티가 이동하는 경로
     * 
     */
    const AE_WIN_Y = [1.0, 0.91429674, 0.73981076, 0.55613756, 0.39185503, 0.25359097, 0.14096114, 0.05168215, -0.01681503, -0.06690495, -0.10065487, -0.11982901, -0.12592593, -0.12276985, -0.11332535, -0.09823926, -0.07907244, -0.05804739, -0.03743035, -0.01896465, -0.00367297, 0.00802815, 0.01611273, 0.02076216, 0.0222467, 0.02152672, 0.0194959, 0.01640469, 0.01255729, 0.0082759, 0.00386474, -0.00041633, -0.00436437, -0.00783399, -0.01073032, -0.01299884, -0.01461509, -0.01557583, -0.01589201, -0.01556932, -0.01469199, -0.01344762, -0.01202696, -0.01057181, -0.00916792, -0.0078595, -0.0066655, -0.00559089, -0.00463353, -0.00378788, -0.00304703, -0.00240374, -0.00185097, -0.00138208, -0.00099098, -0.00067208, -0.00042036, -0.00023122, -0.00010056, -2.461e-05, 0.0];

    // 프로토타입용 샘플 데이터 — 실서비스에서는 혜택(미션) 목록 API 로 바꿀 값
    const SAMPLE_MISSIONS = Array.from({ length: 8 }, (_, index) => ({ id: `sample-${index + 1}` }));
    function renderMissionCards(items) {
        const list = document.querySelector('.Local_MissionCard .List');
        list.replaceChildren(...items.map((_, index) => {
            const card = document.createElement('div');
            card.className = 'missionCard';
            card.setAttribute('aria-label', `혜택 카드 ${index + 1} 미리보기`);
            return card;
        }));
    }
    renderMissionCards(SAMPLE_MISSIONS);
    let activeResult = document.querySelector('.resultVisual');
    let isLoss = false;
    let entranceAnimations = [];
    let isEntering = false;
    let hasEntered = false;

    function finishResultEntrance() {
        if (!isEntering) return;
        isEntering = false;
        if (!isLoss) amountCounter.finish();
        const floating = document.querySelector('.ButtonFloating');
        floating.classList.add('is-visible');
        floating.removeAttribute('aria-hidden');
        floating.inert = false; // B타입 '처음으로' 버튼: 결과가 다 나온 뒤에 누를 수 있게
        activeResult.removeAttribute('aria-hidden');
        entranceAnimations.forEach((animation) => animation.cancel());
        entranceAnimations = [];
        const result = activeResult;
        document.querySelector('.resultStatus').textContent = isLoss
            ? '꽝..! 아쉬워요.. 다른 행운 번호로 다시 도전해보세요!'
            : `무신사머니 포인트 ${REWARD_AMOUNT.toLocaleString('ko-KR')}원 당첨! ${result.querySelector('.resultDescription').innerText}`;
    }

    /*  결과 화면에 진입할 때 로티 재생
    *   앱이 경우, 햅틱 발생
    *   당첨- iOS: success, Android: default
    *   낙첨- iOS: failure, Android: default
    */
    function playResultLottie(result, loss) {
        try {
            if (!window.lottie?.loadAnimation) throw new Error('Lottie library is unavailable');
            const player = window.lottie.loadAnimation({
                container: result.querySelector(loss ? '.lossLottiePlayer' : '.lottiePlayer'),
                path: loss ? './src/lottie/lucky_lose.json' : './src/lottie/lucky_win.json',
                renderer: 'svg',
                loop: false,
                autoplay: true,
                rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
            });
            const reportError = error => console.error('Result animation could not be loaded:', error);
            player.addEventListener('data_failed', reportError);
            player.addEventListener('error', reportError);
        } catch (error) {
            console.error('Result animation could not be started:', error);
        }
    }

    function enterResult(startCenter, selectedState) {
        if (hasEntered) return;
        hasEntered = true;
        if (!startCenter) startCenter = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        isLoss = selectedState === 'lose';
        const remainingDelay = isLoss ? RESULT_MOTION.loseRemainingDelay : RESULT_MOTION.winRemainingDelay;
        activeResult = document.querySelector(isLoss ? '.lossVisual' : '.resultVisual:not(.lossVisual)');
        const main = document.querySelector('.main');
        const result = activeResult;
        const state = RESULT_STATES[selectedState] || RESULT_STATES['logged-in'];
        if (!isLoss) {
            result.querySelector('.resultDescription').textContent = state.description;
            result.querySelector('.info').hidden = !state.showInfo;
        }
        main.classList.toggle('is-loss', isLoss);
        const controls = document.querySelector('.ButtonFloating');
        controls.querySelector('.button').textContent = isLoss ? '처음으로' : '당첨금 받기';
        controls.querySelector('.info').hidden = isLoss;
        controls.querySelector('.tooltip').hidden = isLoss;
        main.classList.add('is-result');
        result.hidden = false;
        playResultLottie(result, isLoss);
        isEntering = true;
        const coin = result.querySelector('.lottieWrap');
        const animate = (element, frames, options) => {
            const animation = element.animate(frames, { fill: 'both', ...options });
            entranceAnimations.push(animation);
            return animation;
        };
        if (isLoss) {
            animate(coin, [
                { transform: `translateY(${RESULT_MOTION.loseCoinOffset}px)` },
                { transform: 'translateY(0)' },
            ], { duration: RESULT_MOTION.loseCoinDuration, easing: motionEasing('power3-easeOut') });
        } else {
            const target = coin.getBoundingClientRect();
            const distanceY = startCenter.y - (target.top + target.height / 2);
            const distanceX = isCardType ? 0 : startCenter.x - (target.left + target.width / 2);
            // A는 스크래치 중심에서, B는 선택 카드의 Y 위치에서만 이동합니다.
            animate(coin, AE_WIN_Y.map((ratio, index) => ({
                offset: index / (AE_WIN_Y.length - 1),
                transform: isCardType
                    ? `translateY(${distanceY * ratio}px)`
                    : `translate(${distanceX * ratio}px, ${distanceY * ratio}px)`,
            })), { duration: RESULT_MOTION.winCoinDuration, easing: motionEasing('linear') });
        }
        // 타이틀 · 설명 문구는 위치 이동 없이 함께 페이드인
        for (const selector of ['.titleWrap', '.resultDescription']) {
            animate(result.querySelector(selector), [{ opacity: 0 }, { opacity: 1 }], {
                delay: isLoss ? RESULT_MOTION.loseTitleDelay : RESULT_MOTION.winTitleDelay,
                duration: isLoss ? RESULT_MOTION.loseTitleFadeDuration : RESULT_MOTION.winTitleFadeDuration,
                easing: motionEasing('ease'),
            });
        }
        // 하단 플로팅 버튼: 당첨 · 낙첨 모두 같은 방식으로 아래에서 등장
        const floating = document.querySelector('.ButtonFloating');
        const panelHeight = floating.querySelector('.buttonPanel').getBoundingClientRect().height;
        animate(floating, [
            { transform: `translate(-50%, ${panelHeight}px)` },
            { transform: 'translate(-50%, 0)' },
        ], { delay: remainingDelay, duration: RESULT_MOTION.floatingDuration,
            easing: motionEasing('power3-easeOut') });
        animate(floating.querySelector('.FAB'), [{ opacity: 0 }, { opacity: 1 }], {
            delay: remainingDelay, duration: RESULT_MOTION.floatingFabDuration,
            easing: motionEasing('ease'),
        });

        /**
         * tooltip은 MDS 툽팁 인터랙션 등장 가이드와 동일함
         * mds-motion-elastic 스프링을 사용하여 scale 애니메이션 적용
         * fade-in은 linear easing 적용
         */
        if (!isLoss) {
        const tooltipImage = floating.querySelector('.tooltip img');
        const tooltipDelay = remainingDelay + RESULT_MOTION.floatingDuration;
        const tooltipSpring = MDSMotion.spring('elastic', { from: .75, to: 1 });
        animate(tooltipImage, tooltipSpring.keyframes.map(({ offset, value }) => ({
            offset, transform: `scale(${value})`,
        })), { delay: tooltipDelay, duration: tooltipSpring.duration, easing: motionEasing('linear') });
        animate(tooltipImage, [{ opacity: 0 }, { opacity: 1 }], {
            delay: tooltipDelay, duration: 150, easing: motionEasing('linear'),
        });
        }
        // 안내 이미지(당첨) · 혜택 목록(낙첨)은 같은 지연 뒤 등장
        for (const selector of [isLoss ? '.Local_MissionCard' : '.info']) {
            const element = result.querySelector(selector);
            if (!element || element.hidden) continue;
            animate(element, [{ opacity: 0 }, { opacity: 1 }], {
                delay: remainingDelay,
                duration: isLoss ? RESULT_MOTION.loseListMoveDuration : RESULT_MOTION.winRemainingFadeDuration,
                easing: motionEasing(isLoss ? 'power3-easeOut' : 'ease'),
            });
        }
        if (isLoss) {
            // 구분선은 그대로, 혜택 제목과 목록만 위로 이동
            for (const element of result.querySelectorAll('.Local_MissionCard .missionTitle, .Local_MissionCard .List')) {
                animate(element, [
                    { transform: 'translateY(120px)' },
                    { transform: 'translateY(0)' },
                ], {
                    delay: remainingDelay, duration: RESULT_MOTION.loseListMoveDuration,
                    easing: motionEasing('power3-easeOut'),
                });
            }
        }
        // 당첨 타이틀과 함께 금액 롤링 시작
        const counterFinished = isLoss ? Promise.resolve() : amountCounter.play({ delay: RESULT_MOTION.winTitleDelay });
        Promise.all([...entranceAnimations.map((animation) => animation.finished), counterFinished])
            .then(finishResultEntrance).catch(() => {
                if (isCardType) finishResultEntrance();
            });
    }

    window.addEventListener('resize', () => {
        if (isEntering) finishResultEntrance();
    });

    initializeAmountCounter();

    if (isCardType) {
        document.querySelector('.ButtonFloating .button').addEventListener('click', () => {
            if (isLoss) window.location.reload();
        });
    }

    // 각 타입의 퇴장이 끝난 뒤 동일한 인터페이스로 결과 화면을 시작합니다.
    window.EventResult = Object.freeze({
        state: readSelectedState,
        enter({ startCenter, selectedState = readSelectedState() } = {}) {
            enterResult(startCenter, selectedState);
        },
    });
})();
