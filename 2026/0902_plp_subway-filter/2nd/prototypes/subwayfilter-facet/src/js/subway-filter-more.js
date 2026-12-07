/* subway-filter-more.js — 더보기 (패싯 있는 경우만, subwayfilter-facet 폴더)
   더보기 / 닫기 버튼 · 딤 · 위로 스와이프로 1depth 를 여러 줄로 펼침 / 접힘
   subway-filter.js 다음에 불러옴 (SubwayFilter.hooks 에 끼어듦)
   가이드: ../../interaction-guide.md */
(function () {

const { root, list, hooks, TITLE, isOpen, setTitleText } = window.SubwayFilter;
const sorting = root.querySelector('.title-wrapper .sorting');
const sortingText = sorting.querySelector('.text');

const isExpanded = () => root.classList.contains('is-expanded');
/* 모션 줄이기 설정 (라이브와 같음): 전환이 없어 transitionend 가 오지 않으므로 접힘 · 2depth 등장을 바로 처리 */
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

sorting.addEventListener('click', () => {
    if(isExpanded()){
        closeList();
    } else {
        expandList();
        setTitleText(TITLE.expanded);
    }
});

/* 딤을 누르면 닫는다 (운영 버전과 같음) */
document.querySelector('.subway-dim')?.addEventListener('click', () => {
    if(isExpanded()) closeList();
});

/* 닫기 버튼 / 위로 스와이프 / 딤이 공유하는 닫기 동작 */
function closeList(){
    collapseList();
    setTitleText(TITLE.default);
}

/*------ 펼침 / 접힘 ------------*/
function expandList(){
    list.removeEventListener('transitionend', onCollapseEnd);
    sortingText.textContent = '닫기';
    sorting.setAttribute('aria-expanded', 'true');
    root.classList.remove('is-collapsing');

    // 펼친 뒤의 최종 높이를 먼저 재고, 접힌 상태에서 트랜지션을 시작한다
    const height = measureExpandedHeight();
    root.classList.add('is-expanded');
    list.style.height = height + 'px';
}

/* 펼침 상태의 padding / gap 까지 반영된 실제 높이를 측정 (트랜지션 없이) */
function measureExpandedHeight(){
    list.style.transition = 'none';
    root.classList.add('is-expanded');
    list.style.height = 'auto';

    const height = list.offsetHeight;

    // 접힌 상태로 되돌리고 확정시킨 뒤에 트랜지션을 다시 켠다
    list.style.height = '';
    root.classList.remove('is-expanded');
    void list.offsetHeight;
    list.style.transition = '';

    return height;
}

function collapseList(immediate){
    sortingText.textContent = '더보기';
    sorting.setAttribute('aria-expanded', 'false');
    root.classList.remove('is-expanded'); // 배경색은 바로 원래대로
    list.style.height = '';               // CSS 기본 높이(1줄)로 복귀

    if(immediate || reduceMotion()){
        root.classList.remove('is-collapsing');
        return;
    }
    // 칩은 바로 1줄로, 높이(회색 패널)만 줄어드는 동안 넘쳐 보이게 유지 (운영과 같음)
    root.classList.add('is-collapsing');
    list.addEventListener('transitionend', onCollapseEnd);
}

function onCollapseEnd(e){
    if(e.propertyName !== 'height') return;
    root.classList.remove('is-collapsing');
    list.removeEventListener('transitionend', onCollapseEnd);
}

// 화면 폭이 바뀌면 줄바꿈 결과가 달라지므로 높이를 다시 측정
window.addEventListener('resize', () => {
    if(!isExpanded()) return;
    list.style.height = 'auto';
    list.style.height = list.offsetHeight + 'px';
});

/*------ 펼친 채 1depth 선택: 다 접힌 뒤에 2depth 등장 ------------*/
/* transitionend 는 탭이 백그라운드거나 높이 변화가 없으면 오지 않으므로
   타이머 폴백을 함께 걸고, 먼저 오는 쪽만 실행한다 */
const COLLAPSE_FALLBACK_MS = 400; // --dur-base 0.3s + 여유
let pendingCollapse = null;

function cancelAfterCollapse(){
    if(!pendingCollapse) return;
    clearTimeout(pendingCollapse.timer);
    list.removeEventListener('transitionend', pendingCollapse.onEnd);
    pendingCollapse = null;
}

hooks.deferDepth2 = render => {
    if(!isExpanded()) return false;
    collapseList();
    cancelAfterCollapse();
    if(reduceMotion()){ render(); return true; }
    const run = () => { cancelAfterCollapse(); render(); };
    const onEnd = e => { if(e.propertyName === 'height') run(); };
    pendingCollapse = { onEnd, timer: setTimeout(run, COLLAPSE_FALLBACK_MS) };
    list.addEventListener('transitionend', onEnd);
    return true;
};
hooks.cancel = cancelAfterCollapse;
hooks.onClose = () => collapseList(true);

/*------ 펼친 상태에서 위로 스와이프 = 닫기 (모바일 터치 전용) ------------*/
/* 브라우저에 swipe 이벤트는 없어서 pointer 이벤트로 거리 + 속도를 직접 본다.
   펼친 리스트 어디서 시작해도 됨 (키워드 위 · 아래 띠 모두, 운영과 같음) */
const SWIPE_SLOW_DISTANCE = 40;   // 천천히 밀 때 필요한 거리
const SWIPE_FLICK_DISTANCE = 12;  // 빠르게 튕길 때 필요한 최소 거리
const SWIPE_FLICK_VELOCITY = 0.3; // px/ms. 이보다 빠르면 플릭으로 본다

let swipe = null; // { x, y, time }
let didSwipeClose = false;

list.addEventListener('pointerdown', e => {
    didSwipeClose = false;
    if(e.pointerType !== 'touch' || !isOpen() || !isExpanded()) return; // 마우스 드래그로는 닫지 않는다
    swipe = { x: e.clientX, y: e.clientY, time: e.timeStamp };
});

/* 손가락이 리스트 밖으로 나가도 끝까지 추적해야 하므로 window 에서 듣는다.
   (setPointerCapture 를 쓰면 pointerup 까지 list 로 리타깃돼 아이템 click 이 죽는다) */
window.addEventListener('pointermove', e => {
    if(!swipe) return;
    const dx = e.clientX - swipe.x;
    const distance = swipe.y - e.clientY; // 위로 이동한 거리
    if(distance <= 0 || distance <= Math.abs(dx)) return; // 아래로 가거나 가로가 우세하면 무시

    const velocity = distance / Math.max(e.timeStamp - swipe.time, 1);
    const isFlick = velocity >= SWIPE_FLICK_VELOCITY && distance >= SWIPE_FLICK_DISTANCE;
    if(!isFlick && distance < SWIPE_SLOW_DISTANCE) return;

    swipe = null;
    didSwipeClose = true;
    closeList();
});

['pointerup', 'pointercancel'].forEach(type => {
    window.addEventListener(type, () => { swipe = null; });
});

// 스와이프로 닫은 경우 이어지는 아이템 클릭은 무시한다 (캡처 단계라 아이템 처리보다 먼저)
list.addEventListener('click', e => {
    if(!didSwipeClose) return;
    didSwipeClose = false;
    e.stopPropagation();
    e.preventDefault();
}, true);

})();
