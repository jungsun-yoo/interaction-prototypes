/* ════════════════════════════════════════════════════
   index.js — 이미지 생성 로딩 흐름 (3차 공유 생성로딩_이미지생성 src/index.js 를 옮김)
   ① 진행: 생성 시간(motion.css --generation-loading-duration, 10s)을 3구간으로 나눠 문구 · % 변경
        0 ~ 30%  초안을 구성하는 중... / 31 ~ 70% 세부묘사를 다듬는 중... / 71 ~ 99% 마지막 손질하는 중...
   ② 완료: 100% → 완성 이미지 사선 마스크 등장(600ms) + 로딩 효과 페이드아웃(400ms) → 버튼 로딩 아이콘 끄고 글자
   ③ 다시 재생: 처음(0%)부터 (화면 버튼 · 인덱스 옵션 카드 버튼)
   실서비스: 진행률은 실제 생성 진행률로, complete() 는 생성 결과가 온 시점에 (문구 구간 · 완료 모션은 그대로)
   상태는 body 클래스: (없음) 생성 중 → is-revealing 등장 중 → is-complete 완료
   ════════════════════════════════════════════════════ */
(function () {
    var section = document.querySelector('.ImageGeneration');
    var image = section.querySelector('.CompleteImage');
    var lines = section.querySelectorAll('.LoadingMsg p');   /* [0] 문구 (빛 지나감, data-text) · [1] % 완료 */
    var button = document.querySelector('.Button');
    var spinner = button.querySelector('.dynamicLoading');
    var label = button.querySelector('.ButtonLabel');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var PHASES = [
        { text: '초안을 구성하는 중...', from: 0, to: 30 },
        { text: '세부묘사를 다듬는 중...', from: 31, to: 70 },
        { text: '마지막 손질하는 중...', from: 71, to: 99 }
    ];
    var progressFrame = 0;
    var completionTimer = 0;
    var isCompleting = false;

    function emit(state) {   /* 상태 알림 (src/js/options.js → 인덱스 버튼 흐림): generating · done */
        document.dispatchEvent(new CustomEvent('generation:state', { detail: { state: state } }));
    }

    function show(phase, percent) {
        var text = PHASES[phase].text;
        if (lines[0].textContent !== text) {
            lines[0].textContent = text;
            lines[0].dataset.text = text;   /* 빛 지나감(::after)도 같은 문구로 */
        }
        var progress = percent + '% 완료';
        if (lines[1].textContent !== progress) lines[1].textContent = progress;
    }

    /* CSS 시간 값(10s · 600ms)을 ms 로. 잘못된 값이면 기본값 */
    function cssTime(name, fallback) {
        var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        var m = v.match(/^(\d+\.?\d*|\.\d+)(ms|s)$/);
        return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : fallback;
    }

    /* ── ① 진행 ── */
    function stopProgress() {
        cancelAnimationFrame(progressFrame);
        clearTimeout(completionTimer);
    }
    function startProgress() {
        stopProgress();
        var total = cssTime('--generation-loading-duration', 10000);
        var phaseTime = total / PHASES.length;
        var started = performance.now();
        show(0, 0);
        emit('generating');
        if (!total) { complete(); return; }
        function update(now) {
            var elapsed = Math.max(0, now - started);
            if (elapsed >= total) return;
            var phase = Math.min(PHASES.length - 1, Math.floor(elapsed / phaseTime));
            var p = PHASES[phase];
            var local = (elapsed % phaseTime) / phaseTime;
            show(phase, Math.min(p.to, p.from + Math.floor(local * (p.to - p.from + 1))));
            progressFrame = requestAnimationFrame(update);
        }
        progressFrame = requestAnimationFrame(update);
        completionTimer = setTimeout(complete, total);
    }

    /* ── ② 완료: 사선 마스크 (아이템 추천 영역 로딩 · 섬네일 분석과 같은 계산) ── */
    function maskOptions() {
        var styles = getComputedStyle(document.documentElement);
        var angle = parseFloat(styles.getPropertyValue('--image-mask-angle'));
        var easing = styles.getPropertyValue('--image-mask-easing').trim();
        try { new KeyframeEffect(null, [], { easing: easing }); } catch (e) { easing = 'ease'; }
        return { duration: cssTime('--image-mask-duration', 600), angle: isFinite(angle) ? angle : 105, easing: easing };
    }
    function setMask(mask) {
        image.style.maskImage = mask;
        image.style.webkitMaskImage = mask;
    }
    function revealImage(o) {
        var rad = o.angle * Math.PI / 180;
        var x = Math.abs(Math.sin(rad)), y = Math.abs(Math.cos(rad));
        var w = image.clientWidth, h = image.clientHeight;
        var length = w * x + h * y;            /* 마스크가 지나갈 거리 */
        var feather = w * 3 * x + h * y;       /* 경계 번짐 폭 */
        var start = -feather / 2 - 1, end = length + feather / 2 + 1;
        var effect = new KeyframeEffect(null, [], { duration: o.duration, easing: o.easing, fill: 'both' });
        var animation = new Animation(effect, document.timeline);
        return new Promise(function (resolve) {
            animation.play();
            function draw() {
                var p = effect.getComputedTiming().progress || 0;
                var edge = start + (end - start) * p;
                setMask('linear-gradient(' + o.angle + 'deg, #000 ' + (edge - feather / 2) + 'px, transparent ' + (edge + feather / 2) + 'px)');
                if (animation.playState !== 'finished') requestAnimationFrame(draw);
                else { animation.cancel(); resolve(); }
            }
            requestAnimationFrame(draw);
        });
    }

    function complete() {
        if (isCompleting || document.body.classList.contains('is-complete')) return;
        isCompleting = true;
        stopProgress();
        show(PHASES.length - 1, 100);
        image.decode().catch(function () {}).then(function () {   /* 이미지를 다 받은 뒤 등장 (빈 칸이 보이지 않게) */
            var waits = [];
            var o = maskOptions();
            if (!reducedMotion.matches && o.duration > 0) {
                setMask('linear-gradient(transparent, transparent)');
                waits.push(revealImage(o));
            }
            document.body.classList.add('is-revealing');
            /* 도트 · AI 로딩의 페이드아웃(transition)이 끝날 때까지 기다림 (무한 반복 모션은 제외) */
            section.querySelectorAll('.DotLoading, .AILoading').forEach(function (el) {
                el.getAnimations().forEach(function (a) { if (window.CSSTransition && a instanceof CSSTransition) waits.push(a.finished.catch(function () {})); });
            });
            return Promise.all(waits);
        }).then(function () {
            document.body.classList.add('is-complete');
            image.style.removeProperty('mask-image');
            image.style.removeProperty('-webkit-mask-image');
            image.removeAttribute('aria-hidden');
            section.setAttribute('aria-label', '완성된 코디 이미지');
            section.setAttribute('aria-busy', 'false');
            spinner.hidden = true;
            label.hidden = false;
            button.disabled = false;
            button.setAttribute('aria-busy', 'false');
            button.setAttribute('aria-label', label.textContent);
            isCompleting = false;
            emit('done');
        });
    }

    /* ── ③ 다시 재생: 처음(0%)부터 ── */
    function replay() {
        if (isCompleting) return;
        stopProgress();
        document.body.classList.remove('is-revealing', 'is-complete');
        image.setAttribute('aria-hidden', 'true');
        section.setAttribute('aria-label', '코디 이미지 준비 중');
        section.setAttribute('aria-busy', 'true');
        spinner.hidden = false;
        label.hidden = true;
        button.disabled = true;
        button.setAttribute('aria-label', '이미지 생성 중');
        button.setAttribute('aria-busy', 'true');
        startProgress();
    }

    button.addEventListener('click', function () {
        if (document.body.classList.contains('is-complete')) replay();
    });

    /* 인덱스 옵션 연결(src/js/options.js)에서 쓰는 함수 */
    window.imageGeneration = {
        complete: complete,
        replay: replay,
        isComplete: function () { return document.body.classList.contains('is-complete'); }
    };

    /* 화면이 보인 뒤 시작 (common.js 페이지 로딩) */
    (window.protoReady || Promise.resolve()).then(startProgress);
})();
