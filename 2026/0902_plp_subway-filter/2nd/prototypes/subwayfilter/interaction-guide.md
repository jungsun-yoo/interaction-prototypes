# 2줄 노출 (PC · 모바일 패싯 없음) · 서브웨이 필터 — 인터랙션 가이드

> 개발 전달용 인터랙션 가이드입니다. 값은 MDS 모션 토큰(`src/common/mds-motion.css`) 기준입니다.
> 이 문서는 **2줄 노출 (PC · 모바일 패싯 없음)** 만 다룹니다. 1줄 + 더보기 (모바일 패싯 있음)는 subwayfilter-facet 폴더의 interaction-guide.md 를 보세요.

- 프로토타입: [index.html](./index.html) (`.SubwayFilter.type-2line`)
- Figma: 35272:520538
- 수정일: 2026-12-07 (**2nd — 1depth 등장을 라이브 캡/야구모자 값으로 (1줄 공통): 40ms 뒤 이동 300ms · power3.easeOut + 투명도 200ms · ease, 잘림 없음 · 리스트 바탕 없음 · 열림 0 → 104 한 번에 · 1depth 등장 시점: 열린 뒤 400ms (라이브 실측) · AI 아이콘 반복: 라이브 8s 값 · 모션 줄이기 설정 (필터 전체, 9)** (1 · 5) · AI 아이콘 반복 시작 시점: 등장이 끝나면 바로 · 글로우 고정 배경: SVG · 자리 0, 0 · 네이티브 지면은 PNG · 등장 원판: 글로우 상자 폭의 110%)

## 전달 범위

| 항목 | 처리 |
|---|---|
| 로티 | 없음 |
| AI 아이콘 · 배경 글로우 · 타이틀 텍스트 모션 | **코드로 처리** (CSS) |
| 글로우 고정 배경 이미지 | 웹 · 웹뷰: **SVG** (마크업 인라인) / 네이티브 지면: **PNG 3배** (Figma `staticGlow` 내보내기) — 3장 「고정 배경 이미지」 |
| 필터 열림 · 1depth 등장 · 키워드 선택 · 2depth 등장 · 닫힘 | **코드로 처리** (CSS 트랜지션 + 상태 클래스 JS) |

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **필터 열림 (높이 0 → 104 한 번에)** — 300ms · `mds.motion.power3.easeOut` · 1회 (1)
2. **AI 아이콘** — 등장 1.3s (MDS 외 회전 곡선 포함) → 끝나면 바로 반복 8s (크기 · 회전 한 주기, 라이브와 같음) · `mds.motion.power1.easeInOut` + 일부 구간 MDS 외 · 무한 (2)
3. **AI 배경 글로우** — 회전 3s · linear · 무한 / 1회 번쩍임 4s 회전 + 6s 페이드 (MDS 외) / 고정 배경 페이드인 2s (3)
4. **AI 타이틀 텍스트** — 그라디언트 흐름 4s · linear · 무한 / 쉬머 7s · `mds.motion.power3.easeInOut` · 무한, 문구가 바뀌면 처음부터 (4)
5. **1depth 2줄 등장 (높이 변화 없음)** — 열린 뒤 400ms (라이브와 같음), 40ms 뒤 이동 300ms · `mds.motion.power3.easeOut` + 투명도 200ms · `mds.motion.ease` (라이브와 같음 · 1줄 공통) · 1회 (5)
6. **키워드(1depth) 선택 (높이 104 → 68)** — 300ms · `mds.motion.power3.easeOut`, 2depth 우 → 좌 등장 600ms · `mds.motion.power3.easeInOut` (6)
7. **2depth 복수 선택 · 1depth 해제 (높이 68 → 104)** — 300ms · `mds.motion.power3.easeOut` (7)
8. **필터 닫힘** — 모션 없이 즉시 (8)
9. **모션 줄이기 설정** — 기기에서 켜져 있으면 필터 안 모든 모션을 끄고 바로 최종 모습 (라이브와 같음) (9)

