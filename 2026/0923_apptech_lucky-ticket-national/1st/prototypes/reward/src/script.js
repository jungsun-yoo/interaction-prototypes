/* Reward — 체크 로티를 화면이 보인 뒤(protoReady, common.js) 한 번 재생
   동작 줄이기 설정이면 마지막 프레임으로 바로 */
(function () {
    var container = document.querySelector('.lottiePlayer');
    if (!container || !window.lottie) {
        console.error('Reward Lottie could not start: missing container or lottie-web.');
        return;
    }

    var rewardAnimation = lottie.loadAnimation({
        container: container,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        path: './src/lottie/lucky_reward_check.json',
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
    });
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var whenReady = window.protoReady || Promise.resolve();

    function playReward() {
        if (!rewardAnimation.isLoaded) return;
        if (reducedMotion.matches) rewardAnimation.goToAndStop(rewardAnimation.totalFrames - 1, true);
        else rewardAnimation.goToAndPlay(0, true);
    }

    rewardAnimation.addEventListener('DOMLoaded', function () { whenReady.then(playReward); });
    rewardAnimation.addEventListener('data_failed', function () { console.error('Reward Lottie could not be loaded.'); });
    reducedMotion.addEventListener('change', playReward);
})();
