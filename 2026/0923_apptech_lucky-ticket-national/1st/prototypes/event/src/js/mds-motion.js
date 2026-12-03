/* MDS 모션 토큰(../src/common/mds-motion.css)을 JS 애니메이션(WAAPI)에서 쓰기
   - MDSMotion.easing('power3-easeOut') -> 'cubic-bezier(...)'
     WAAPI 는 CSS var(...) 를 못 읽으므로 계산된 값을 넘김
   - MDSMotion.spring('elastic', { from: .75, to: 1 }) -> { keyframes, duration }
     스프링 토큰(stiffness · damping)을 mass 1 · 처음 속도 0 으로 풀어 120fps 키프레임으로 */
(function (global) {
    'use strict';
    function easing(name) {
        const value = getComputedStyle(document.documentElement).getPropertyValue(`--mds-motion-${name}`).trim();
        if (!value) console.warn(`MDS easing token not found: --mds-motion-${name}`);
        return value || 'ease';
    }
    function spring(name, { from = 0, to = 1 } = {}) {
        const style = getComputedStyle(document.documentElement);
        const stiffness = Number(style.getPropertyValue(`--mds-motion-spring-${name}-stiffness`).trim());
        const damping = Number(style.getPropertyValue(`--mds-motion-spring-${name}-damping`).trim());
        if (!(stiffness > 0 && damping > 0)) throw new RangeError('Invalid MDS spring tokens');
        const decay = damping / 2;
        const frequencySquared = stiffness - decay * decay;
        if (!(frequencySquared > 0)) throw new RangeError('Expected an underdamped MDS spring');
        const frequency = Math.sqrt(frequencySquared);
        // Bounds guarantee every future displacement and velocity stays settled.
        const displacementBound = Math.hypot(1, decay / frequency);
        const velocityBound = stiffness / frequency;
        const seconds = Math.max(Math.log(displacementBound / .001), Math.log(velocityBound / .001)) / decay;
        const frames = Math.ceil(seconds * 120);
        const duration = frames / 120 * 1000;
        const keyframes = [];
        for (let frame = 0; frame <= frames; frame++) {
            const time = frame / 120;
            const progress = 1 - Math.exp(-decay * time) *
                (Math.cos(frequency * time) + decay / frequency * Math.sin(frequency * time));
            keyframes.push({ offset: frame / frames, value: frame === frames ? to : from + (to - from) * progress });
        }
        return { keyframes, duration };
    }
    global.MDSMotion = Object.freeze({ easing, spring });
})(window);