- 이징은 MDS 모션 토큰 이름입니다. 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. MDS 에 없는 곡선만 값과 함께 '(MDS 외)'로 적었습니다.
- 세부 수치는 본문에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- **옮길 파일은 두 개**: `src/css/subway-filter.css` · `src/js/subway-filter.js` (+ 아이콘 `src/img/ic_subway.webp` · `ic_delete.svg`).
- **그 외 파일은 프로토타입 확인용**입니다. 옮기지 않습니다.
  - PLP 배경: 앱바 · 카테고리 탭 · 퀵필터 · 상품 리스트 이미지, 선택 필터 줄 · 세그먼트 · 정렬 줄 (`src/css/layout.css`)
  - 인덱스 카드 연결 · 선택 필터 줄 키워드 칩 (`src/js/subwayfilter_proto.js`)
  - 자동 재생 (`src/common/autoplay.*` · `src/js/subwayfilter_autoplay.js`)
  - 공통 `src/common/common.*` (폰 프레임 · 상태바 · 페이지 로딩 · 옵션 · 폰 동기화)
- **실서비스로 바꿀 값**
  - **1depth 등장 시점 (400ms, 바꾸지 않음)** — 필터가 열린 뒤 **400ms**(`subway-filter.js` 의 `LIST_DELAY_MS`)에 1depth 를 띄웁니다 (라이브와 같음). 실서비스는 키워드 데이터가 준비돼야 필터가 열리므로, 열린 뒤 400ms 는 그대로 씁니다. 이미 선택된 1depth 가 있거나 모션 줄이기 설정이면 바로 띄웁니다 (라이브와 같음). AI 아이콘은 이 시점과 무관하게 등장 1.3s 가 끝나면 바로 반복 (2).
  - 필터가 열리는 조건 — 프로토타입은 2단 탭 '캡/야구모자'를 누를 때, '전체'를 누르면 닫힘
  - 1depth · 2depth 키워드 목록 — `subway-filter.js` 의 `DEPTH1_ITEMS` · `DEPTH2_ITEMS` 샘플 데이터 (썸네일 `.thumb` 은 회색 자리만)
  - 1depth 2줄 나누기 — 프로토타입은 앞 절반 / 뒤 절반 (운영과 같음)

---

## 0. 구조 · 상태

### 마크업

```html
<section class="SubwayFilter type-2line">
  <div class="glow">…</div>                       <!-- 3. 배경 글로우 (z 1) -->
  <div class="content">                            <!-- z 2 -->
    <div class="title-wrapper">
      <div class="title">
        <div class="ic-subwayFilter"><img src="ic_subway.webp"></div>   <!-- 2. AI 아이콘 -->
        <div class="text-wrap"><div class="text-motion">인기 키워드를 분석했어요</div></div>
      </div>
    </div>
    <div class="list">                             <!-- JS 가 채움 -->
      <div class="row">[1depth …]</div>            <!-- 앞 절반 -->
      <div class="row">[1depth …]</div>            <!-- 뒤 절반 -->
    </div>
  </div>
</section>
```

1depth · 2depth 버튼은 같은 마크업입니다 (2depth 만 `is-2depth`).

```html
<button type="button" class="subway-item">
  <span class="thumb"></span>
  <span class="text-wrap"><span class="label">러닝의 계절</span><img class="ic-delete" src="ic_delete.svg"></span>
</button>
```

### 상태 클래스

| 클래스 | 붙는 곳 | 뜻 | 높이 |
|---|---|---|---|
| (없음) | `.SubwayFilter` | 닫힘 | 0 |
| `is-active` | `.SubwayFilter` | 열림 (처음부터 최종 높이) | 104 |
| `is-active is-list` | `.SubwayFilter` | 1depth 2줄 보임 | 104 |
| `is-active is-list has-selection` | `.SubwayFilter` | 1depth 선택 + 2depth | 68 |
| `is-selected` | `.subway-item` | 선택한 1depth · 2depth | — |
| `is-entrance` → `is-loop` | `.ic-subwayFilter` | 아이콘 등장 → 반복 | — |

