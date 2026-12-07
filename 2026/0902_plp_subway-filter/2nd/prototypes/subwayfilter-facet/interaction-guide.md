# 1줄 + 더보기 (모바일 패싯 있음) · 서브웨이 필터 — 인터랙션 가이드

> 개발 전달용 인터랙션 가이드입니다. 값은 MDS 모션 토큰(`src/common/mds-motion.css`) 기준입니다.
> 이 문서는 **1줄 + 더보기 (모바일 패싯 있음)** 를 다룹니다. AI 아이콘 · 글로우 · 타이틀 텍스트 · 2depth 는 2줄 노출 (subwayfilter 폴더)과 값이 같습니다. 이 문서만 보고 구현할 수 있게 모두 적어 두었습니다.

- 프로토타입: [index.html](./index.html) (`.SubwayFilter`)
- Figma: 35565:562200
- 수정일: 2026-12-07 (**2nd — 1depth 등장을 라이브 캡/야구모자 값으로 (2줄 공통): 40ms 뒤 이동 300ms · power3.easeOut + 투명도 200ms · ease, 잘림 없음 · 리스트 바탕은 펼침 때만 · 1depth 등장 시점: 열린 뒤 400ms (라이브 실측) · AI 아이콘 반복: 라이브 8s 값 · 모션 줄이기 설정 (필터 전체, 9)** (3) · AI 아이콘 반복 시작 시점: 등장이 끝나면 바로 · 글로우 고정 배경: SVG · 자리 0, 0 · 네이티브 지면은 PNG · 등장 원판: 글로우 상자 폭의 110%)

## 전달 범위

| 항목 | 처리 |
|---|---|
| 로티 | 없음 |
| AI 아이콘 · 배경 글로우 · 타이틀 텍스트 모션 | **코드로 처리** (CSS) |
| 글로우 고정 배경 이미지 | 웹 · 웹뷰: **SVG** (마크업 인라인) / 네이티브 지면: **PNG 3배** (Figma `staticGlow` 내보내기) — 2장 「고정 배경 이미지」 |
| 필터 열림 · 1depth 등장 · 더보기 펼침 / 접힘(딤 · 스와이프) · 키워드 선택 · 2depth 등장 · 닫힘 | **코드로 처리** (CSS 트랜지션 + 상태 클래스 JS) |

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **필터 열림 (높이 0 → 68)** — 300ms · `mds.motion.power3.easeOut` · 1회 (1)
2. **AI 아이콘 · 배경 글로우 · 타이틀 텍스트** — 패싯 없는 경우와 같음 (2)
3. **1depth 1줄 등장 (높이 변화 없음)** — 열린 뒤 400ms (라이브와 같음), 40ms 뒤 이동 300ms · `mds.motion.power3.easeOut` + 투명도 200ms · `mds.motion.ease` (라이브와 같음 · 2줄 공통) · 1회, 더보기 버튼 페이드인 200ms · ease (3)
4. **더보기 펼침** — 리스트 높이 · 하단 여백 · 라운드 · 그림자 · 배경 300ms · `mds.motion.power3.easeOut` + 아래 화면 딤 300ms · `mds.motion.power3.easeOut` (4)
5. **접힘 (닫기 버튼 · 딤 탭 · 위로 스와이프)** — 펼침의 반대, 300ms · `mds.motion.power3.easeOut` (5)
6. **키워드(1depth) 선택** — 높이 68 그대로, 2depth 우 → 좌 등장 600ms · `mds.motion.power3.easeInOut`. 펼친 채 고르면 **다 접힌 뒤** 2depth 등장 (6)
7. **2depth 복수 선택 · 1depth 해제** — 모션 없음 (7)
8. **필터 닫힘** — 모션 없이 즉시 (8)
9. **모션 줄이기 설정** — 기기에서 켜져 있으면 필터 안 모든 모션을 끄고 바로 최종 모습 (라이브와 같음) (9)

