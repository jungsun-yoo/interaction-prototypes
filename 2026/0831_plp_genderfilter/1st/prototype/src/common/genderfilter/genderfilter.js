/* genderfilter.js — 성별필터 위치 · 펼침 (모양은 genderfilter.css)
   상태 3가지
   - center : 중앙 펼침 (타이머 없음)
   - right  : 우측 접힘 (타이머 있음)
   - rightOpen : 우측에서 펼침 (접힌 원을 누름) → 성별을 고르거나 스크롤하면 right 로
   left 와 width 를 같은 스프링(mds.motion.spring.normal)으로 동시에 움직여 가로 일직선으로 이동
   사용: genderFilter.setState('center' | 'right', { instant: true }) · genderFilter.collapse() · genderFilter.setLift(px)
   필요: Motion (CDN), mds-motion.css */
window.genderFilter = (function () {
  var OPEN_W = 144;
  var CLOSED_W = 44;
  var MARGIN = 10;     /* 우측 여백 */
  var BUTTON_W = 46;
  var fab = document.querySelector('.fab');
  var box = fab.querySelector('.gender-filter');
  var track = box.querySelector('.gender-track');
  var cursor = box.querySelector('.gender-cursor');
  var buttons = [].slice.call(box.querySelectorAll('.gender-button'));
  var recent = fab.querySelector('.fab-recent');
  var topButton = fab.querySelector('.fab-top');
  var root = getComputedStyle(document.documentElement);
  var SPRING = {
    type: 'spring',
    stiffness: parseFloat(root.getPropertyValue('--mds-motion-spring-normal-stiffness')),
    damping: parseFloat(root.getPropertyValue('--mds-motion-spring-normal-damping'))
  };
  var state = 'center';
  var selected = 0;
  /* 움직이는 값: 도중에 다시 불려도 지금 위치 · 속도에서 이어짐 */
  var values = {
    left: Motion.motionValue(0),
    width: Motion.motionValue(OPEN_W),
    cursor: Motion.motionValue(0),
    recent: Motion.motionValue(0),
    top: Motion.motionValue(0)
  };

  function mix(from, to, t) { return from + (to - from) * t; }

  function layout() {
    var width = state === 'right' ? CLOSED_W : OPEN_W;
    var room = fab.clientWidth - width;
    return { width: width, left: state === 'center' ? room / 2 : room - MARGIN };
  }

  function draw() {
    var width = values.width.get();
    var open = Math.max(0, Math.min(1, (width - CLOSED_W) / (OPEN_W - CLOSED_W)));
    var index = values.cursor.get();
    box.style.width = width + 'px';
    box.style.setProperty('--gender-open', open.toFixed(3));
    box.classList.toggle('is-closed', open < 0.01);
    box.style.transform = 'translateX(' + values.left.get() + 'px)';
    /* 접힐수록 고른 글자가 원 가운데로 오고, 검정 표시가 원을 꽉 채움 */
    track.style.transform = 'translateX(' + mix(-BUTTON_W * index - 1, 3, open) + 'px)';
    cursor.style.left = BUTTON_W * index + mix(1, 0, open) + 'px';
    cursor.style.top = mix(0, 3, open) + 'px';
    cursor.style.width = mix(CLOSED_W, BUTTON_W, open) + 'px';
    cursor.style.height = mix(CLOSED_W, 38, open) + 'px';
    recent.style.transform = 'translateY(' + -values.recent.get() + 'px)';
    topButton.style.transform = 'translateY(' + -values.top.get() + 'px)';
  }

  function move(name, to, instant) {
    if (instant) { values[name].jump(to); return; }
    Motion.animate(values[name], to, SPRING);
  }

  function apply(instant) {
    var target = layout();
    move('left', target.left, instant);
    move('width', target.width, instant);
    box.classList.toggle('is-right', state !== 'center');
    if (instant) draw();
  }

  function setState(next, options) {
    state = next;
    apply(!!(options && options.instant));
  }

  function collapse() {
    if (state === 'rightOpen') setState('right');
  }

  /* 최근 본 · 맨 위로 버튼이 올라가 있을 높이 */
  function setLift(lift, instant) {
    move('recent', lift.recent, instant);
    move('top', lift.top, instant);
    if (instant) draw();
  }

  function select(index) {
    selected = index;
    buttons.forEach(function (button, i) {
      button.classList.toggle('is-active', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
    move('cursor', index);
  }

  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      if (state === 'right') { setState('rightOpen'); return; }
      if (index !== selected) select(index);
      collapse();
    });
  });

  Object.keys(values).forEach(function (name) { values[name].on('change', draw); });
  /* 화면 너비가 바뀌면 모션 없이 자리만 다시 맞춤 */
  new ResizeObserver(function () { apply(true); }).observe(fab);

  return { setState: setState, collapse: collapse, setLift: setLift, get state() { return state; } };
})();