높이 구성: 헤더 38 (위 12 + 타이틀 18 + 아래 8) + 리스트 66 (30 + 6 + 30) = 104 (열 때 바로 104) / 선택 시 헤더 38 + 30 = 68 (패싯 있는 경우의 1줄 높이와 같음)

### 타임라인

```
탭 '캡/야구모자'
  0ms     is-active      높이 0 → 104 (300ms, 한 번에) · 아이콘 등장 (1.3s, 끝나면 바로 반복) · 글로우 · 타이틀 모션 시작
  400ms   is-list        1depth 2줄 등장 (40ms 뒤 이동 300ms · 투명도 200ms, 높이는 104 그대로)
1depth 탭  has-selection  높이 104 → 68 (300ms) · 선택한 1depth 만 남고 2depth 등장 (600ms)
× 탭      해제           높이 68 → 104 (300ms) · 1depth 2줄로
탭 '전체'  닫힘           모든 클래스 제거 → 높이 0 즉시
```

---

## 1. 필터 열림

| 항목 | 값 |
|---|---|
| 대상 | `.SubwayFilter` |
| 트리거 | `is-active` 추가 |
| 속성 | height `0 → 104` **한 번에** (배경색도 같은 값으로) — 1depth 가 나올 때 다시 늘지 않아 아래 PLP 가 두 번 밀리지 않음 |
| 모션 | 300ms · `mds.motion.power3.easeOut` |
| 비고 | 높이 전환은 열림 · 선택 · 해제가 모두 같은 값 (1depth 등장 때는 높이 변화 없음). **닫힘(클래스 제거)에는 전환이 없어 즉시 0** |

```css
.SubwayFilter{
    height: 0;
    overflow: hidden;
    transition: background-color .3s var(--mds-motion-power3-easeOut); /* 닫힘: height 전환 없음 */
}
.SubwayFilter.is-active{
    height: 68px; /* 1줄 (패싯 있음) */
    transition: height .3s var(--mds-motion-power3-easeOut),
        background-color .3s var(--mds-motion-power3-easeOut);
}
.SubwayFilter.type-2line.is-active{height: 104px;} /* 2줄: 열 때 바로 최종 높이 */
.SubwayFilter.type-2line.is-active.is-list.has-selection{height: 68px;}
```

## 2. AI 아이콘

| 항목 | 값 |
|---|---|
| 대상 | `.ic-subwayFilter` (18 × 18) |
| 등장 (`is-entrance`, 1.3s, 1회) | scale `0 → 1.2 (25%) → 1` — `mds.motion.power3.easeInOut` → `mds.motion.power1.easeInOut` |
| | rotate `-140° → -20° (33%) → 0°` — `cubic-bezier(.33, 0, .2, .8)` → `cubic-bezier(.5, 1, .36, 1)` (MDS 외) |
| 반복 (`is-loop`, 8s, 무한) | 라이브 서브웨이 필터 값 그대로 (2026-12-07 실측) · 크기 · 회전이 **한 주기 8s** 로 묶임 · 바깥 이징 `mds.motion.power1.easeInOut` |
| | scale `1 → 0.8 (6.3%) → 0.8 (9.4%) → 1 (13.5%) → 1 (25%) → 0.8 (31.3%) → 1.1 (50%) → 0.85 (71.9%) → 1` |
| | rotate (반시계) `0 → -90° (6.3%) → -90° (9.4%) → -270° (20%) → -270° (25%) → -180° (31.3%) → 0 (43.8%) → 0` · 9.4% · 31.3% 에서 시작하는 구간만 `cubic-bezier(.33, 0, .4, 1)` (MDS 외) |
| | 흐름: 앞 3.5s(43.8%) 는 돌며 작아졌다 커지고, 뒤 4.5s 는 회전 없이 크기만 바뀜 |
| 전환 | **등장 1.3s 가 끝나면 바로** `is-entrance` → `is-loop` (등장 rotate 의 `animationend`). 1depth 등장 · 키워드 데이터 준비 시점과 무관 (MDS IconAI 와 같음). 등장 도중 닫히면 반복으로 넘어가지 않음 |
| 모션 줄이기 | `prefers-reduced-motion: reduce` 면 등장 · 반복 모두 `animation: none` — 기본 모습(크기 1 · 회전 0)으로 멈춰 보임 (라이브와 같음 · 필터 전체는 9) |