- 높이는 패싯 없는 경우와 같은 규칙입니다: 헤더 38 + 1줄 30 = 68. 1줄이라 열 때 바로 최종 높이 68 로 열고, 1depth 가 나올 때 높이는 바뀌지 않습니다. 1depth 등장 모션도 패싯 없는 경우와 같습니다 (라이브 캡/야구모자 값, 3).
- 이징은 MDS 모션 토큰 이름입니다. 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. MDS 에 없는 곡선만 값과 함께 '(MDS 외)'로 적었습니다.
- **옮길 파일은 네 개**: 공통 `src/css/subway-filter.css` · `src/js/subway-filter.js` + 더보기 `src/css/subway-filter-more.css` · `src/js/subway-filter-more.js` (+ 아이콘 `src/img/ic_subway.webp` · `ic_delete.svg` · `ic_arrow_down.svg`).
- **그 외 파일은 프로토타입 확인용**입니다. 옮기지 않습니다.
  - PLP 배경: 앱바 · 카테고리 탭 · 패싯 · 퀵필터 · 세그먼트 · 정렬 줄 · 상품 리스트 이미지 (`src/css/layout.css`)
  - 인덱스 카드 연결 (`src/js/subwayfilter_proto.js`)
  - 자동 재생 (`src/common/autoplay.*` · `src/js/subwayfilter_facet_autoplay.js`)
  - 공통 `src/common/common.*` (폰 프레임 · 상태바 · 페이지 로딩 · 옵션 · 폰 동기화)
- **실서비스로 바꿀 값**
  - **1depth 등장 시점 (400ms, 바꾸지 않음)** — 필터가 열린 뒤 **400ms**(`subway-filter.js` 의 `LIST_DELAY_MS`)에 1depth 를 띄웁니다 (라이브와 같음). 실서비스는 키워드 데이터가 준비돼야 필터가 열리므로, 열린 뒤 400ms 는 그대로 씁니다. 이미 선택된 1depth 가 있거나 모션 줄이기 설정이면 바로 띄웁니다 (라이브와 같음). AI 아이콘은 이 시점과 무관하게 등장 1.3s 가 끝나면 바로 반복 (2).
  - 필터가 열리는 조건 — 프로토타입은 2단 탭 '캡/야구모자'를 누를 때, '전체'를 누르면 닫힘
  - 1depth · 2depth 키워드 목록 — `subway-filter.js` 의 `DEPTH1_ITEMS` · `DEPTH2_ITEMS` 샘플 데이터 (썸네일 `.thumb` 은 회색 자리만)
  - 딤이 덮는 영역 — 프로토타입은 필터 아래 PLP 영역(`.EtcBottom`) 안에 `.subway-dim` 을 둠

---

## 0. 구조 · 상태

### 마크업

