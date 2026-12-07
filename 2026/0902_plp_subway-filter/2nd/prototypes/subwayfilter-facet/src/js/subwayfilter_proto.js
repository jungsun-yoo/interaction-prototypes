/* subwayfilter_proto.js — 프로토타입 확인용 연결 (개발 전달 대상 아님)
   ① 인덱스 옵션 카드 스위치 → 필터 열기/닫기 · 원뎁스/투뎁스 선택/해제 (proto-action, QR 로 연결된 폰에도 감)
   ② 필터 상태 → 인덱스 카드에 알림 (protoOptions.report, 스위치 켜짐 · 흐림 조건)
   ③ PLP 배경 '선택 필터 줄'의 키워드 칩 (패싯 없음만): 1depth 를 따라가고 × 로 해제
   subway-filter.js 다음에 불러옴 */
(function () {

const SF = window.SubwayFilter;
const { root, list } = SF;
const tabContent = document.querySelector('.TabContent');

/* 카드 스위치용 샘플: 켜면 원뎁스 '러닝의 계절' · 투뎁스 '러닝캡' 선택, 끄면 선택한 것 모두 해제 */
const SAMPLE_DEPTH1 = '러닝의 계절';
const SAMPLE_DEPTH2 = '러닝캡';
const findItem = (selector, label) => Array.from(list.querySelectorAll(selector))
    .find(el => el.querySelector('.label').textContent.trim() === label);

const ACTIONS = {
    'open': () => tabContent.querySelector('.tab-cap').click(),  // 2단 탭 이미지도 함께 바뀜
    'close': () => tabContent.querySelector('.tab-all').click(),
    'depth1-on': () => setDepth1(true),
    'depth1-off': () => setDepth1(false),
    'depth2-on': () => findItem('.depth2-list .subway-item:not(.is-selected)', SAMPLE_DEPTH2)?.click(),
    'depth2-off': () => list.querySelectorAll('.depth2-list .subway-item.is-selected').forEach(el => el.click())
};
window.addEventListener('proto-action', e => ACTIONS[e.detail.id]?.());

function setDepth1(on){
    if(!root.classList.contains('is-list')) return; // 리스트가 보이기 전엔 무시
    const selected = SF.selectedDepth1();
    if(!on){ if(selected) SF.deselectItem(selected); return; }
    if(selected) return;
    const item = findItem('.subway-item:not(.is-2depth)', SAMPLE_DEPTH1);
    if(item) SF.selectItem(item);
}

/* 상태가 바뀔 때마다(클래스 · 2depth 추가/삭제) 한 번에 모아 알림 — 핵심 코드는 건드리지 않음 */
const keywordChip = document.querySelector('.selected-filter .chip-keyword');
let lastReport = '';

function sync(){
    const selected = SF.selectedDepth1();
    if(keywordChip && selected) keywordChip.querySelector('.chip-label').textContent = selected.querySelector('.label').textContent;
    if(!window.protoOptions) return;
    const state = {
        'filter-state': SF.isOpen() ? '열림' : '닫힘',
        'depth1-state': !root.classList.contains('is-list') ? '-' : selected ? '선택' : '없음',
        'depth2-state': list.querySelector('.depth2-list .subway-item.is-selected') ? '선택' : '없음'
    };
    const key = JSON.stringify(state);
    if(key === lastReport) return; // 같은 상태는 다시 보내지 않음
    lastReport = key;
    protoOptions.report(state);
}
new MutationObserver(sync).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
sync();

/* 키워드 칩 × = 1depth 선택 해제 (칩은 CSS 가 .has-selection 일 때만 보여 줌) */
keywordChip?.addEventListener('click', () => {
    const selected = SF.selectedDepth1();
    if(selected) SF.deselectItem(selected);
});

})();