## 3. AI 배경 글로우

배경색 변수 `--subway-bg-rgb` 를 마스크 레이어들이 함께 씁니다. 배경색을 바꾸면 이 변수 하나만 바꿉니다.

| 레이어 | 값 |
|---|---|
| `.glow-top` 회전 그라디언트 | conic-gradient(`#99ACFF → #E476FF → #659EFF → #E3BCFF`), opacity 0.5, 각도 `0 → 360°` **3s · linear · 무한**. `::after` 가 배경색 + blur 12 로 아래쪽을 덮어 위 가장자리만 보이게 함 |
| `.glow-effect` 1회 번쩍임 | **글로우 상자 폭의 110%** 정원 (Figma `enteraceGlowSpinner` · 375 폭이면 412.5, 상자 가운데 · 높이가 폭의 약 45% 이하인 AI 타이틀 영역 기준) conic(`#AF69FF → #659EFF → #47E6ED`) blur 20, 회전 `180 → 360°` **4s** + 레이어 페이드아웃 `1 → 0` **6s**, 둘 다 `cubic-bezier(0, 0, .2, 1)` (MDS 외) · 1회 |
| `.glow-bg-img` 고정 배경 | 사다리꼴 **SVG** · 자리 **위 · 왼쪽 0, 0** · **360 × 48 고정** (화면 너비에 반응하지 않음, 늘리지 않음), 페이드인 `0 → 1` **2s · ease · 1s 뒤** · 1회. 네이티브 지면은 PNG (아래) |

- 회전 각도는 `@property --glow-angle` 로 등록해 애니메이션합니다.
- 1회 번쩍임은 끝나면 opacity 0 으로 남아 계속 그리지 않습니다.

### 고정 배경 이미지 — SVG 로 넣는 이유 · 네이티브 지면은 PNG

- **기준 디자인**: Figma `MDS 2.5 토큰 재설계` 의 `AITitle` (7639:10967) 안 `staticGlow` 레이어 — **위 · 왼쪽 0, 0 · 360 × 48**. 화면 너비가 달라도 **늘리거나 옮기지 않습니다** (오른쪽은 비어도 됨).
- **웹 · 웹뷰는 SVG** (마크업 안에 인라인, 프로토타입 `.glow-bg-img` 그대로). 이유:
  - Figma 레이어가 처음부터 **벡터**(사다리꼴 path + 선형 그라디언트 `#C2DAFF → #CCC2FF → #C2DAFF` + blur 12.5 + 360 × 48 클립)라, SVG 로 옮기면 원본과 같습니다.
  - 용량이 **약 1.3KB (gzip 약 0.6KB)** 로, 같은 그림을 3배 PNG(1080 × 144)로 만들면 **약 109KB** 입니다.
  - 마크업 안에 있어 **따로 받지 않습니다** — 1초 뒤 페이드인이 시작될 때 이미지가 아직 안 와 있는 일이 없습니다.
  - 파일 하나로 1x · 2x · 3x 화면 모두 선명합니다.