```html
<section class="SubwayFilter">
  <div class="glow">…</div>                                   <!-- 배경 글로우 (z 1) -->
  <div class="content">                                        <!-- z 2 -->
    <div class="title-wrapper">
      <div class="title">
        <div class="ic-subwayFilter"><img src="ic_subway.webp"></div>
        <div class="text-wrap"><div class="text-motion">인기 키워드를 분석했어요</div></div>
      </div>
      <button type="button" class="sorting" aria-expanded="false">   <!-- 더보기 / 닫기 -->
        <span class="text">더보기</span><img class="ic-arrow" src="ic_arrow_down.svg">
      </button>
    </div>
    <div class="list">[1depth …]</div>                         <!-- JS 가 채움, 1줄 가로 스크롤 -->
  </div>
</section>
<!-- 필터 아래 영역 -->
<div class="subway-dim"></div>                                 <!-- 더보기 딤 (필터 z 5 보다 아래, z 4) -->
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
| `is-active` | `.SubwayFilter` | 열림 (처음부터 최종 높이) | 68 |
| `is-active is-list` | `.SubwayFilter` | 1depth 1줄 보임 | 68 |
| `is-expanded` | `.SubwayFilter` | 더보기 펼침 (리스트가 아래로 넘쳐 보임) | 68 (리스트만 늘어남) |
| `is-collapsing` | `.SubwayFilter` | 접히는 동안 (칩은 이미 1줄, 줄어드는 패널이 넘쳐 보이게 하는 과도 상태) | 68 |
| `has-selection` | `.SubwayFilter` | 1depth 선택 + 2depth | 68 |
| `is-selected` | `.subway-item` | 선택한 1depth · 2depth | — |
| `is-entrance` → `is-loop` | `.ic-subwayFilter` | 아이콘 등장 → 반복 | — |

높이 구성: 헤더 38 (위 12 + 타이틀 18 + 아래 8) + 리스트 30 = 68 (패싯 없는 경우의 1줄 · 선택 상태와 같음)

### 타임라인

```
탭 '캡/야구모자'
  0ms     is-active      높이 0 → 68 (300ms) · 아이콘 등장 (1.3s, 끝나면 바로 반복) · 글로우 · 타이틀 모션 시작
  400ms   is-list        1depth 1줄 등장 (40ms 뒤 이동 300ms · 투명도 200ms, 높이는 68 그대로) · 더보기 버튼 페이드인 (200ms)
더보기     is-expanded    리스트 30 → 실측 높이 · 배경 흰색 · 라운드 · 그림자 · 딤 (모두 300ms) · 문구 'AI가 분석한 인기 키워드'
닫기/딤/스와이프  is-collapsing → 끝나면 제거   리스트 → 30 · 딤 사라짐 (300ms) · 문구 기본으로
1depth 탭  has-selection  (펼쳐 있으면 접힘 끝난 뒤) 선택 1depth 만 남고 2depth 등장 (600ms) · 더보기 버튼 숨김
탭 '전체'  닫힘           모든 클래스 제거 → 높이 0 즉시
```

---

## 1. 필터 열림

| 항목 | 값 |
|---|---|
| 대상 | `.SubwayFilter` |
| 트리거 | `is-active` 추가 |
| 속성 | height `0 → 68` (헤더 38 + 리스트 30, 처음부터 최종 높이) |
| 모션 | 300ms · `mds.motion.power3.easeOut` |
| 비고 | 닫힘(클래스 제거)에는 height 전환이 없어 즉시 0 |

```css
.SubwayFilter{height: 0; overflow: hidden; transition: background-color .3s var(--mds-motion-power3-easeOut);}
.SubwayFilter.is-active{
    height: 68px;
    transition: height .3s var(--mds-motion-power3-easeOut), background-color .3s var(--mds-motion-power3-easeOut);
}
```

## 2. AI 아이콘 · 배경 글로우 · 타이틀 텍스트

패싯 없는 경우와 같은 값입니다. 다른 점은 맨 아래 표에 있습니다.

### AI 아이콘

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

### AI 배경 글로우

배경색 변수 `--subway-bg-rgb` 를 마스크 레이어들이 함께 씁니다. 배경색을 바꾸면 이 변수 하나만 바꿉니다.

| 레이어 | 값 |
|---|---|
| `.glow-top` 회전 그라디언트 | conic-gradient(`#99ACFF → #E476FF → #659EFF → #E3BCFF`), opacity 0.5, 각도 `0 → 360°` **3s · linear · 무한**. `::after` 가 배경색 + blur 12 로 아래쪽을 덮어 위 가장자리만 보이게 함 |
| `.glow-effect` 1회 번쩍임 | **글로우 상자 폭의 110%** 정원 (Figma `enteraceGlowSpinner` · 375 폭이면 412.5, 상자 가운데 · 높이가 폭의 약 45% 이하인 AI 타이틀 영역 기준) conic(`#AF69FF → #659EFF → #47E6ED`) blur 20, 회전 `180 → 360°` **4s** + 레이어 페이드아웃 `1 → 0` **6s**, 둘 다 `cubic-bezier(0, 0, .2, 1)` (MDS 외) · 1회 |
| `.glow-bg-img` 고정 배경 | 사다리꼴 **SVG** · 자리 **위 · 왼쪽 0, 0** · **360 × 48 고정** (화면 너비에 반응하지 않음, 늘리지 않음), 페이드인 `0 → 1` **2s · ease · 1s 뒤** · 1회. 네이티브 지면은 PNG (아래) |

