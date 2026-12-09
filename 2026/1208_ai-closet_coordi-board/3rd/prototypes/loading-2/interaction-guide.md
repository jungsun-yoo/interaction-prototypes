# recommend-analysis · 아이템 추천 영역 로딩 — 인터랙션 가이드

개발 전달용 인터랙션 가이드입니다. AI가 코디에 어울리는 아이템을 고르는 동안의 **분석 중 로딩**, 결과가 왔을 때 **추천 아이템 · AI 추천글이 나타나는 전환**, 보드의 **[다른 추천]을 눌렀을 때 아이템이 바뀌는 전환**을 다룹니다.

| 전달 범위 | 내용 |
|---|---|
| 로티 제공 | 없음 |
| 코드로 처리 | 분석 중 로딩(보드 블러 · 이너글로우 · AI 아이콘 · 로딩 문구) · 추천 완료 전환(아이템 등장 · AI 타이틀 · 추천글) · 다른 추천(쉬머 · 사선 마스크 교체) 전부 (CSS · JS) |

- 프로토타입: `index.html` (최종 공유본: `yjs-ixd.com/musinsa/2026/1012_AICodi/Analysis_Recommend/`, 4차 공유 2026-10-23)
- 기준: 375 × 812, 코디 보드 375 × 450 (상의 · 팬츠는 고정, **모자 · 신발이 추천 아이템**)
- 이징은 MDS 모션 토큰 이름으로 적었습니다 (`mds.ease` 등). 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. 프로토타입 값은 `../src/common/mds-motion.css`

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **분석 중 로딩** — 보드 안 옷(상의 · 팬츠)만 남기고 다른 UI는 **숨긴 뒤** 보드 전체 블러 + 이너글로우 4s · linear · 무한 / AI 아이콘 1.8s · 무한 / 로딩 문구 빛 3s · linear · 무한 (1장)
2. **추천 완료 전환** — 로딩 효과 페이드아웃 100ms · `mds.ease` / 모자 · 신발 확대 등장 800ms · `mds.power3.easeOut` + 빛 700ms / AI 추천 모듈 펼침 300ms · `mds.power3.easeOut` (2장)
3. **AI 타이틀** — 아이콘 회전 등장 1300ms → 반복 / 글자 그라디언트 4s · 쉬머 7s 무한 / 배경 글로우 (3장)
4. **추천글** — 스켈레톤 3줄 → 1000ms 뒤 한 글자씩 타이핑 15ms (4장)
5. **다른 추천** — 고정 안 한 아이템(모자 · 신발)만 교체. 탭하면 모듈 접힘 + 쉬머 1.5s · linear · 무한 → 새 추천 도착 시 새 아이템 사선 마스크 600ms · `mds.power1.easeInOut` + 기존 페이드아웃 200ms · `mds.ease`, 모듈 · 타이틀 · 추천글 다시 (5장)