- **웹뷰가 아닌 네이티브 지면은 PNG** 로 넣습니다. 이유:
  - 네이티브의 기본 벡터 형식(Android VectorDrawable · Compose ImageVector · iOS 에셋 카탈로그)은 SVG 의 **blur 필터(`feGaussianBlur`)를 담지 못해** 흐림이 빠진 딱딱한 사다리꼴이 됩니다.
  - Figma `staticGlow` 레이어를 **PNG 3배(1080 × 144)** 로 내보내 **360 × 48 로 고정 배치**합니다. 자리(0, 0) · 크기 · 페이드인 값은 웹과 같습니다.
  - React Native 는 `react-native-svg` 가 `FeGaussianBlur` 를 지원하지만, 앱이 쓰는 버전과 세부 속성(`filterUnits` 등)을 기기에서 확인하기 전까지는 PNG 로 합니다.

## 4. AI 타이틀 텍스트

| 항목 | 값 |
|---|---|
| 대상 | `.text-motion` (13/18 · 600) |
| 그라디언트 흐름 | `#3060FF → #9860FF → #3060FF`, background-position `200% → 0%` **4s · linear · 무한** |
| 쉬머 | 흰 0.8 띠가 `-100% → 200%`, **7s 주기** 중 2 ~ 22% 구간만 이동 · `mds.motion.power3.easeInOut` · 무한 |
| 마스크 | `background-clip: text` + `-webkit-text-fill-color: transparent` |
| 문구 | 기본 `인기 키워드를 분석했어요` / 선택 시 `{1depth} 세부키워드를 찾아봤어요` |
| 문구 바뀔 때 | 애니메이션을 처음부터 다시 재생 (아래) |

```js
function setTitleText(text){
    if(textMotion.textContent === text) return;
    textMotion.textContent = text;
    textMotion.style.animation = 'none';
    void textMotion.offsetWidth; // 리플로우로 애니메이션 초기화
    textMotion.style.animation = '';
}
```

## 5. 1depth 2줄 등장

| 항목 | 값 |
|---|---|
| 대상 | `.list` 전체 — 2줄이 **한 덩어리로** 함께 내려옴 (2줄은 함께 가로 스크롤) |
| 트리거 | 필터가 열린 뒤 **400ms** 에 `is-list` 추가 (라이브와 같음 · 실서비스는 키워드 데이터가 준비돼야 필터가 열림). 이미 선택된 1depth 가 있거나 모션 줄이기 설정이면 바로 |
| 속성 | translateY `-40px → 0` · opacity `0 → 1` · visibility `hidden → visible` (바로) |
| 시간 · 이징 | 이동 **300ms · `mds.motion.power3.easeOut`** / 투명도 **200ms · `mds.motion.ease`** / 둘 다 **40ms 뒤** 시작 · 1회 |
| 겹침 | 잘림(clip) 없음 — 리스트(z 2)가 타이틀(z 3) **아래로 지나가며** 내려옴. 리스트 · 타이틀 모두 바탕 없음 |
| 기준 | 라이브 캡/야구모자 (`musinsa.com/category/120001/goods`, 2026-12-07 실측) — **2줄 · 1줄 공통** |
| 높이 | **104 그대로** (열 때 이미 104) |
| 레이아웃 | 좌우 여백 16 · 아이템 간격 4 · 줄 간격 6 · 스크롤바 숨김 |

```css
.SubwayFilter.type-2line .list{display: flex; flex-direction: column; row-gap: 6px; height: 66px; overflow-x: auto;}
.SubwayFilter.type-2line .list .row{display: flex; column-gap: 4px; width: max-content;}
.SubwayFilter .title-wrapper{position: relative; z-index: 3;}
.SubwayFilter .list{position: relative; z-index: 2; background-color: transparent; visibility: hidden; opacity: 0; transform: translate3d(0,-40px,0);}
.SubwayFilter.is-active.is-list .list{
    visibility: visible;
    animation: listFadeIn .2s var(--mds-motion-ease) 40ms both,
               listDrop .3s var(--mds-motion-power3-easeOut) 40ms both;
}
@keyframes listFadeIn{0% {opacity: 0;} 100% {opacity: 1;}}
@keyframes listDrop{0% {transform: translate3d(0,-40px,0);} 100% {transform: translate3d(0,0,0);}}
```

## 6. 키워드(1depth) 선택