- 회전 각도는 `@property --glow-angle` 로 등록해 애니메이션합니다.
- 1회 번쩍임은 끝나면 opacity 0 으로 남아 계속 그리지 않습니다.

#### 고정 배경 이미지 — SVG 로 넣는 이유 · 네이티브 지면은 PNG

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

### AI 타이틀 텍스트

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

### 패싯 없는 경우와 다른 점

| 다른 점 | 값 |
|---|---|
| 타이틀 문구 | 기본 `인기 키워드를 분석했어요` / 펼침 `AI가 분석한 인기 키워드` / 선택 `{1depth} 세부키워드를 찾아봤어요` (바뀔 때마다 텍스트 모션 처음부터) |
| 펼침 배경 | 배경 변수 `--subway-bg-rgb` 가 흰색으로 바뀌어 글로우 마스크도 함께 흰색 (300ms · `mds.motion.power3.easeOut`) |

## 3. 1depth 1줄 등장

| 항목 | 값 |
|---|---|
| 대상 | `.list` (1줄 가로 스크롤, 좌우 여백 16 · 간격 4 · 스크롤바 숨김) |
| 트리거 | 필터가 열린 뒤 **400ms** 에 `is-list` 추가 (라이브와 같음 · 실서비스는 키워드 데이터가 준비돼야 필터가 열림). 이미 선택된 1depth 가 있거나 모션 줄이기 설정이면 바로 |
| 속성 | translateY `-40px → 0` · opacity `0 → 1` · visibility `hidden → visible` (바로) |
| 시간 · 이징 | 이동 **300ms · `mds.motion.power3.easeOut`** / 투명도 **200ms · `mds.motion.ease`** / 둘 다 **40ms 뒤** 시작 · 1회 |
| 겹침 | 잘림(clip) 없음 — 리스트(z 2)가 타이틀(z 3) **아래로 지나가며** 내려옴. 리스트 · 타이틀 모두 바탕 없음 |
| 기준 | 라이브 캡/야구모자 (`musinsa.com/category/120001/goods`, 2026-12-07 실측) — **2줄 · 1줄 공통** |
| 높이 | 68 그대로 |
| 리스트 바탕 | 평소엔 없음. 더보기 **펼침 · 접히는 중에만** 칠함 (펼친 패널이 아래 화면을 덮어야 하므로, 4) |
| 더보기 버튼 | 같은 때 opacity `0 → 1` · 200ms · ease (그 전엔 눌리지 않음) |

```css
.SubwayFilter .title-wrapper{position: relative; z-index: 3;}
.SubwayFilter .list{position: relative; z-index: 2; background-color: transparent; visibility: hidden; opacity: 0; transform: translate3d(0,-40px,0);}
.SubwayFilter.is-active.is-list .list{
    visibility: visible;
    animation: listFadeIn .2s var(--mds-motion-ease) 40ms both,
               listDrop .3s var(--mds-motion-power3-easeOut) 40ms both;
}
@keyframes listFadeIn{0% {opacity: 0;} 100% {opacity: 1;}}
@keyframes listDrop{0% {transform: translate3d(0,-40px,0);} 100% {transform: translate3d(0,0,0);}}
.SubwayFilter.is-expanded .list, .SubwayFilter.is-collapsing .list{background-color: rgb(var(--subway-bg-rgb));}
```

## 4. 더보기 펼침