- 세부 수치(색 · 크기 · 키프레임 · 마스크 계산)는 각 장에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(인덱스 옵션 연결 `options.js` · FLOW 자동 재생 `autoplay.*` · 공통 `common.*`의 폰 프레임 · 상태바 · 페이지 로딩 · 앱바 · 태그 · 추천 목록 · 버튼 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 추천 완료 시점과 다른 추천 결과 도착 시점 (프로토타입은 [로딩 완료] 버튼으로 대신함) · 다른 추천 세트(프로토타입은 2세트를 번갈아 보여 줌) · 추천글 내용

```
[코디 조합 진입] → 분석 중 (블러 · 이너글로우 · AI 아이콘 · 로딩 문구 반복)
   ──(추천 결과 도착)──→ 추천 완료 전환 (로딩 페이드 · 아이템 등장 · 모듈 펼침 · 타이틀 · 추천글 타이핑)
   ──[다른 추천] 탭──→ 다른 추천 중 (모자 · 신발 쉬머 반복)
   ──(새 추천 도착)──→ 아이템 교체 (사선 마스크) · 타이틀 아이콘 · 추천글 다시
```

---

## 1. 분석 중 로딩

보드 위에 흰 딤과 블러를 덮고, 보드 가장자리를 따라 그라디언트 빛이 돌며, 가운데에 AI 아이콘과 로딩 문구를 둡니다.

> **중요 — 블러 전에 옷 외의 UI는 숨김:** 분석 중에는 보드 안에 **옷(상의 · 팬츠)만** 남기고, 태그 버튼 · 고정 핀 4개 · [다른 추천] 버튼 · 추천 아이템(모자 · 신발)은 **아예 숨긴(`display: none`) 상태**에서 보드 전체에 블러를 겁니다.
> 블러만 걸면 이 UI들이 뿌옇게 비쳐 보이므로 안 됩니다 (투명도 0 · 블러로 가리는 것도 아님, 자리 자체를 없앰). 숨긴 UI는 추천 완료 순간 블러 해제와 함께 나타납니다 (2장).

### 1-1. 구조

```
.BoardSection (375 × 450, 모서리 24)
 ├ .Board        ← 코디 보드. 분석 중엔 상의 · 팬츠만 보이고 보드 전체 blur
 │  ├ .Top · .Pants                         ← 분석 중에도 보임 (블러 됨)
 │  └ .CompleteOnly (태그 · 모자 · 신발 · 핀 4 · [다른 추천])  ← 분석 중엔 display: none
 ├ .Dim          ← 흰 딤
 └ .AILoading
    ├ .Effect > .InnerGlow    ← 보드와 같은 크기, conic 그라디언트 링 회전
    └ .IconAIContainer        ← AI 아이콘(32) + 로딩 문구 (가운데, 간격 6)
```

### 1-2. 수치

| 항목 | 값 | 변수 |
|---|---|---|
| 분석 중 보드에 보이는 것 | 상의 · 팬츠만 (나머지 UI는 `display: none`) | `.CompleteOnly` |
| 보드 블러 | 10px (보드 전체) | `--board-blur` |
| 딤 | 흰색 60% | `--board-dim-opacity` |
| 이너글로우 색 (conic) | `#86BAFF` 0° → `#E476FF` 90° → `#878FFF` 225° → `#86BAFF` 360° | `--ai-effect-color-1 / 2 / 3` |
| 이너글로우 두께 · 번짐 · 투명도 | 6px · blur 12px · 0.75 | `--inner-glow-width` · `--inner-glow-blur` · `--inner-glow-opacity` |
| 이너글로우 회전 | 시작 각도 180° → 540°, **4s linear 무한** | `--inner-glow-duration` |
| AI 아이콘 | 32px, 별 4개가 커졌다 작아지며 자리 이동, **1.8s 무한** — 공통 AI 로딩 아이콘 (29CM AI렌즈 · 무신사렌즈와 같은 최신 버전). 키프레임은 `../src/components/IconAILoading/img-css/icon-ai-loading-img.css`, 같은 모션의 로티는 `lottie/IconAILoading.json` (After Effects 곡선 그대로 · MDS 외) | `--IconAILoading-time` |
| 로딩 문구 | "조건에 맞는 아이템을 고르고 있어요." 13px · 500 · 행간 18, 검정 45% | `--loading-msg-*` |
| 로딩 문구 빛 | 흰 빛(문구 너비의 20%)이 왼쪽 → 오른쪽, **3s linear 무한** | `--loading-msg-duration` · `--loading-msg-width` |

### 1-3. 코드 (웹, 프로토타입 그대로)

```css
.Screen:not(.is-complete) .CompleteOnly { display: none; }   /* 옷 외의 UI는 숨김 → 블러에 비치지 않게 */
.Screen:not(.is-complete) .Board { filter: blur(var(--board-blur)); }
.Dim { background: rgb(255 255 255 / var(--board-dim-opacity)); }

@property --inner-glow-angle { syntax: '<angle>'; inherits: false; initial-value: 180deg; }
@keyframes InnerGlowRotate { from { --inner-glow-angle: 180deg; } to { --inner-glow-angle: 540deg; } }
.InnerGlow { opacity: var(--inner-glow-opacity); filter: blur(var(--inner-glow-blur)); }
.InnerGlow::before {
    content: ""; position: absolute; inset: 0; padding: var(--inner-glow-width); border-radius: inherit;
    background: conic-gradient(from var(--inner-glow-angle), var(--ai-effect-color-1) 0deg, var(--ai-effect-color-2) 90deg, var(--ai-effect-color-3) 225deg, var(--ai-effect-color-1) 360deg);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask-composite: exclude;
    animation: InnerGlowRotate var(--inner-glow-duration) linear infinite;
}
```

---

## 2. 추천 완료 전환

추천 결과가 오면 로딩 효과를 걷어내고, 추천 아이템(모자 · 신발)과 AI 추천 모듈 · 추천 목록을 보여 줍니다. 아래가 **같은 순간에 함께 시작**합니다.

| 대상 | 모션 | 시간 · 이징 | 변수 |
|---|---|---|---|
| 딤 · AI 로딩 | 페이드아웃 후 숨김 | 100ms · `mds.ease` | `--loading-fade-*` |
| 보드 블러 | 바로 해제 (전환 없음) | — | |
| 보드 태그 · 고정 핀 · [다른 추천] | 숨김 → 바로 표시 (분석 중엔 `display: none`) | — | |
| 모자 · 신발 | 투명도 0 → 1 | 200ms · `mds.ease` | `--item-reveal-opacity-*` |
| 모자 · 신발 | 크기 0.9 → 1 | 800ms · `mds.power3.easeOut` | `--item-reveal-scale-*` |
| 모자 · 신발 위 빛 | 흰 빛 띠(105°, 투명도 0.5)가 왼쪽 → 오른쪽으로 한 번, 아이템 모양으로 마스크 | 700ms · ease-in-out (MDS 외) | `--item-reveal-light-*` |
| AI 추천 모듈 | 높이 0 → 내용 높이로 펼침, 위 여백 0 → 12px | 300ms · `mds.power3.easeOut` | `--ai-module-reveal-*` |
| 추천 목록 (버튼 · 아이템) | 투명도 0 → 1 | 200ms · `mds.ease` | `--item-reveal-opacity-*` |

- 빛 띠는 `linear-gradient(105deg, transparent 33.3%, #fff 50%, transparent 66.7%)` 를 너비 300%로 깔고 `background-position` 을 100% → 0%로 옮깁니다 (빛이 왼쪽 → 오른쪽). 아이템 이미지를 `mask` 로 씌워 아이템 모양 안에서만 보입니다.
- 모듈 펼침은 `grid-template-rows: 0fr → 1fr` 전환입니다 (높이를 재지 않고 펼침).

---

## 3. AI 타이틀 (추천 완료 후)

AI 추천 모듈 머리의 아이콘 · 글자 · 배경 글로우입니다. 2장과 같은 순간에 시작합니다.

### 3-1. 아이콘 (18px)

| 단계 | 모션 | 시간 · 이징 |
|---|---|---|
| 등장 | 크기 0 → 1.2(25%) → 1 / 회전 -140° → -20°(33%) → 0° | 1300ms. 크기 `mds.power3.easeInOut` → `mds.power1.easeInOut`, 회전 `cubic-bezier(0.33, 0, 0.2, 0.8)` → `cubic-bezier(0.5, 1, 0.36, 1)` (둘 다 MDS 외) |
| 반복 (등장 끝나면) | 크기 1 → 0.8 → 1.2 → 1 (3.5s) · 회전 0 → 115° → 90° → 0 → 0 → -30° → 0 (12s), 따로 반복 | `mds.power1.easeInOut` (회전 구간 시작은 `mds.power2.easeInOut`) |

### 3-2. 글자 "어울리는 아이템을 추천해드렸어요" (12px · 600)

| 항목 | 값 |
|---|---|
| 그라디언트 | `#3060FF` → `#9860FF` → `#3060FF`, 너비 200%를 `background-position` 200% → 0%로 흘림 **4s linear 무한** |
| 쉬머 | 흰 빛(80%, 100°)이 7s 주기 중 앞 20% 동안 지나감, `mds.power3.easeInOut` · 주기 전체 ease-in-out (MDS 외) · 무한 |

### 3-3. 배경 글로우 (모듈 배경 `rgb(246 247 255)`)

| 레이어 | 모션 |
|---|---|
| 상단 글로우 | conic 그라디언트(`#99ACFF` · `#E476FF` · `#659EFF` · `#E3BCFF`) 투명도 0.5, **3s linear 무한 회전**, 위를 블러 덮개로 가려 가장자리만 보임 |
| 첫 번쩍임 (1회) | 크기 110% 원형 conic 글로우 투명도 0.5가 180° → 360° 회전 4s, 투명도 1 → 0 페이드 6s, 둘 다 `cubic-bezier(0, 0, 0.2, 1)` (MDS 외) |
| 고정 글로우 (SVG) | 1s 뒤 투명도 0 → 1, 2s · `mds.ease` |

---

## 4. 추천글 스켈레톤 → 타이핑

| 단계 | 값 |
|---|---|
| 스켈레톤 | 3줄 (줄 높이 12px · 간격 5 · 모서리 2), `#97B9F2` ↔ `#E5C2FF` 그라디언트가 흐름 **2.5s linear 무한**, 투명도 0.35 |
| 타이핑 시작 | 모듈 펼침(300ms) + **1000ms** 뒤 스켈레톤을 지우고 시작 |
| 타이핑 속도 | 한 글자 **15ms** |
| 영역 높이 | 스켈레톤 ↔ 글자 바뀔 때 줄지 않게 최소 높이 = 3줄 높이 + 아래 여백 8 |
| 접근성 | 전체 문구는 처음부터 보조 기술용으로 넣고, 화면 글자만 한 글자씩 (`aria-hidden`) |

---

## 5. 다른 추천 (보드 [다른 추천] 탭)

추천 완료 화면에서 보드 오른쪽 아래 **[다른 추천]**을 누르면, **고정(핀)하지 않은 아이템만** 새 추천으로 바꿉니다.
보드의 고정 핀: 상의 · 팬츠는 고정(`IconPinOn`) → 그대로, 모자 · 신발은 고정 안 함(`IconPinOff`) → 바뀌는 대상.

### 5-0. 흐름 한눈에

```
추천 완료
  │ [다른 추천] 탭
  ▼
5-1 다른 추천 중 ── 새 추천을 기다리는 동안 반복 (화면 상태 .is-item-loading)
  │   · 스크롤 맨 위로 · AI 추천 모듈 바로 접힘
  │   · 모자 · 신발 위로 쉬머 반복 (보드 블러 · 딤 · AI 아이콘은 나오지 않음)
  │   · [다른 추천] 비활성
  │ 새 추천 도착
  ▼
5-2 교체 (.is-item-swapping, 약 600ms)
  │   ① 새 이미지 디코드(받기)가 끝날 때까지 기다림 → 빈 칸이 보이지 않게
  │   ② 동시에: 기존 모자 · 신발 페이드아웃 200ms + 새 모자 · 신발 사선 마스크 등장 600ms
  │   ③ 동시에: AI 추천 모듈 다시 펼침 · 타이틀 아이콘 등장 · 추천글 스켈레톤 → 새 문구 타이핑 (2 · 3 · 4장 같은 값)
  ▼
추천 완료 (새 아이템) ── [다른 추천] 다시 활성. 다시 누르면 5-1 부터 반복
```

### 5-1. 탭했을 때 → 다른 추천 중

| 대상 | 동작 | 시간 · 이징 |
|---|---|---|
| 화면 스크롤 | 맨 위로 (보드가 보이게) | 바로 |
| AI 추천 모듈 | 바로 접힘 (전환 없음) | — |
| 모자 · 신발 | 그대로 두고 위로 쉬머 반복: 흰 빛 띠(105°, 투명도 0.7)가 왼쪽 → 오른쪽, 아이템 모양으로 마스크 | **1.5s · linear · 무한** (`--item-loading-light-*`) |
| 상의 · 팬츠 · 태그 · 핀 | 그대로 (변화 없음) | — |
| 보드 블러 · 딤 · AI 아이콘 · 로딩 문구 | **다시 나오지 않음** (1장 로딩은 첫 분석 때만) | — |
| [다른 추천] 버튼 | 비활성 (새 아이템이 다 바뀔 때까지) | — |

### 5-2. 새 추천이 왔을 때 → 교체

| 순서 | 대상 | 모션 | 시간 · 이징 |
|---|---|---|---|
| ① | 새 모자 · 신발 이미지 | 디코드가 끝날 때까지 기다림 (화면 변화 없음, 쉬머 계속) | — |
| ② | 쉬머 | 바로 멈춤 | — |
| ② | 기존 모자 · 신발 | 투명도 1 → 0 (마스크 없음) | 200ms · `mds.ease` |
| ② | 새 모자 · 신발 | 기존 이미지 위에 겹쳐 **사선 마스크**로 등장 (아래 계산). 등장 빛(2장)은 이때 쓰지 않음 | 600ms · `mds.power1.easeInOut` |
| ③ | AI 추천 모듈 | 다시 펼침 | 300ms · `mds.power3.easeOut` (2장) |
| ③ | 타이틀 아이콘 | 등장 → 반복을 처음부터 | 1300ms (3장) |
| ③ | 추천글 | 새 문구로 스켈레톤 → 타이핑 | 1000ms 뒤 · 한 글자 15ms (4장) |
| 끝 | [다른 추천] 버튼 | 다시 활성 | 마스크 · 페이드가 다 끝난 뒤 |

- ② · ③ 은 같은 순간에 시작합니다.
- 교체 중(약 600ms)에는 다시 누를 수 없습니다 (버튼 비활성).
- 실서비스: 5-1 은 [다른 추천] 탭, 5-2 는 **새 추천 결과가 도착한 시점**에 시작합니다 (프로토타입은 [로딩 완료] 버튼으로 대신함).

사선 마스크 계산 (`src/js/index.js` `revealWithMask`, 섬네일 분석 로딩의 완료 교체와 같은 방식):

```js
// 각도 105°, 이미지 너비 w · 높이 h
const a = 105 * Math.PI / 180, x = Math.abs(Math.sin(a)), y = Math.abs(Math.cos(a));
const length  = w * x + h * y;          // 마스크가 지나갈 거리
const feather = w * 3 * x + h * y;      // 경계 번짐 폭
const start = -feather / 2 - 1, end = length + feather / 2 + 1;
// 진행률 p(0→1, 600ms · mds.power1.easeInOut)마다
const edge = start + (end - start) * p;
image.style.maskImage = `linear-gradient(105deg, #000 ${edge - feather / 2}px, transparent ${edge + feather / 2}px)`;
```

---

## 6. 파일

CSS 는 가이드 장 순서대로 나눴습니다. 시간 · 이징 · 색은 `motion.css` 한 곳에만 있습니다.

| 파일 | 내용 |
|---|---|
| `src/css/motion.css` | **핵심**: 모션 값(변수) 전부 |
| `src/css/layout.css` | 화면 배치 (모션 없음): 보드 · 아이템 자리 · 추천 목록 |
| `src/css/loading.css` | **핵심 1장**: 분석 중 로딩 — 로딩 영역(옷 외 UI 숨김 · 보드 블러 · 딤 · 이너글로우) · 로딩 문구(AI 아이콘 자리 · 문구 빛) · 완료 때 페이드아웃 |
| `src/css/reveal.css` | **핵심 2장**: 추천 아이템 확대 등장 · 빛 · 추천 목록 페이드인 |
| `src/css/ai-module.css` | **핵심 2 · 4장**: AI 추천 모듈 펼침 · 모듈 모양 · 추천글 스켈레톤 |
| `src/css/ai-title.css` | **핵심 3장**: AI 타이틀 아이콘 · 글자 · 배경 글로우 |
| `src/css/retry.css` | **핵심 5장**: 다른 추천 쉬머 · 교체 이미지 겹침 · 모듈 접힘 |
| `../src/components/IconAILoading/` | 분석 중 AI 아이콘 반복 — 공통 컴포넌트 (`img-css/` CSS 키프레임 · 이 화면이 씀 / `lottie/` 같은 모션의 로티) |
| `src/js/index.js` | **핵심**: 흐름 — `complete()`(2~4장) · `startItemLoading()`(5-1) · `completeItemLoading()` · `swapItemImage()` · `revealWithMask()`(5-2) · 타이핑 |

---

## 7. 프로토타입 전용 (전달 대상 아님)

- 인덱스 옵션 카드 연결 (`src/js/options.js`): 상태(분석 중 · 추천 완료 · 다른 추천 중) · [로딩 완료] · [다시 재생]. QR로 연 휴대폰도 같은 버튼 동작 (공통 `common.js`)
- 화면 안 "로딩 완료 / 다시 재생" 버튼 (인덱스 밖에서 열 때만 보임) — 실서비스는 결과 도착 시점이 기준
- 다른 추천 2세트 순환 (`boardSets`) — 실서비스는 서버가 주는 추천
- 앱바 · 보드 태그 · 핀 · 추천 버튼 · 추천 목록은 목업 이미지
- FLOW 자동 재생 (`src/js/autoplay.js` 시나리오 + 공통 엔진 `../src/common/autoplay.*`, Motion CDN): 인덱스 FLOW 카드 [자동 재생]. 분석 중 3초 → 추천 완료 → [다른 추천] 탭(회색 원) → 다른 추천 중 3초 → 교체, 약 16초. 결과 도착은 원 없이 시간으로 진행

---

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
