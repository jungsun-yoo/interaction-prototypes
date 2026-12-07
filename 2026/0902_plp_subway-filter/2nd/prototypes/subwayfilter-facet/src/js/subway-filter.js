/* subway-filter.js — 서브웨이 필터 핵심 인터랙션 (개발 전달 대상)
   두 타입(subwayfilter · subwayfilter-facet 폴더)이 같은 파일을 씀 — 고치면 두 폴더 모두 같이
   열기 · 닫기 / 1depth 선택 · 해제 / 2depth 등장 · 복수 선택 / AI 타이틀 문구
   - 패싯 없음(.type-2line): 1depth 2줄이 함께 가로 스크롤
   - 패싯 있음: 1depth 1줄 + 더보기 → subway-filter-more.js 가 hooks 로 붙음
   - 인덱스 카드 · 선택 필터 줄 같은 프로토타입 확인용 연결은 subwayfilter_proto.js
   가이드: ../../interaction-guide.md */
(function () {

const root = document.querySelector('.SubwayFilter');
const icon = root.querySelector('.ic-subwayFilter');
const list = root.querySelector('.list');
const textMotion = root.querySelector('.text-motion');
const IS_2LINE = root.classList.contains('type-2line');

/* 필터가 열린 뒤 1depth 리스트가 나오기까지 — 400ms (라이브와 같음 · 실서비스는 키워드 데이터가 준비돼야 필터가 열림)
   AI 아이콘과는 무관 (아이콘은 등장이 끝나면 바로 반복, 아래 animationend) */
const LIST_DELAY_MS = 400;

const TITLE = {
    default: '인기 키워드를 분석했어요',
    expanded: 'AI가 분석한 인기 키워드',
    selected: keyword => `${keyword} 세부키워드를 찾아봤어요`
};

/*------ 샘플 데이터 (실서비스는 API 값) ------------*/
const DEPTH1_ITEMS = [
    '러닝의 계절', '한여름 햇빛 차단', '자수 디테일', '야구시즌 필수템', '올데이 올블랙', '로고 포인트',
    '모자전문 브랜드', '스포츠 브랜드', '컬러 포인트', '메쉬 트러커 캡', '별점높은', '아웃도어 캠프캡',
    '얼굴소멸 모자', '얼굴소멸 모자', '가성비 브랜드', '명품 브랜드', '코듀로이 모자', '로고 포인트'
];
const DEPTH2_ITEMS = ['러닝캡', '메쉬 소재', '자외선 차단', '경량', '스트랩 조절', '반사 디테일', '접이식', '땀 흡수', '와이드 챙'];

function itemMarkup(label, is2depth){
    return `<button type="button" class="subway-item${is2depth ? ' is-2depth' : ''}">`
        + '<span class="thumb"></span>'
        + `<span class="text-wrap"><span class="label">${label}</span>`
        + '<img src="./src/img/ic_delete.svg" width="12" height="12" alt="" class="ic-delete"></span>'
        + '</button>';
}

/* 패싯 없음: 앞 절반 / 뒤 절반 2줄 (운영과 같음) · 패싯 있음: 1줄 */
if(IS_2LINE){
    const half = Math.ceil(DEPTH1_ITEMS.length / 2);
    const row = labels => `<div class="row">${labels.map(label => itemMarkup(label, false)).join('')}</div>`;
    list.innerHTML = row(DEPTH1_ITEMS.slice(0, half)) + row(DEPTH1_ITEMS.slice(half));
} else {
    list.innerHTML = DEPTH1_ITEMS.map(label => itemMarkup(label, false)).join('');
}

/* 더보기(subway-filter-more.js)가 끼어드는 자리. 없으면 아무 일 없음 */
const hooks = {
    deferDepth2: null, // (render) => true 면 2depth 등장을 미룸 (펼친 리스트가 다 접힌 뒤)
    cancel: null,      // 미뤄 둔 2depth 등장 취소
    onClose: null      // 필터 닫힐 때 펼침 상태 정리
};

/*------ 열기 / 닫기 ------------*/
let listTimer = 0;

const isOpen = () => root.classList.contains('is-active');

/* 모션 줄이기 설정 (라이브와 같음): 1depth 를 기다리지 않고 바로 · 아이콘은 바로 반복 상태(애니메이션은 CSS 에서 끔) */
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function open(){
    if(isOpen()) return;
    root.classList.add('is-active');      // 높이 0 → 68 (헤더 38 + 1줄 자리 30, 두 타입 같음)

    if(reduceMotion()){
        icon.classList.add('is-loop');
        root.classList.add('is-list');
        return;
    }
    icon.classList.add('is-entrance');    // AI 아이콘 등장 1.3s

    clearTimeout(listTimer);
    listTimer = setTimeout(() => {
        root.classList.add('is-list');     // 1depth 등장 · 2줄은 높이 68 → 104 (1줄은 68 그대로)
    }, LIST_DELAY_MS);
}

/* AI 아이콘: 등장(1.3s)이 끝나면 바로 반복 — 데이터 준비 시점과 무관 (MDS IconAI 와 같음)
   등장 도중 닫히면 클래스가 빠져 animationend 가 오지 않으므로 반복으로 넘어가지 않음 */
icon.addEventListener('animationend', e => {
    if(e.target !== icon || e.animationName !== 'iconEntranceRotate' || !icon.classList.contains('is-entrance')) return;
    icon.classList.replace('is-entrance', 'is-loop');
});

/* 닫기는 모션 없이 바로 (운영과 같음) */
function close(){
    if(!isOpen()) return;
    clearTimeout(listTimer);
    hooks.cancel?.();
    hooks.onClose?.();
    root.classList.remove('is-active', 'is-list', 'has-selection');
    icon.classList.remove('is-entrance', 'is-loop');
    list.querySelectorAll('.subway-item.is-selected').forEach(el => el.classList.remove('is-selected'));
    removeDepth2();
    setTitleText(TITLE.default);
}

/*------ 1depth 선택 / 해제 · 2depth 복수 선택 (리스트에 클릭 하나만 검) ------------*/
list.addEventListener('click', e => {
    const item = e.target.closest('.subway-item');
    if(!item) return;
    if(item.classList.contains('is-2depth')){
        item.classList.toggle('is-selected'); // 2depth 는 여러 개 선택 가능
    } else if(item.classList.contains('is-selected')){
        deselectItem(item);
    } else {
        selectItem(item);
    }
});

const selectedDepth1 = () => list.querySelector('.subway-item.is-selected:not(.is-2depth)');

/* 선택: 선택한 1depth 만 남기고(높이 104 → 68) 옆에 2depth 등장 */
function selectItem(item){
    item.classList.add('is-selected');
    root.classList.add('has-selection');
    setTitleText(TITLE.selected(item.querySelector('.label').textContent));

    const render = () => renderDepth2(item);
    if(!hooks.deferDepth2?.(render)) render();
}

/* 해제: 2depth 를 걷고 1depth 전체로 (높이 68 → 104) */
function deselectItem(item){
    item.classList.remove('is-selected');
    root.classList.remove('has-selection');
    setTitleText(TITLE.default);
    hooks.cancel?.();
    removeDepth2();
}

/* [선택한 1depth] | 디바이더 | [2depth 가로 스크롤] — 넣는 순간 등장 모션 재생 */
function renderDepth2(item){
    removeDepth2();
    const divider = document.createElement('div');
    divider.className = 'divider';
    const depth2List = document.createElement('div');
    depth2List.className = 'depth2-list';
    depth2List.innerHTML = DEPTH2_ITEMS.map(label => itemMarkup(label, true)).join('');
    item.after(divider, depth2List);
}

function removeDepth2(){
    list.querySelector('.divider')?.remove();
    list.querySelector('.depth2-list')?.remove();
}

/*------ AI 타이틀 문구: 바꿀 때 그라디언트 · 시머를 처음부터 다시 ------------*/
function setTitleText(text){
    if(textMotion.textContent === text) return;
    textMotion.textContent = text;
    textMotion.style.animation = 'none';
    void textMotion.offsetWidth; // 리플로우로 애니메이션 초기화
    textMotion.style.animation = '';
}

/*------ 2단 탭: '캡/야구모자' = 열기 · '전체' = 닫기 (PLP 배경 이미지 위 투명 버튼) ------------*/
const tabContent = document.querySelector('.TabContent');
tabContent.querySelector('.tab-cap').addEventListener('click', () => { tabContent.classList.add('is-cap'); open(); });
tabContent.querySelector('.tab-all').addEventListener('click', () => { tabContent.classList.remove('is-cap'); close(); });

/* 다른 파일(더보기 · 프로토타입 연결)이 쓰는 것만 내보냄 */
window.SubwayFilter = { root, list, hooks, TITLE, isOpen, open, close, selectItem, deselectItem, selectedDepth1, setTitleText };

})();