| 항목 | 값 |
|---|---|
| 트리거 | 1depth 탭 → 아이템 `is-selected` + 컨테이너 `has-selection` |
| 높이 | `104 → 68` · 300ms · `mds.motion.power3.easeOut` |
| 레이아웃 | 선택한 1depth 만 남김 (나머지 `display: none`, 2줄 → 1줄) → `[선택 1depth] 8 \| 디바이더 1×18 \| 8 [2depth 가로 스크롤 … 16]` |
| 스크롤 | 앞쪽(선택 1depth + 디바이더)은 고정, **2depth 영역만** 가로 스크롤 |
| 2depth 등장 | translateX `60px → 0`, opacity `0 → 1` · 600ms · `mds.motion.power3.easeInOut` · 1회 (2depth 영역을 넣는 순간 재생) |
| 타이틀 | `{1depth} 세부키워드를 찾아봤어요` 로 바꾸고 텍스트 모션 다시 재생 |

```css
.SubwayFilter.type-2line.has-selection .list{flex-direction: row; height: 30px; column-gap: 0; overflow-x: hidden; padding-right: 0;}
.SubwayFilter.type-2line.has-selection .list .row{display: contents;}
.SubwayFilter.type-2line.has-selection .list .row > .subway-item:not(.is-selected){display: none;}
.SubwayFilter .list .depth2-list{
    flex: 1 1 auto; min-width: 0;
    padding: 0 16px 0 8px;           /* 여백을 스크롤 영역 안쪽에 둬야 아이템이 여백에서 잘리지 않음 */
    overflow-x: auto;
    animation: depth2Show .6s var(--mds-motion-power3-easeInOut) forwards;
}
```

## 7. 2depth 복수 선택 · 1depth 해제

| 동작 | 결과 |
|---|---|
| 2depth 탭 | 그 아이템 `is-selected` 토글 — **여러 개 선택 가능** (운영과 같음), 모션 없음 |
| 선택한 1depth 탭 (× 아이콘) | `is-selected` · `has-selection` 제거, 2depth 영역 제거, 높이 `68 → 104` · 300ms · `mds.motion.power3.easeOut`, 타이틀 기본 문구로 |

### 아이템 모양

| 상태 | 값 |
|---|---|
| 공통 | 높이 30 · 라운드 99 · 좌 3 / 우 10 · 간격 4 · 썸네일 24 원 · 13/18 |
| 1depth 기본 | 보더 1 `rgba(#334CFF, .1)` · 바탕 `rgba(#334CFF, .1)` · 글자 `rgba(#334CFF, .9)` 400 |
| 1depth 선택 | 바탕 `#334CFF` · 글자 흰색 600 · 우 8 · 삭제 아이콘 12 보임 |
| 2depth 기본 | 보더 1 `rgba(#4A60FF, .1)` · 바탕 `rgba(#334CFF, .08)` · 글자 `rgba(#334CFF, .65)` |
| 2depth 선택 | 보더 1 `rgba(#4A60FF, .7)` · 바탕 `rgba(#334CFF, .1)` · 글자 `#334CFF` 600 · 삭제 아이콘 없음 |

## 8. 필터 닫힘

| 항목 | 값 |
|---|---|
| 트리거 | 탭 '전체' (실서비스는 다른 카테고리로 이동) |
| 결과 | 높이 **즉시 0** (모션 없음, 운영과 같음), 선택 · 2depth · 타이틀 · 아이콘 상태 모두 처음으로 |
| 주의 | 열린 뒤 400ms 안에 닫았다 다시 열 때 이전 예약이 리스트를 일찍 띄우지 않게, 400ms 타이머를 닫힘 · 열림 때 지움 |

