/* type_1.js — 이벤트/회원혜택 메인
   1) 오늘의 미션이 화면에 모두 들어오면: 게이지 채움 + 카드 자동 스크롤 (1회)
   2) 받기 버튼 코인 로티 (기본형 · 강조형)
   3) 인덱스 옵션 카드 [미션 완료] 버튼 → 완료 피드백 */
(function () {
    var CONFIG = {
        total: 8,               /* 전체 미션 수 */
        defaultDone: 2,         /* 완료한 미션 수 (옵션 mission-done) */
        scrollSpeed: 30,        /* 카드 자동 스크롤 px/s */
        arrivalLeadMs: 200,     /* 게이지 도착 0.2초 전에 흰 점 등장 */
        gageMs: 1000,           /* type_1.css .gage-bar transition 과 같게 */
        feedbackHoldMs: 3000,   /* 피드백 노출 (등장 포함) */
        feedbackFadeMs: 200     /* 피드백 퇴장, type_1.css feedback-out 과 같게 */
    };
    var LOTTIE = {
        basic: './src/lottie/coin_basic.json',
        emphasis: './src/lottie/coin_emphasis.json',
        feedback: './src/lottie/feedback.json'
    };

    function $(selector) { return document.querySelector(selector); }
    /* 옵션 값(숫자). 없으면 기본값 */
    function optionNumber(id, fallback) {
        var value = parseFloat(window.protoOptions ? protoOptions.get(id) : '');
        return isFinite(value) ? value : fallback;
    }

    /* ── 게이지 ── */
    var gage = (function () {
        var gageEl = $('.gage');
        var countEl = $('.mission-count');
        var timer = null;

        /* 시작점 1개 + 미션 수만큼 점 */
        function renderDots() {
            var dots = Array.from({ length: CONFIG.total + 1 }, function () {
                var dot = document.createElement('span');
                dot.className = 'gage-dot';
                return dot;
            });
            $('.gage-dots').replaceChildren.apply($('.gage-dots'), dots);
        }
        function setCount(done) { countEl.textContent = String(done); }
        function play(done) {
            var ratio = Math.min(Math.max(done, 0), CONFIG.total) / CONFIG.total;
            clearTimeout(timer);
            gageEl.classList.remove('is-arrived');
            gageEl.style.setProperty('--gage-ratio', String(ratio));
            gageEl.style.setProperty('--gage-overlap', ratio > 0 ? '6px' : '0px'); /* 0 이면 바가 보이지 않게 */
            if (!ratio) return;
            timer = setTimeout(function () { gageEl.classList.add('is-arrived'); }, CONFIG.gageMs - CONFIG.arrivalLeadMs);
        }
        renderDots();
        return { play: play, setCount: setCount };
    })();

    /* ── 카드 자동 스크롤 ── */
    var autoScroll = (function () {
        var MAX_FRAME_SEC = 0.1;    /* 다른 탭에 갔다 와도 한 번에 튀지 않게 */
        var USER_TOLERANCE = 2;     /* 이보다 어긋나면 사용자가 직접 넘긴 것 (px) */
        var el = $('.mission-scroll');
        var raf = null;
        var prev = 0;
        var offset = 0;             /* scrollLeft 반올림 때문에 소수점 이동량은 따로 누적 */
        var expected = 0;
        var touch = null;

        function max() { return el.scrollWidth - el.clientWidth; }
        function stop() {
            if (raf !== null) cancelAnimationFrame(raf);
            raf = null;
            prev = 0;
        }
        function moveTo(left) {
            el.scrollLeft = left;
            expected = el.scrollLeft;
        }
        function step(time) {
            var delta = Math.min((time - (prev || time)) / 1000, MAX_FRAME_SEC);
            prev = time;
            offset = Math.min(offset + CONFIG.scrollSpeed * delta, max());
            moveTo(offset);
            if (offset >= max()) { stop(); return; } /* 끝에 닿으면 정지 */
            raf = requestAnimationFrame(step);
        }
        function play() {
            stop();
            offset = el.scrollLeft;
            expected = offset;
            raf = requestAnimationFrame(step);
        }

        /* 직접 넘기면 자동 스크롤 종료. 단순 탭 · 세로 스크롤로는 멈추지 않음 */
        el.addEventListener('scroll', function () {
            if (raf !== null && Math.abs(el.scrollLeft - expected) > USER_TOLERANCE) stop();
        }, { passive: true });
        el.addEventListener('touchstart', function (e) {
            touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }, { passive: true });
        el.addEventListener('touchmove', function (e) {
            if (!touch) return;
            var dx = Math.abs(e.touches[0].clientX - touch.x);
            var dy = Math.abs(e.touches[0].clientY - touch.y);
            if (dx > USER_TOLERANCE && dx > dy) stop();
        }, { passive: true });

        return { play: play };
    })();

    /* ── 로티 ── */
    function loadJson(path) {
        return fetch(path).then(function (res) {
            if (!res.ok) throw new Error(res.status + ' ' + path);
            return res.json();
        });
    }
    /* 같은 로티를 여러 버튼에: json 은 한 번만 받고, lottie 가 데이터를 바꾸므로 복제해서 넘김 */
    function playCoins(selector, path, onLoop) {
        if (!window.lottie) return;
        loadJson(path).then(function (data) {
            document.querySelectorAll(selector).forEach(function (container) {
                var anim = lottie.loadAnimation({
                    container: container,
                    animationData: structuredClone(data),
                    renderer: 'canvas',
                    loop: true,
                    autoplay: true
                });
                if (!onLoop) return;
                anim.addEventListener('DOMLoaded', function () { onLoop(container); });
                anim.addEventListener('loopComplete', function () { onLoop(container); });
            });
        }).catch(function (error) { console.warn('[type_1] 코인 로티를 불러오지 못했습니다.', error); });
    }
    function bounceButton(container) {
        var btn = container.closest('.coin-btn');
        btn.classList.remove('is-bounce');
        void btn.offsetWidth; /* 같은 애니메이션을 다시 시작시키기 위한 리플로우 */
        btn.classList.add('is-bounce');
    }

    /* ── 미션 완료 피드백 ── */
    var feedback = (function () {
        var el = $('.feedback');
        var anim = null;
        var playing = false;

        function load() {
            if (anim || !window.lottie) return;
            anim = lottie.loadAnimation({
                container: $('.feedback-lottie'),
                path: LOTTIE.feedback,
                renderer: 'svg',
                loop: false,
                autoplay: false
            });
        }
        function close() {
            el.classList.add('is-closing');
            setTimeout(function () {
                el.classList.remove('is-open', 'is-closing');
                el.setAttribute('aria-hidden', 'true');
                if (anim) anim.goToAndStop(0, true);
                playing = false;
            }, CONFIG.feedbackFadeMs);
        }
        function open() {
            if (playing) return; /* 재생 중에 다시 눌러도 무시 */
            playing = true;
            load();
            el.setAttribute('aria-hidden', 'false');
            el.classList.add('is-open');
            if (anim) anim.goToAndPlay(0, true);
            setTimeout(close, CONFIG.feedbackHoldMs);
        }
        return { load: load, open: open };
    })();

    /* ── 시작 ── */
    var ready = false;
    var entered = false; /* 오늘의 미션이 화면에 모두 들어왔는지 */
    var done = optionNumber('mission-done', CONFIG.defaultDone);
    gage.setCount(done);

    function enter() {
        entered = true;
        gage.play(done);
        autoScroll.play();
    }
    /* 미션 영역 맨 아래 1px 이 폰 화면에 들어오면 = 영역이 모두 들어옴 */
    function watchMission() {
        var observer = new IntersectionObserver(function (entries) {
            if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
            observer.disconnect();
            enter();
        }, { root: $('.scroll-area') });
        observer.observe($('.mission-end'));
    }

    (window.protoReady || Promise.resolve()).then(function () {
        ready = true;
        watchMission();
        playCoins('.coin-basic', LOTTIE.basic);
        playCoins('.coin-emphasis', LOTTIE.emphasis, bounceButton);
        feedback.load();
    });

    /* 인덱스 옵션 카드 */
    window.addEventListener('proto-action', function (e) {
        if (ready && e.detail && e.detail.id === 'mission-complete') feedback.open();
    });
    window.addEventListener('proto-options', function () {
        var nextDone = optionNumber('mission-done', CONFIG.defaultDone);
        if (nextDone !== done) {
            done = nextDone;
            gage.setCount(done);
            if (entered) gage.play(done);
        }
    });
})();