| 항목 | 값 |
|---|---|
| 트리거 | 더보기 버튼 탭 → `is-expanded`, 버튼 글자 '닫기' · 화살표 180° 회전 · `aria-expanded="true"` |
| 레이아웃 | 리스트가 줄바꿈(`flex-wrap: wrap`, 줄 간격 6), 가로 스크롤 끔. 컨테이너는 68 그대로 두고 `overflow: visible` 로 **리스트만 아래 화면 위로 넘쳐 보임** |
| 리스트 5속성 | height `30 → 실측`, padding-bottom `0 → 20`, border-radius `0 → 0 0 12 12`, box-shadow `0 16 18 rgba(#1B1C29, 0 → .08)`, 배경 gray100 → 흰색 |
| 딤 | `.subway-dim` `rgba(0,0,0,.2)` opacity `0 → 1` |
| 모션 | 모두 300ms · `mds.motion.power3.easeOut` (화살표 회전 포함) |

```css
.SubwayFilter .list{
    border-radius: 0;
    box-shadow: 0 16px 18px 0 rgba(27,28,41,0);   /* none 에서는 보간되지 않아 알파 0 으로 둠 */
    transition: height .3s var(--mds-motion-power3-easeOut), padding-bottom .3s var(--mds-motion-power3-easeOut),
        border-radius .3s var(--mds-motion-power3-easeOut), background-color .3s var(--mds-motion-power3-easeOut),
        box-shadow .3s var(--mds-motion-power3-easeOut);
}
.SubwayFilter.is-expanded{overflow: visible; --subway-bg-rgb: 255,255,255;}
.SubwayFilter.is-expanded .list{padding-bottom: 20px; border-radius: 0 0 12px 12px; box-shadow: 0 16px 18px 0 rgba(27,28,41,.08);}
```

### 높이 실측

`height: auto` 는 전환이 안 되므로, 펼친 뒤 높이를 먼저 잰 다음 접힌 상태에서 그 값으로 전환합니다.

```js
function measureExpandedHeight(){
    list.style.transition = 'none';
    root.classList.add('is-expanded');
    list.style.height = 'auto';
    const height = list.offsetHeight;          // 펼친 높이 (여백 · 줄 간격 포함)
    list.style.height = '';
    root.classList.remove('is-expanded');
    void list.offsetHeight;                    // 접힌 상태 확정
    list.style.transition = '';
    return height;
}
// 펼치기: root.classList.add('is-expanded'); list.style.height = measureExpandedHeight() + 'px';
```

화면 폭이 바뀌면 줄바꿈이 달라지므로 펼친 상태에서는 높이를 다시 잽니다.

## 5. 접힘 (닫기 버튼 · 딤 탭 · 위로 스와이프)

| 항목 | 값 |
|---|---|
| 트리거 | 닫기 버튼 / 딤 탭 / 펼친 리스트에서 위로 스와이프 |
| 동작 | `is-expanded` 제거 + `list.style.height = ''` → 4의 5속성 · 딤이 반대로 300ms · `mds.motion.power3.easeOut` |
| 줄바꿈 | 접기 시작하는 순간 **바로 1줄**로 돌아가고, 그 상태에서 패널(리스트 배경) 높이만 줄어듦 (운영과 같음) |
| 과도 상태 | 접히는 동안 `is-collapsing` 으로 넘침 보임 · 가로 스크롤 막음만 유지, 높이 `transitionend` 에서 제거 |
| 문구 | 버튼 '더보기' · `aria-expanded="false"` · 타이틀 기본 문구 |

### 위로 스와이프 (모바일 터치만)

| 값 | |
|---|---|
| 천천히 밀 때 | 위로 40px |
| 빠르게 튕길 때 | 속도 0.3px/ms 이상 + 위로 12px |
| 무시 | 아래로 움직이거나 가로가 더 클 때, 마우스 드래그 |
| 주의 | 손가락이 리스트 밖으로 나가도 따라가게 `window` 의 `pointermove` 로 봄 (`setPointerCapture` 를 쓰면 아이템 클릭이 죽음). 스와이프로 닫은 직후의 클릭은 무시. 펼친 리스트에 `touch-action: none` |

