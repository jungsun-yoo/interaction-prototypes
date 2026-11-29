/* ════════════════════════════════════════════════════
   thumbnail.js — 분석 완료 시 완료 이미지 사선 마스크 등장 (핵심 모션 2)
   - 경계가 부드러운 사선 마스크(linear-gradient, --image-mask-angle)가 섬네일을 한쪽 끝에서 반대쪽 끝까지 지나가며 완료 이미지를 드러냄
   - 마스크 경계 위치 --reveal-edge 만 애니메이션 (시간 --image-mask-duration · 이징 --image-mask-easing, thumbnail.css)
   - 쓰는 곳: index.js revealComplete → ThumbnailReveal.revealAll(이미지들)
   ════════════════════════════════════════════════════ */
window.ThumbnailReveal = (() => {
    function readTime(styles, name, fallback) {
        const time = styles.getPropertyValue(name).trim().match(/^([+]?(?:\d+\.?\d*|\.\d+))(ms|s)$/);
        const duration = time ? Number(time[1]) * (time[2] === 's' ? 1000 : 1) : NaN;
        return Number.isFinite(duration) ? duration : fallback;
    }

    // CSS 변수를 전환마다 읽음 (thumbnail.css :root)
    function readOptions() {
        const styles = getComputedStyle(document.documentElement);
        const degrees = styles.getPropertyValue('--image-mask-angle').trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))deg$/);
        let easing = styles.getPropertyValue('--image-mask-easing').trim();
        try {
            easing = new KeyframeEffect(null, [], { easing }).getTiming().easing;
        } catch {
            easing = 'ease';
        }
        return {
            duration: readTime(styles, '--image-mask-duration', 600),
            angle: degrees ? Number(degrees[1]) : 105,
            easing,
        };
    }

    // 사선 방향으로 잰 섬네일 길이만큼 경계가 지나감. 번짐(feather)은 가로 3배 + 세로 길이로 넓게 → 부드러운 사선
    function reveal(image, { duration, angle, easing }) {
        const rad = angle * Math.PI / 180;
        const x = Math.abs(Math.sin(rad));
        const y = Math.abs(Math.cos(rad));
        const width = image.clientWidth;
        const height = image.clientHeight;
        const length = width * x + height * y;
        const feather = width * 3 * x + height * y;
        const start = -feather / 2 - 1;              // 시작: 완전히 가려짐
        const end = length + feather / 2 + 1;        // 끝: 완전히 보임
        image.style.setProperty('--reveal-feather', `${feather}px`);
        image.style.setProperty('--reveal-edge', `${start}px`);
        image.classList.add('is-masking');
        const animation = image.animate({ '--reveal-edge': [`${start}px`, `${end}px`] }, { duration, easing, fill: 'both' });
        return animation.finished.catch(() => {}).then(() => {
            animation.cancel();
            image.classList.remove('is-masking');
            image.style.removeProperty('--reveal-edge');
            image.style.removeProperty('--reveal-feather');
        });
    }

    // 여러 섬네일을 동시에 (같은 시간 · 같은 이징)
    function revealAll(images) {
        const options = readOptions();
        return Promise.all(images.map(image => reveal(image, options)));
    }

    return { revealAll };
})();