```js
function open(){
    root.classList.add('is-active');
    icon.classList.add('is-entrance');
    clearTimeout(listTimer);
    listTimer = setTimeout(() => {
        root.classList.add('is-list');
    }, 400); // 열린 뒤 400ms (라이브와 같음)
}
// AI 아이콘은 데이터와 무관 — 등장이 끝나면 바로 반복
icon.addEventListener('animationend', e => {
    if(e.target !== icon || e.animationName !== 'iconEntranceRotate' || !icon.classList.contains('is-entrance')) return;
    icon.classList.replace('is-entrance', 'is-loop');
});
function close(){
    clearTimeout(listTimer);
    root.classList.remove('is-active', 'is-list', 'has-selection');
    icon.classList.remove('is-entrance', 'is-loop');
    // 선택 해제 · 2depth 제거 · 타이틀 기본 문구
}
```

---

## 9. 모션 줄이기 설정

| 항목 | 값 |
|---|---|
| 조건 | 기기 설정 '동작 줄이기'(`prefers-reduced-motion: reduce`)가 켜져 있을 때. 라이브 `UISubwayFilter*` 의 규칙과 같음 |
| 필터 열림 · 1depth | 높이 전환 없이 바로 최종 높이, 1depth 는 **400ms 를 기다리지 않고 바로** 최종 모습 (`is-list` 를 열림과 함께) |
| AI 아이콘 | 등장 · 반복 끔 → 크기 1 · 회전 0 으로 멈춤 |
| 타이틀 텍스트 | 그라디언트 흐름 · 반짝임 끔 → 그라디언트 첫 위치에 멈춤 |
| 배경 글로우 | 위 그라디언트 회전 · 등장 번쩍임 끔 (번쩍임은 보이지 않음), 고정 배경은 페이드 없이 바로 보임 |
| 1depth 선택 · 해제 | 높이 전환 없이 즉시, 2depth 는 등장 모션 없이 바로 |

```css
@media (prefers-reduced-motion: reduce){
    .SubwayFilter, .SubwayFilter.is-active, .SubwayFilter .list{ transition: none !important; }
    .SubwayFilter .ic-subwayFilter, .SubwayFilter .text-motion,
    .SubwayFilter .glow .glow-top, .SubwayFilter .glow .glow-effect, .SubwayFilter .glow .glow-effect .effect,
    .SubwayFilter .glow-bg-img, .SubwayFilter .list, .SubwayFilter .list .depth2-list{ animation: none !important; }
    .SubwayFilter.is-active .glow-bg-img{ opacity: 1; }
    .SubwayFilter.is-active.is-list .list{ opacity: 1; transform: none; }
}
```
```js
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// open(): 동작 줄이기면 is-list · 아이콘 is-loop 를 열림과 함께 붙이고 400ms 타이머를 쓰지 않음
```

---

## 체크리스트

- [ ] 열림은 0 → 104 한 번에, 1depth 등장 때 높이 변화 없음 (아래 PLP 가 한 번만 밀림) · 높이 전환은 열림 · 선택 · 해제 모두 300ms · `mds.motion.power3.easeOut`, 닫힘만 즉시
- [ ] 1depth 2줄이 따로가 아니라 **함께** 가로 스크롤
- [ ] 1depth 등장은 라이브와 같은 값 (1줄 공통) — 리스트 전체 위 40px → 제자리, 40ms 뒤 이동 300ms · `mds.motion.power3.easeOut` · 투명도 200ms · `mds.motion.ease`, 잘림 없이 타이틀 아래로 지나감
- [ ] 선택 후 2depth 영역만 가로 스크롤 (선택 1depth · 디바이더 고정)
- [ ] 2depth 복수 선택
- [ ] 글로우 고정 배경은 SVG · 위 · 왼쪽 0, 0 · 360 × 48 고정 (화면이 넓어져도 커지지 않음) · 네이티브 지면은 PNG 3배
- [ ] 타이틀 문구가 바뀌면 텍스트 모션 처음부터
- [ ] 동작 줄이기 설정이면 필터 안 모션 없이 바로 최종 모습, 1depth 도 바로 (9)
- [ ] 모바일 탭 하이라이트 제거 (`-webkit-tap-highlight-color: transparent`)