## 6. 키워드(1depth) 선택

| 항목 | 값 |
|---|---|
| 트리거 | 1depth 탭 → 아이템 `is-selected` + 컨테이너 `has-selection` |
| 높이 | 68 그대로 |
| 레이아웃 | `[선택 1depth] 8 \| 디바이더 1×18 \| 8 [2depth 가로 스크롤 … 16]`, 2depth 영역만 스크롤 · 더보기 버튼 숨김 |
| 2depth 등장 | translateX `60px → 0`, opacity `0 → 1` · 600ms · `mds.motion.power3.easeInOut` · 1회 |
| **펼친 채 선택** | 먼저 접고(5), 리스트 높이 전환이 끝난 뒤 2depth 를 넣음. `transitionend` 가 안 오는 경우(백그라운드 탭 등)를 위해 400ms 타이머를 함께 걸고 먼저 오는 쪽만 실행 · 그 사이 해제 / 닫힘이면 취소 |

```js
// 펼친 채 선택
collapseList();
const run = () => { cancel(); renderDepth2(item); };
list.addEventListener('transitionend', onEnd);   // e.propertyName === 'height' 일 때 run
timer = setTimeout(run, 400);                   // 0.3s + 여유
```

## 7. 2depth 복수 선택 · 1depth 해제

| 동작 | 결과 |
|---|---|
| 2depth 탭 | `is-selected` 토글 — **여러 개 선택 가능** (운영과 같음), 모션 없음 |
| 선택한 1depth 탭 (× 아이콘) | `is-selected` · `has-selection` 제거, 2depth 영역 제거, 1depth 1줄로 · 더보기 버튼 다시 보임, 타이틀 기본 문구 |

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
| 결과 | 높이 **즉시 0** (모션 없음, 운영과 같음), 펼침은 전환 없이 바로 접음 · 선택 · 2depth · 타이틀 · 아이콘 모두 처음으로 |
| 주의 | 열린 뒤 400ms 타이머 · 펼친 채 선택의 예약을 닫힘 때 모두 지움 |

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
| 더보기 펼침 · 접힘 · 딤 | 전환 없이 즉시. 접힐 때 넘침 유지(`is-collapsing`)도 바로 풂, 펼친 채 고른 1depth 의 2depth 는 기다리지 않고 바로 |
| 더보기 버튼 | 페이드 · 화살표 회전 없이 바로 |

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
더보기는 `subway-filter-more.css` 끝의 같은 블록과 `subway-filter-more.js` 의 `reduceMotion()` 에서 처리 (전환이 없어 `transitionend` 가 오지 않으므로).

---

## 체크리스트

- [ ] 열림은 0 → 68 바로 (300ms · `mds.motion.power3.easeOut`), 1depth 등장 때 높이 변화 없음, 닫힘만 즉시
- [ ] 더보기 펼침: 컨테이너는 68 그대로, 리스트만 아래로 넘쳐 보임 + 딤
- [ ] 펼침 높이는 실측값으로 전환, 화면 폭이 바뀌면 다시 잼
- [ ] 접기 시작하면 칩은 바로 1줄, 패널 높이만 줄어듦 (`is-collapsing` 은 넘침 보임만 유지)
- [ ] 닫기 버튼 · 딤 탭 · 위로 스와이프 모두 같은 접힘
- [ ] 펼친 채 1depth 를 고르면 접힘이 끝난 뒤 2depth 등장
- [ ] 2depth 복수 선택
- [ ] 글로우 고정 배경은 SVG · 위 · 왼쪽 0, 0 · 360 × 48 고정 (화면이 넓어져도 커지지 않음) · 네이티브 지면은 PNG 3배
- [ ] 동작 줄이기 설정이면 필터 안 모션 없이 바로 최종 모습, 1depth 도 바로 (9)
- [ ] 모바일 탭 하이라이트 제거 (`-webkit-tap-highlight-color: transparent`)
