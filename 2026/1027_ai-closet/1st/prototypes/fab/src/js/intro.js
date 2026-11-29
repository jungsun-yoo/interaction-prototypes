// FAB 코디 첫 방문 연출(툴팁)을 재생할지 정합니다. 랜딩 등장 글로우는 방문과 관계없이 항상 재생 (index.js)
// 실서비스: 유저별 최초 1회만 툴팁을 보여 주고, 재방문부터는 툴팁 없이 진행합니다.
// 프로토타입: 리뷰 때마다 보여야 하므로 ALWAYS_PLAY 로 매번 재생합니다. (실서비스 반영 시 false)
// 확인용 방문 상태 (우선순위 순):
//   1. 인덱스 옵션 '방문 상태' → <html data-visit="first|revisit"> (common.js 가 ?opt-visit 값으로 넣음)
//   2. 주소 ?intro=play (첫 방문) · ?intro=skip (재방문)
(() => {
    const ALWAYS_PLAY = true;
    const STORAGE_KEY = 'fab-codi-intro-seen';

    function hasSeen() {
        try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
    }
    function markSeen() {
        try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
    }

    const root = document.documentElement;
    const forced = root.dataset.visit || { play: 'first', skip: 'revisit' }[new URLSearchParams(location.search).get('intro')];
    const play = forced ? forced === 'first' : (ALWAYS_PLAY || !hasSeen());
    if (play) markSeen();
    window.codiIntro = { play };

    // 방문 상태는 화면을 열 때 정해지므로, 옵션에서 바꾸면 그 값으로 처음부터 다시 불러옵니다.
    const current = play ? 'first' : 'revisit';
    new MutationObserver(() => {
        const next = root.dataset.visit;
        if (!next || next === current) return;
        const url = new URL(location.href);
        url.searchParams.set('opt-visit', next);
        url.searchParams.delete('intro');
        location.replace(url);
    }).observe(root, { attributes: true, attributeFilter: ['data-visit'] });
})();
