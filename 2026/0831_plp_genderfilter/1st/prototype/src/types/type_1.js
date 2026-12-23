/* type_1.js — 타임특가 PLP: 기간특가 적용 · 해제, 스크롤 연동, 타이머
   기간특가 적용(on): 타이머 노출 + 성별필터 우측 접힘 / 해제(off): 타이머 사라짐 + 성별필터 중앙 펼침
   필요: common.js (pageScroll · protoOptions), Motion (CDN), genderfilter.js */
(function () {
  var root = document.documentElement;
  var phone = document.querySelector('.phone');
  var topButton = document.querySelector('.fab-top');
  var TOP_SHOW_AT = 100;   /* 맨 위로 버튼이 나타나는 스크롤 위치 */
  var DIRECTION_MIN = 2;   /* 이보다 적게 움직이면 방향을 바꾸지 않음 */
  var FILTER_START = 364;  /* 필터 줄의 처음 가로 스크롤 위치 */
  var SLOT = 56;           /* 우측 버튼 한 칸: 44 + 간격 12 */
  var style = getComputedStyle(root);
  function spring(name) {
    return {
      type: 'spring',
      stiffness: parseFloat(style.getPropertyValue('--mds-motion-spring-' + name + '-stiffness')),
      damping: parseFloat(style.getPropertyValue('--mds-motion-spring-' + name + '-damping'))
    };
  }
  var SPRING = spring('normal');        /* 성별필터와 같은 이동 */
  var TIMER_SPRING = spring('bouncy');  /* 타이머 등장 · 사라짐 */
  var timer = document.querySelector('.fab-timer');
  var timerY = Motion.motionValue(100); /* 타이머 세로 위치 (자기 높이의 %) */
  var period = true;
  var scrolledDown = false;
  var last = 0;            /* 마지막 스크롤 위치 */
  var period01 = Motion.motionValue(1); /* 선택한 필터 줄 높이 (0~1) */

  period01.on('change', function (value) { root.style.setProperty('--period', Math.max(0, value).toFixed(4)); });

  /* 우측 버튼 높이: 성별필터가 우측에 있으면 최근 본이 한 칸 위, 맨 위로는 그 위. 아래로 스크롤하면 맨 위로만 맨 아래에 남음 */
  function updateLift(instant) {
    var recent = genderFilter.state === 'center' ? 0 : SLOT;
    genderFilter.setLift({ recent: recent, top: scrolledDown ? 0 : recent + SLOT }, instant);
  }

  timerY.on('change', function (value) { timer.style.setProperty('--timer-y', value.toFixed(2)); });

  /* 타이머(스낵바와 같은 효과): 자기 높이만큼 아래에서 올라오며 등장, 다시 아래로 내려가며 사라짐 */
  function showTimer(show) {
    timer.classList.toggle('is-visible', show);
    Motion.animate(timerY, show ? 0 : 100, TIMER_SPRING);
  }

  /* 특가가 바뀌면 상품을 새로 불러온 것처럼 바로 맨 위에서 시작 */
  function resetScroll() {
    phone.classList.add('is-resetting');
    pageScroll.set(0);
    last = 0;
    scrolledDown = false;
    phone.classList.remove('is-scrolled-down');
    topButton.classList.remove('is-visible');
    void phone.offsetHeight; /* 모션 없이 자리 잡은 뒤 원래 전환으로 */
    phone.classList.remove('is-resetting');
  }

  /* 중앙 플로팅이 있으면 성별필터는 우측 접힘, 없으면 중앙 펼침 (동시에 시작) */
  function showFloating(show) {
    showTimer(show);
    genderFilter.setState(show ? 'right' : 'center');
    updateLift(false);
  }

  function setPeriod(on) {
    if (on === period) return;
    period = on;
    resetScroll();
    root.setAttribute('data-period', on ? 'on' : 'off');
    Motion.animate(period01, on ? 1 : 0, SPRING);
    showFloating(on);
    protoOptions.report({ 'period-state': on ? '적용' : '해제' });
  }

  document.querySelector('.plp-clear').addEventListener('click', function () { setPeriod(false); });
  document.querySelector('.plp-reset').addEventListener('click', function () { setPeriod(false); });
  document.querySelector('.plp-benefit').addEventListener('click', function () { setPeriod(!period); });

  /* 인덱스 옵션 카드 버튼 */
  window.addEventListener('proto-action', function (e) {
    if (e.detail.id === 'period-off') setPeriod(false);
    if (e.detail.id === 'period-on') setPeriod(true);
  });

  /* 스크롤: 내리면 탭 · 퀵필터 · 바텀네비 · 성별필터 · 최근 본이 숨고, 올리면 다시 나타남 */
  pageScroll.target.addEventListener('scroll', function () {
    var area = pageScroll.target;
    var max = area.scrollHeight - area.clientHeight;
    var now = Math.max(0, Math.min(area.scrollTop, max)); /* 끝에서 튕기는 값 제외 */
    topButton.classList.toggle('is-visible', now >= TOP_SHOW_AT);
    if (now > 0 && Math.abs(now - last) < DIRECTION_MIN) return;
    var down = now > last && now > 0;
    last = now;
    genderFilter.collapse();
    if (down === scrolledDown) return;
    scrolledDown = down;
    phone.classList.toggle('is-scrolled-down', down);
    updateLift(false);
  }, { passive: true });

  /* 필터 줄은 '브랜드 · 혜택' 이 보이는 자리에서 시작 (왼쪽에 앞 칩 끝이 살짝 걸침) */
  document.querySelector('.plp-filter-list').scrollLeft = FILTER_START;

  /* PC: 가로로 긴 줄을 마우스로 끌어 넘기기 (터치는 기본 스크롤) */
  [].forEach.call(document.querySelectorAll('.plp-strip'), function (strip) {
    var start = null;
    var moved = false;
    strip.addEventListener('pointerdown', function (e) {
      moved = false;
      if (e.pointerType === 'mouse') start = { x: e.clientX, left: strip.scrollLeft };
    });
    window.addEventListener('pointermove', function (e) {
      if (!start) return;
      var dx = e.clientX - start.x;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add('is-dragging'); }
      if (moved) strip.scrollLeft = start.left - dx;
    });
    window.addEventListener('pointerup', function () { start = null; strip.classList.remove('is-dragging'); });
    strip.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  });

  /* 타이머: 열 때마다 1일 19:23:26 부터 줄어듦 */
  var text = document.querySelector('.fab-timer-text');
  var endAt = Date.now() + ((24 + 19) * 3600 + 23 * 60 + 26) * 1000;
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var s = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    var days = Math.floor(s / 86400);
    text.textContent = '기간 특가 ' + (days ? days + '일 ' : '') + two(Math.floor(s % 86400 / 3600)) + ':' + two(Math.floor(s % 3600 / 60)) + ':' + two(s % 60) + ' 남음';
  }
  tick();
  setInterval(tick, 1000);

  /* 처음 열 때: 성별필터는 중앙 펼침으로 시작 → 화면이 보이면 타이머 등장과 동시에 우측으로 */
  genderFilter.setState('center', { instant: true });
  updateLift(true);
  protoReady.then(function () { showFloating(period); });
})();
