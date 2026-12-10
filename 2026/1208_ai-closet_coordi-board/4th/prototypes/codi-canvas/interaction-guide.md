# codi-canvas · 코디 조합 캔버스 — 인터랙션 가이드

개발 전달용 인터랙션 가이드입니다. AI가 코디에 어울리는 아이템을 고르는 동안의 **분석 중 로딩**, 결과가 왔을 때의 **로딩 완료 전환**, 캔버스 **[추천]을 눌러 아이템을 바꾸는 전환**을 다룹니다.

- 프로토타입: `index.html` (인덱스 `../../index.html#codi-canvas`)
- 기준: 375 × 812, 코디 캔버스 375 × 450 · 모서리 12 (팬츠는 고정 아이템, **상의 · 신발이 추천 아이템**)
- 캔버스 시안: `코디조합_시안테스트_PDP.html` B01 · 무신사 스타일
- 이징은 MDS 모션 토큰 이름으로 적었습니다 (`mds.motion.ease` 등). 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. 프로토타입 값은 `../src/common/mds-motion.css`
- 수정일: 2026-12-10 (4th)

| 전달 범위 | 내용 |
|---|---|
| 로티 제공 | 없음 (분석 중 AI 아이콘은 공통 컴포넌트 — 같은 모션의 로티도 있음, 1-2) |
| 코드로 처리 | 캔버스 바탕 · 위 · 아래 글로우 · 섬광 글로우 · 로딩 문구 · 파형 · 회색 / 구름 도트 · 아이템 등장 · 다른 추천 교체 전부 (CSS · JS · Canvas) |

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **분석 중 로딩** — 흰 바탕에 AI 아이콘 1.8s · 무한 / 로딩 문구 흰 빛 3s · linear · 무한 (1장)
2. **로딩 완료 — 로딩 레이어 사라짐** — 100ms · `mds.motion.ease` (2-1)
3. **로딩 완료 — 캔버스 바탕 · 위 · 아래 글로우 등장** — 페이드인 300ms · `mds.motion.ease`, 글로우 루프 3s · linear · 무한 (2-2, 2-3)
4. **로딩 완료 — 섬광 글로우** — 빛이 가장자리를 한 번 훑고 사라짐, 회전 2s + 사라짐 4s · `cubic-bezier(0, 0, 0.2, 1)` (MDS 외) · 1회 (2-4)
5. **로딩 완료 — 파형** — 캔버스 가운데에서 물결 하나가 퍼짐, 1500ms · `mds.motion.power1.easeInOut` · 1회 (2-5)
6. **로딩 완료 — 회색 · 구름 도트 등장** — 0.3s 뒤 2000ms · `mds.motion.ease`, 구름은 같은 시간에 캔버스 가운데에서 출발해 루프로 합류 · 루프 7s / 9.5s 무한 (2-6, 2-7)
7. **로딩 완료 — 상의 · 신발 등장** — 사선 마스크 1000ms · `mds.motion.power1.easeInOut` + 확대 0.8 → 1 1200ms · `mds.motion.power3.easeOut` + AI 컬러 빛 1000ms (2-8)
8. **로딩 완료 — 팬츠 · 칩 · 핀 · 하단 버튼** — 페이드인 300ms · `mds.motion.ease` (2-9)
9. **다른 추천** — [추천] 탭 → 상의 · 신발 흰 쉬머 1.5s · linear · 무한 → 새 추천 도착 시 사선 마스크 600ms · `mds.motion.power1.easeInOut` + AI 컬러 빛 600ms, 기존 아이템 · 흰 쉬머 페이드아웃 400ms · `mds.motion.ease` (3장)

- 세부 수치(색 · 크기 · 키프레임 · 계산식)는 각 장에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(인덱스 카드 연결 `src/js/options.js` · 파형 재생바 · 화면 안 [로딩 완료] 버튼 · 공통 `common.*`의 폰 프레임 · 상태바 · 페이지 로딩 · 앱바 · 칩 · 핀 · 버튼 목업)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 추천 완료 시점(`complete()`) · 다른 추천 결과 도착 시점(`completeItemLoading()`, 프로토타입은 [추천] 2초 뒤 자동) · 추천 세트(프로토타입은 2세트를 번갈아 보여 줌)

```
[코디 조합 진입] → 1. 분석 중 (흰 바탕 · AI 아이콘 · 로딩 문구 반복)
   ──(추천 결과 도착)──→ 2. 로딩 완료 (로딩 레이어 사라짐 · 바탕 · 글로우 · 섬광 · 파형 · 도트 등장 · 아이템 등장 · UI 페이드인)
   ──캔버스 [추천] 탭──→ 3-1. 다른 추천 중 (상의 · 신발 흰 쉬머 반복)
   ──(새 추천 도착)──→ 3-2. 교체 (사선 마스크 + AI 컬러 빛) → 다시 추천 완료
```

---

## 0. 캔버스 구조 · 겹치는 순서

```
.CodiCanvasSection (375 × 450, 모서리 12, 흰 바탕, overflow hidden)
 ├ .CodiCanvas (모서리 12로 clip)                        ← 아래 순서대로 위에 쌓임 (마크업 순서)
 │  ├ .CodiCanvas-surface   서페이스 색(::after) + 회색 도트(::before)     2-2 · 2-6
 │  ├ .CodiCanvas-cloud  구름 도트                                    2-7
 │  ├ canvas.CodiCanvas-wave 파형                                         2-5
 │  ├ .ai-flash-glow 섬광 글로우                                   2-4
 │  ├ .ai-edge-glow × 2 (top · bottom) 위 · 아래 글로우             2-3
 │  ├ .CodiCanvas-chips     칩 (카테고리 · 추천 조건)                      2-9
 │  ├ .Item ×3        팬츠(고정) · 상의 · 신발(추천)                 2-8 · 2-9
 │  ├ .CodiCanvas-pin ×3    핀 (팬츠 = 고정, 상의 · 신발 = 고정 안 함)      2-9
 │  └ .CodiCanvas-actions   [추가] [추천] / [코디 저장]                    2-9
 └ .AILoading       AI 아이콘 + 로딩 문구 (캔버스 위)                  1-2 · 1-3 · 2-1
```

- 회색 도트 · 구름 도트 · 파형 점은 **같은 격자**에 놓입니다: 간격 12px, 시작 위치 `5px -6px` (점 중심 = x 11 + 12n, y 12n).
- 상태는 `.Screen` 클래스로 나눕니다: (없음) 분석 중 → `is-complete` 추천 완료 → `is-item-loading` 다른 추천 중 → `is-item-swapping` 교체 중.

---

## 1. 분석 중 로딩

> **중요 — 분석 중엔 아이템 · UI를 아예 숨김:** 팬츠(고정 아이템)를 포함한 아이템 · 칩 · 핀 · 하단 버튼은 `display: none` 입니다. 블러 · 투명도로 가리지 않습니다.
> 분석 중 캔버스에는 **흰 바탕 + AI 아이콘 · 로딩 문구**만 보입니다.

### 1-1. 캔버스 바탕 — 흰색

| 항목 | 값 |
|---|---|
| 바탕 | 흰색 `#FFFFFF` (`.CodiCanvas`) |
| 서페이스 색 · 위 · 아래 글로우 · 섬광 · 도트 | 모두 안 보임 → 로딩 완료 때 나타남 (2장) |

### 1-2. AI 아이콘 — 공통 컴포넌트 IconAILoading

| 항목 | 값 | 변수 |
|---|---|---|
| 크기 · 자리 | 32px, 캔버스 가운데 (아이콘 아래 6px 간격으로 로딩 문구) | |
| 모션 | 별 4개가 커졌다 작아지며 자리 이동, **1.8s 무한** — 29CM AI렌즈 · 무신사렌즈와 같은 최신 버전 | `--IconAILoading-time` |
| 파일 | CSS 키프레임 `../src/components/IconAILoading/img-css/icon-ai-loading-img.css` (이 화면이 씀) · 같은 모션의 로티 `../src/components/IconAILoading/lottie/IconAILoading.json` (After Effects 곡선 그대로 · MDS 외) | |

### 1-3. 로딩 문구

| 항목 | 값 | 변수 |
|---|---|---|
| 문구 | "조건에 맞는 아이템을 고르고 있어요." 13px · 500 · 행간 18, 검정 45% | `--loading-msg-*` |
| 흰 빛 | 문구 너비의 20%인 흰 빛(`linear-gradient(90deg, transparent, #fff 50%, transparent)`)이 글자 모양 안에서 왼쪽 → 오른쪽 (`background-position` −100% → 200%), **3s · linear · 무한** | `--loading-msg-duration` · `--loading-msg-width` |

```css
.LoadingMsg p[data-text]::after {
    content: attr(data-text); position: absolute; inset: 0; color: transparent;
    background: linear-gradient(90deg, transparent 0%, #fff 50%, transparent 100%) -100% 0 / 20% 100% no-repeat;
    -webkit-background-clip: text; background-clip: text;
    animation: LoadingMsgShimmer 3s linear infinite;
}
@keyframes LoadingMsgShimmer { from { background-position: -100% 0; } to { background-position: 200% 0; } }
```

---

## 2. 로딩 완료 전환

추천 결과가 오면 아래가 **같은 순간(0s)에 시작**합니다 (도트만 0.3s 뒤).

| 시점 | 대상 | 모션 | 시간 · 이징 | 장 |
|---|---|---|---|---|
| 0s | AI 아이콘 · 로딩 문구 | 투명도 1 → 0, 끝나면 숨김 | 100ms · `mds.motion.ease` | 2-1 |
| 0s | 캔버스 바탕 (서페이스 색) | 흰색 → 서페이스 색, 투명도 0 → 1 | 300ms · `mds.motion.ease` | 2-2 |
| 0s | 위 · 아래 글로우 | 투명도 0 → 0.5 (루프 회전은 계속) | 300ms · `mds.motion.ease` | 2-3 |
| 0s | 섬광 글로우 | 빛이 왼쪽 → 위 → 오른쪽으로 훑고 사라짐 (1회) | 회전 2s · 나타남 1s · 사라짐 4s | 2-4 |
| 0s | 파형 | 캔버스 가운데에서 물결 하나가 바깥으로 퍼짐 | 1500ms · `mds.motion.power1.easeInOut` | 2-5 |
| 0.3s | 회색 도트 · 구름 도트 | 투명도 0 → 원래 값 | 2000ms · `mds.motion.ease` | 2-6 · 2-7 |
| 0.3s | 구름 2개 | 캔버스 가운데에서 출발 → 원래 경로로 합류 (그 뒤 루프만) | 2000ms · `mds.motion.ease` | 2-7 |
| 0s | 상의 · 신발 | 사선 마스크 + 확대 + AI 컬러 빛 | 1000 / 1200 / 1000ms | 2-8 |
| 0s | 팬츠 · 칩 · 핀 · 하단 버튼 | 투명도 0 → 1 (분석 중 `display: none` 이던 것) | 300ms · `mds.motion.ease` | 2-9 |

### 2-1. 로딩 레이어 사라짐

| 항목 | 값 | 변수 |
|---|---|---|
| 대상 | `.AILoading` (AI 아이콘 + 로딩 문구) | |
| 모션 | 투명도 1 → 0, 끝나면 `hidden` | 100ms · `mds.motion.ease` (`--loading-fade-*`) |

### 2-2. 캔버스 바탕 — AISurfaceGradient 등장

| 항목 | 값 | 변수 |
|---|---|---|
| 분석 중 | 투명도 0 (흰 바탕만 보임) | |
| 그라디언트 | `linear-gradient(90deg, rgb(230 236 255 / 0.6) 0%, rgb(243 239 251 / 0.6) 51.92%, rgb(225 247 251 / 0.6) 100%)` — 세 색 각각 60%, 흰 바탕 위 (MDS AISurfaceGradient 기본형) | `--codi-canvas-surface-ai` · `--codi-canvas-surface-alpha` |
| 등장 | 투명도 0 → 1 · **300ms · `mds.motion.ease`** (칩 · 버튼과 같이) | `--complete-fade-*` |
| 그 뒤 | 다른 추천까지 그대로 | |

### 2-3. 위 · 아래 AI 글로우 — 공통 컴포넌트 AIEdgeGlow 등장

캔버스 위 · 아래 가장자리에서 AI 색 원뿔 그라디언트가 돌고, 좌상단에 고정 블러 배경이 깔립니다. 아래는 위를 그대로 뒤집은 모양입니다 (`scaleY(-1)`).
구조 · 너비 대응 방법은 컴포넌트 문서 `../src/components/AIEdgeGlow/README.md` 를 그대로 따릅니다 (4-1 요약).

| 항목 | 캔버스 값 | 변수 |
|---|---|---|
| 루프가 보이는 높이 | 48px (위 · 아래 각각) | `--codi-canvas-glow-height` → `--ai-edge-glow-height` |
| 글로우 전체 진하기 | 0.5 (루프 + 고정 배경 함께) | `--codi-canvas-glow-opacity` → `--ai-edge-glow-opacity` |
| 루프만 진하기 | 0.5 | `--codi-canvas-glow-loop-opacity` |
| 루프 | 원뿔 그라디언트 `#99ACFF` 0° · `#E476FF` 90° · `#659EFF` 180° · `#E3BCFF` 270°, **3s · linear · 무한 회전** | `--codi-canvas-glow-loop-duration` |
| 모서리 | 12px (캔버스와 같음) | `--ai-edge-glow-radius` |
| 분석 중 | 투명도 0 (안 보임) | |
| 등장 | 투명도 0 → 0.5 · **300ms · `mds.motion.ease`** (바탕과 같이) | `--complete-fade-*` |

### 2-4. 섬광 글로우 (1회) — 공통 컴포넌트 AIFlashGlow

로딩 완료 순간, 빛이 캔버스 가장자리를 **왼쪽 → 위 → 오른쪽**으로 한 번 훑고 사라집니다. 다른 추천 때는 나오지 않습니다.
원뿔 그라디언트 원판을 캔버스 가운데에서 돌리고, 가장자리만 보이게 마스크로 가린 구조입니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 회전 | 원판 180° → 360° · **2s · `cubic-bezier(0, 0, 0.2, 1)`** (MDS 외) | `--codi-canvas-flash-spin-duration` · `--codi-canvas-flash-easing` |
| 나타남 | 원판 투명도 0 → 0.5 · **1s · linear** | `--codi-canvas-flash-in-duration` · `--codi-canvas-flash-opacity` |
| 사라짐 | 전체 투명도 1 → 0 · **4s · `cubic-bezier(0, 0, 0.2, 1)`** (MDS 외) — 나타남과 **동시에 시작**해 두 값이 곱해짐. 끝나면 `visibility: hidden` | `--codi-canvas-flash-out-duration` |
| 색 | `conic-gradient(transparent 0deg, #AF69FF 30deg, #659EFF 60deg, #47E6ED 90deg, transparent 100deg)` | `--ai-flash-glow-color-1 / 2 / 3` |
| 원판 | 지름 610px (기준 캔버스 375 × 450), 블러 20px | |
| 마스크 | 상 · 좌 · 우 가장자리에서 안쪽으로 흐려짐 (아래는 없음). 두께 = 캔버스 짧은 변의 26.667% (375 에서 100px) | `--ai-flash-glow-edge-max` |
| 겹치는 순서 | 파형 위 · 위 · 아래 글로우 아래 (칩 · 아이템 · 버튼 뒤) | |

```css
.ai-flash-glow.is-playing { animation: ai-flash-glow-out 4s cubic-bezier(0, 0, 0.2, 1) both; }
.ai-flash-glow.is-playing .ai-flash-glow-disc {
    animation: ai-flash-glow-spin 2s cubic-bezier(0, 0, 0.2, 1) both, ai-flash-glow-in 1s linear both;
}
@keyframes ai-flash-glow-out  { from { opacity: 1; visibility: visible; } to { opacity: 0; visibility: hidden; } }
@keyframes ai-flash-glow-spin { from { transform: rotate(180deg); } to { transform: rotate(360deg); } }
@keyframes ai-flash-glow-in   { from { opacity: 0; } }   /* 도착 0.5 */
```

- 재생은 `complete()` 가 `.is-playing` 을 붙여 시작합니다 (떼면 처음 모습).
- 캔버스 크기 대응은 4-2.

### 2-5. 파형 (Canvas)

캔버스 크기의 캔버스에 격자 점을 그립니다. 물결 띠가 지나가는 자리에만 AI 색 점이 나타났다 사라집니다. 물결이 끝나면 캔버스를 비웁니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 시작 · 길이 | 로딩 완료 순간 · **1500ms**, 물결 1개 | `--wave-duration` · `--wave-count` |
| 퍼지는 진행 | 반지름 = 진행 이징(p) × 도달 거리. 도달 거리 = 캔버스 가운데 → 모서리 거리 + 물결 두께 × 2 (모서리 밖까지 나가야 끝) | `--wave-easing` = `mds.motion.power1.easeInOut` |
| 물결 띠 | 가우시안: 세기 = exp(−k²), k = (점 거리 − 반지름) ÷ **52px** | `--wave-width` |
| 시작 페이드인 | 물결 시간 **앞 30%** 동안 0 → 1, smoothstep (완료 순간 가운데 점이 한꺼번에 진하게 보이지 않게) | `--wave-fade-in` |
| 끝 페이드아웃 | 1 − p³ | |
| 점 | 반지름 1.5px (커지지 않음), 간격 12px, 격자 시작 `5px -6px` (회색 도트와 같은 자리) | `--wave-dot-gap` · `--wave-dot-scale` |
| 점 색 | 캔버스 가운데 기준 각도에 따라 `#99ACFF` → `#E476FF` → `#659EFF` → 다시 `#99ACFF` 로 이어 섞음 (한 바퀴) | `--wave-color-1 / 2 / 3` |
| 점 진하기 | 1 × 세기 (세기 0.02 미만은 그리지 않음) | `--wave-opacity` |
| 블러 | 캔버스 전체 `filter: blur(1.5px)` | `--wave-dot-blur` |

```js
// 한 프레임 (src/js/wave.js drawFrame) — elapsed: 완료 후 ms
const p = elapsed / 1500;                                   // 0 → 1
const t = Math.min(1, p / 0.3);
const fade = t * t * (3 - 2 * t) * (1 - p * p * p);         // 시작 페이드인 × 끝 페이드아웃
const r = ease(p) * (Math.hypot(cx, cy) + 52 * 2);          // ease = mds.motion.power1.easeInOut
for (각 격자 점 (x, y)) {                                     // x = -1 + 12n, y = -12 + 12n (캔버스 밖 한 칸부터)
    const k = (Math.hypot(x - cx, y - cy) - r) / 52;
    const level = Math.exp(-k * k) * fade;
    if (level < 0.02) continue;
    ctx.fillStyle = `rgb(${colorAt(Math.atan2(y - cy, x - cx))} / ${1 * level})`;
    ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
}
```

- 캔버스는 기기 픽셀 비율(devicePixelRatio)로 그리고, 캔버스 크기가 바뀌면 다시 맞춥니다.

### 2-6. 회색 도트 등장

| 항목 | 값 | 변수 |
|---|---|---|
| 도트 | 지름 3px, 간격 12px, 시작 위치 `5px -6px`, 색 `rgb(0 0 0 / 0.04)` (바탕보다 4% 어둡게) | `--codi-canvas-dot-*` |
| 분석 중 | 숨김 (`display: none`) | |
| 등장 | 0.3s 뒤 · 투명도 0 → 1 · **2000ms · `mds.motion.ease`** (파형이 먼저 보이게) | `--codi-canvas-dots-in-*` |

```css
.CodiCanvas-surface::before {
    background: radial-gradient(circle, rgb(0 0 0 / 0.04) 1.5px, transparent 1.6px) 5px -6px / 12px 12px repeat;
}
.Screen.is-complete .CodiCanvas-surface::before { animation: CanvasDotsIn 2000ms var(--mds-motion-ease) 300ms both; }
@keyframes CanvasDotsIn { from { opacity: 0; } }
```

### 2-7. 구름 도트

고정된 AI 색 도트 무늬 위로 **구름 모양 마스크 2개가 떠다니며**, 구름이 지나가는 곳에서만 도트가 보입니다. 도트 자체는 움직이지 않습니다.
원본: AI 옷장 1st 이미지 생성 로딩의 도트 구름 (250 × 300 → 캔버스 1.5배, 위치 · 크기는 %).

**구조**

| 층 | 내용 | 변수 |
|---|---|---|
| 도트 무늬 (안쪽 `.CodiCanvas-cloudFill`) | 캔버스 전체에 `linear-gradient(135deg, #99ACFF 0%, #E3BCFF 50%, #99ACFF 100%)` 한 장 → 지름 3px · 간격 12px · 시작 `5px -6px` 원 마스크로 자름 (회색 도트 바로 위에 겹침) | `--codi-canvas-cloud-dot-*` |
| 구름 마스크 (바깥 `.CodiCanvas-cloud`) | 타원 radial-gradient 2개를 더함(`mask-composite: add`). 안쪽 0 ~ 44% 진함 → 72% 에서 절반 → 100% 투명 | `--codi-canvas-cloud-solid-stop` · `--codi-canvas-cloud-soft-stop` |
| 층 진하기 | 0.8 | `--codi-canvas-cloud-dot-opacity` |

**등장 (한 번)** — 회색 도트와 같은 0.3s 뒤 · 2000ms · `mds.motion.ease`
- 층 투명도 0 → 0.8 (`CanvasDotsIn`)
- **동시에 두 구름이 캔버스 가운데(50%, 50%)에서 출발**해 원래 경로로 합류 (`CanvasCloudStart`). 2.3s 에 도트가 다 보이는 순간 합류가 끝나고, 그 뒤로는 루프만 돕니다.
- 방법: 경로 위치에 '출발 보정'을 더하고, 보정만 (가운데 − 0.3s 시점 경로 위치) → 0 으로 줄입니다. 루프 경로 · 주기는 건드리지 않습니다.

| | 0.3s 시점 경로 위치 | 출발 보정 (from → 0) |
|---|---|---|
| 구름 1 | 56.4%, 17.1% | x −6.4%, y +32.9% |
| 구름 2 | 36.1%, 21.0% | x +13.9%, y +29% |

> 보정값은 지금 경로 키프레임 · 구름 딜레이 · 도트 딜레이(0.3s) 기준입니다. 이 중 하나를 바꾸면 다시 계산합니다 (그 시점 키프레임 사이 ease-in-out 보간).

**루프 (무한)** — 구름마다 위치(x, y) · 가로 · 세로 늘림(sx, sy) · 농도(alpha)를 키프레임으로 바꿉니다. 구간마다 `ease-in-out` (MDS 외, 원본 그대로).
음수 딜레이로 돌던 중간 지점에서 시작하고, 두 주기가 서로 맞지 않아 겹치는 모양이 매번 달라집니다.

| | 한 바퀴 | 시작 지점(딜레이) | 기본 반지름 (캔버스 대비) | 방향 |
|---|---|---|---|---|
| 구름 1 | 7s | −0.78s | 25% × 0.8 = 20% | 시계 |
| 구름 2 | 9.5s | −4.74s | 40% × 0.8 = 32% | 반시계 |

구름 1 키프레임 (x, y · sx, sy · alpha)

| 진행 | 위치 | 늘림 | 농도 |
|---|---|---|---|
| 0% · 100% | 20%, 22% | 1.1, 0.85 | 0.9 |
| 17% | 57%, 17% | 0.82, 1.18 | 0.6 |
| 39% | 81%, 49% | 1.22, 0.78 | 0.96 |
| 62% | 52%, 81% | 0.88, 1.2 | 0.7 |
| 84% | 16%, 62% | 1.16, 0.92 | 0.84 |

구름 2 키프레임

| 진행 | 위치 | 늘림 | 농도 |
|---|---|---|---|
| 0% · 100% | 79%, 76% | 0.85, 1.2 | 0.65 |
| 23% | 83%, 28% | 1.18, 0.82 | 0.95 |
| 46% | 41%, 15% | 0.9, 1.16 | 0.55 |
| 68% | 18%, 43% | 1.25, 0.88 | 0.86 |
| 87% | 34%, 83% | 0.82, 1.22 | 0.72 |

```css
/* 위치 · 크기 · 농도를 매 프레임 보간하려고 @property 로 등록 (구름 2 도 같음) */
@property --cloud-1-x { syntax: "<percentage>"; inherits: false; initial-value: 20%; }
@property --cloud-1-ox { syntax: "<percentage>"; inherits: false; initial-value: 0%; }   /* 출발 보정 */
/* … --cloud-1-y · -sx · -sy · -alpha · -oy */

.CodiCanvas-cloud {
    opacity: 0.8;
    --cloud-masks:
        radial-gradient(ellipse calc(20% * var(--cloud-1-sx)) calc(20% * var(--cloud-1-sy))
            at calc(var(--cloud-1-x) + var(--cloud-1-ox)) calc(var(--cloud-1-y) + var(--cloud-1-oy)),
            rgb(0 0 0 / var(--cloud-1-alpha)) 44%, rgb(0 0 0 / calc(var(--cloud-1-alpha) * 0.5)) 72%, transparent 100%),
        radial-gradient(ellipse calc(32% * var(--cloud-2-sx)) calc(32% * var(--cloud-2-sy)) at … 구름 2 …);
    mask-image: var(--cloud-masks); mask-repeat: no-repeat; mask-composite: add;
    animation:
        CanvasCloudOne 7s ease-in-out -0.78s infinite,
        CanvasCloudTwo 9.5s ease-in-out -4.74s infinite,
        CanvasCloudStart 2000ms var(--mds-motion-ease) 300ms both,
        CanvasDotsIn 2000ms var(--mds-motion-ease) 300ms both;
}
@keyframes CanvasCloudStart {
    from { --cloud-1-ox: -6.4%; --cloud-1-oy: 32.9%; --cloud-2-ox: 13.9%; --cloud-2-oy: 29%; }
    to   { --cloud-1-ox: 0%; --cloud-1-oy: 0%; --cloud-2-ox: 0%; --cloud-2-oy: 0%; }
}
```

- 분석 중엔 숨김(`display: none`) → 로딩 완료 때 보이면서 루프도 처음부터 시작합니다. 다른 추천 중에도 계속 흐릅니다.

### 2-8. 상의 · 신발 등장 (추천 아이템)

세 가지가 같은 순간에 시작합니다.

| 모션 | 값 | 시간 · 이징 | 변수 |
|---|---|---|---|
| 사선 마스크 | 105° 사선 경계가 지나가며 이미지를 드러냄 (계산은 아래) | **1000ms · `mds.motion.power1.easeInOut`** | `--item-reveal-mask-duration` · `--item-mask-*` |
| 확대 | 0.8 → 1 (마스크보다 길게 — 짧으면 가려진 동안 다 커져서 안 보임) | **1200ms · `mds.motion.power3.easeOut`** | `--item-reveal-scale-*` |
| AI 컬러 빛 | 아이템 모양으로 마스크한 빛 띠가 왼쪽 → 오른쪽으로 한 번, 진하기 0.15 유지 후 끝에서 0 | **1000ms · ease-in-out (MDS 외)** | `--item-reveal-light-*` |

- 빛 띠: `linear-gradient(105deg, transparent 30%, #86BAFF 40%, #E476FF 50%, #878FFF 60%, transparent 70%)` 를 너비 300%로 깔고 `background-position` 100% → 0%. 아이템 이미지를 `mask` 로 씌워 아이템 모양 안에서만 보입니다.

사선 마스크 계산 (`src/js/index.js` `revealWithMask` — 첫 등장 · 다른 추천 교체 공통):

```js
// 각도 105°, 이미지 너비 w · 높이 h
const a = 105 * Math.PI / 180, x = Math.abs(Math.sin(a)), y = Math.abs(Math.cos(a));
const length  = w * x + h * y;          // 마스크가 지나갈 거리
const feather = w * 3 * x + h * y;      // 경계 번짐 폭
const start = -feather / 2 - 1, end = length + feather / 2 + 1;
// 진행률 p(0 → 1, 이징 mds.motion.power1.easeInOut)마다
const edge = start + (end - start) * p;
image.style.maskImage = `linear-gradient(105deg, #000 ${edge - feather / 2}px, transparent ${edge + feather / 2}px)`;
```

### 2-9. 팬츠 · 칩 · 핀 · 하단 버튼

| 대상 | 모션 | 시간 · 이징 | 변수 |
|---|---|---|---|
| 팬츠(고정 아이템) · 칩 2개 · 핀 3개 · [추가] [추천] [코디 저장] | 분석 중 `display: none` → 보이면서 투명도 0 → 1 | 300ms · `mds.motion.ease` | `--complete-fade-*` |

---

## 3. 다른 추천 (캔버스 [추천] 탭)

추천 완료 화면에서 캔버스 아래 **[추천]**을 누르면, 고정(핀)하지 않은 **상의 · 신발만** 새 추천으로 바꿉니다. 팬츠는 고정(`IconPinOn`)이라 그대로입니다.
분석 중 로딩(1장)은 다시 나오지 않습니다. 바탕 · 글로우 · 도트 · 구름도 그대로이고, 섬광 글로우도 다시 나오지 않습니다.

```
추천 완료 ──[추천] 탭──→ 3-1 다른 추천 중 (.is-item-loading · 상의 · 신발 흰 쉬머 반복 · [추천] 비활성)
          ──새 추천 도착──→ 3-2 교체 (.is-item-swapping, 약 600ms) ──→ 추천 완료 (새 아이템 · [추천] 다시 활성)
```

### 3-1. 탭했을 때 → 다른 추천 중

| 대상 | 동작 | 시간 · 이징 | 변수 |
|---|---|---|---|
| 상의 · 신발 | 그대로 두고 위로 흰 쉬머 반복: `linear-gradient(105deg, transparent 33.3%, #fff 50%, transparent 66.7%)` 너비 300%를 100% → 0%, 진하기 0.7, 아이템 모양으로 마스크 | **1.5s · linear · 무한** | `--item-loading-light-*` |
| [추천] 버튼 | 비활성 (투명도 0.4) — 새 아이템이 다 바뀔 때까지 | — | |
| 그 밖 (팬츠 · 칩 · 핀 · 바탕 · 글로우 · 도트) | 변화 없음 | — | |

### 3-2. 새 추천이 왔을 때 → 교체

| 순서 | 대상 | 모션 | 시간 · 이징 | 변수 |
|---|---|---|---|---|
| ① | 새 상의 · 신발 이미지 | 디코드가 끝날 때까지 기다림 (화면 변화 없음, 쉬머 계속) → 빈 칸이 보이지 않게 | — | |
| ② | 새 상의 · 신발 | 기존 이미지 위에 겹쳐 **사선 마스크**로 등장 (2-8과 같은 계산 · 확대 없음) | **600ms · `mds.motion.power1.easeInOut`** | `--item-swap-mask-duration` |
| ② | 새 아이템 위 AI 컬러 빛 | 2-8과 같은 빛을 새 아이템 모양으로 한 번 | **600ms** · ease-in-out (MDS 외) | `--item-swap-light-duration` |
| ② | 기존 상의 · 신발 | 투명도 1 → 0 (마스크 없음) | **400ms** · `mds.motion.ease` | `--item-swap-fade-*` |
| ② | 흰 쉬머 | 같은 속도로 계속 흐르면서 지금 진하기 → 0 (기존 아이템과 같이) | **400ms** · `mds.motion.ease` | `--item-loading-light-out-*` |
| 끝 | 기존 이미지 제거 · 쉬머 정리 · [추천] 다시 활성 | | 마스크 · 빛이 다 끝난 뒤 | |

- 기존 아이템 · 흰 쉬머의 400ms 는 새 아이템 마스크(600ms)가 절반쯤 드러날 때까지 기존 아이템을 남겨 두는 값입니다. 더 짧으면 두 아이템이 다 옅은 순간이 생겨 번쩍여 보입니다 (1st 섬네일 분석 교체와 같은 값).
- ② 는 같은 순간에 시작합니다. 교체 중(약 600ms)에는 다시 누를 수 없습니다.
- **iPhone 사파리 주의:** 교체가 끝날 때까지 `is-item-loading`(쉬머 CSS 애니메이션)을 떼지 않습니다. 쉬머를 CSS로 끄면 1~2프레임 끊겼다 다시 그려져 튀어 보입니다. 사라짐은 JS 애니메이션(`el.animate(..., { pseudoElement: '::after', fill: 'forwards' })`)을 위에 덧씌워 처리합니다.
  - 이 JS 애니메이션은 투명도 0 에 닿은 뒤에도 **끝내지 않고 길게 유지**합니다(0 을 60초 유지하는 키프레임). iPhone 사파리는 `::after` 의 JS 애니메이션이 끝나면 `fill: 'forwards'` 를 지키지 않고 아래 흐르던 쉬머(0.7)를 다시 보여 줍니다 — 쉬머 페이드아웃(400ms)이 교체(600ms)보다 먼저 끝나면 그 사이 약 0.2초 흰 쉬머가 번쩍였습니다.
  - 유지 중인 애니메이션은 교체가 끝날 때 떼지 않고 **다음 [추천] · 다시 재생 때** 뗍니다 (쉬머 CSS 를 뗀 같은 순간에 같이 떼지 않게).
- 쉬머 · 빛의 아이템 모양 마스크(`--item-silhouette`)는 교체가 끝난 뒤 새 이미지로 바꿉니다.
- 실서비스: 3-1 은 [추천] 탭, 3-2 는 **새 추천 결과가 도착한 시점**에 시작합니다 (프로토타입은 탭 2초 뒤 자동 · `--item-retry-auto-delay`).

---

## 4. 공통 컴포넌트 — 요약

### 4-1. AIEdgeGlow (위 · 아래 글로우)

자세한 내용은 `../src/components/AIEdgeGlow/README.md`.

- **회전은 `transform: rotate`** — 원뿔 그라디언트를 정사각형에 한 번 그리고 GPU 로 돌립니다. `@property` 각도 변수를 애니메이션하면 iPhone 사파리에서 멈춰 보였습니다.
- **지면 너비 대응** — 지면이 기준 비율(343 ÷ 120)보다 가로로 길면 회전하는 원뿔을 그만큼 `scaleX` 로 늘립니다 (`scaleX` 를 `rotate` 바깥에). 폰 캔버스 375 는 1.09배.
- **회전 상자 크기** — 늘이기 전 상자의 대각선 + 4px. 늘이기 배율 · 상자 크기는 지면 크기가 바뀔 때만 계산합니다 (`ai-edge-glow.js`, ResizeObserver).
- **고정 배경** — 좌상단 360 × 48 사다리꼴 블러, 시안 그대로 (너비가 바뀌어도 크기 · 자리 그대로).
- **아래 글로우** — `data-edge="bottom"` → 위를 `scaleY(-1)` 로 뒤집음.

### 4-2. AIFlashGlow (섬광 글로우)

캔버스는 기기 너비에 꽉 차므로, 어떤 크기에서도 빛이 **같은 시점에 같은 모서리를 지나가게** 합니다. 자세한 내용은 `../src/components/AIFlashGlow/ai-flash-glow.css` 머리말.

- **기준 크기로 그리고 배율로 맞춤** — 원판은 항상 기준 캔버스(375 × 450) 크기로 그리고, 바깥 상자를 `scale(너비 ÷ 375, 높이 ÷ 450)` 로 늘이거나 줄입니다. 회전은 그 안에서 돕니다.
- **계산은 크기가 바뀔 때만** — `ai-flash-glow.js` 가 ResizeObserver 로 배율을 넣습니다 (매 프레임 아님).
- **빛 두께** — 캔버스 짧은 변에 비례 (`clamp(24px, 26.667cqmin, 160px)`).

| 기기 너비 | 캔버스 | 배율 | 빛 두께 |
|---|---|---|---|
| 320 | 320 × 384 | 0.85 | 85px |
| 360 | 360 × 432 | 0.96 | 96px |
| 375 (기준) | 375 × 450 | 1 | 100px |
| 402 | 402 × 482 | 1.07 | 107px |
| 440 | 440 × 528 | 1.17 | 117px |

- **iPhone 사파리 주의** — 둥근 모서리 + `overflow: hidden` 만으로는 블러 · 회전하는 자식이 모서리 밖으로 새므로 `clip-path` 로 한 번 더 자릅니다. 마스크는 SVG 블러를 못 그려 그라디언트로 만들었습니다.

---

## 5. 모션 줄이기 (`prefers-reduced-motion: reduce`)

| 대상 | 동작 |
|---|---|
| 로딩 완료 | 로딩 레이어 바로 숨김 · 아이템 바로 표시 (마스크 · 확대 · 빛 없음) · 파형 그리지 않음 · 도트 바로 표시 |
| 구름 도트 | 첫 장면(구름 1 왼쪽 위 · 구름 2 오른쪽 아래)에 멈춤 · 가운데 출발 없음 |
| 캔버스 바탕 | 페이드 없이 바로 표시 |
| 위 · 아래 글로우 | 페이드 없이 바로 표시 · 루프 회전 멈춤 (색은 보임) |
| 섬광 글로우 | 나오지 않음 |
| 로딩 문구 | 흰 빛 멈춤 |
| 다른 추천 | 쉬머 없음 · 새 아이템으로 바로 바꿈 |

---

## 6. 파일

시간 · 이징 · 색은 `motion.css` 한 곳에만 있습니다 (1 → 2 → 3장 순서로 정리).

| 파일 | 내용 |
|---|---|
| `src/css/motion.css` | **핵심**: 모션 · 색 값(변수) 전부 |
| `src/css/surface.css` | **2-2 · 2-6**: 서페이스 바탕 · 회색 도트 등장 |
| `src/css/topglow.css` | **2-3**: 위 · 아래 글로우 등장 · 캔버스 값을 AIEdgeGlow 에 넘김 |
| `src/css/flash.css` | **2-4**: 캔버스 값을 AIFlashGlow 에 넘김 |
| `src/css/loading.css` | **1-2 · 1-3 · 2-1**: 분석 중 숨김 · AI 아이콘 자리 · 로딩 문구 빛 · 로딩 레이어 사라짐 |
| `src/css/wave.css` · `src/js/wave.js` | **2-5**: 파형 캔버스 · 그리기 |
| `src/css/clouddot.css` | **2-7**: 구름 도트 (가운데 출발 · 루프) |
| `src/css/reveal.css` | **2-8 · 2-9**: 아이템 확대 · AI 컬러 빛 · UI 페이드인 |
| `src/css/retry.css` | **3장**: 흰 쉬머 · 교체 이미지 겹침 · 교체 AI 컬러 빛 |
| `src/js/index.js` | **핵심 흐름**: `complete()`(2장) · `revealWithMask()`(2-8 · 3-2) · `startItemLoading()`(3-1) · `completeItemLoading()` · `swapItemImage()` · `playSwapLight()` · `fadeShimmer()`(3-2) |
| `src/css/layout.css` | 화면 배치 (모션 없음): 캔버스 · 아이템 자리 · 칩 · 핀 · 하단 버튼 |
| `../src/components/AIEdgeGlow/` | **2-3**: 위 · 아래 글로우 공통 컴포넌트 (CSS · JS · README) |
| `../src/components/AIFlashGlow/` | **2-4 · 4-2**: 섬광 글로우 공통 컴포넌트 (CSS · JS) |
| `../src/components/IconAILoading/` | **1-2**: 분석 중 AI 아이콘 공통 컴포넌트 (`img-css/` 이 화면이 씀 · `lottie/` 같은 모션의 로티) |
| `../src/common/mds-motion.css` | MDS 모션 토큰 (프로토타입용 사본) |

---

## 7. 프로토타입 전용 (전달 대상 아님)

- 인덱스 카드 연결 `src/js/options.js`: 상태(분석 중 · 추천 완료 · 다시 추천 중) · [로딩 완료] · [로딩 화면으로] · [다시 추천]. QR로 연 휴대폰도 같은 버튼 동작 (공통 `common.js`)
- **파형 재생바** (인덱스 '파형 재생바' 카드 · `window.canvasWave.scrub`): 파형 · 바탕 · 글로우 · 섬광 · 아이템 첫 등장 · 도트 등장 · 구름 출발을 같은 시계로 멈춰 보는 확인 도구
- 화면 안 [로딩 완료 / 로딩 화면으로] 버튼 (인덱스 밖에서 열 때만 보임) · 다시 재생 `reset()` · `window.recommendFlow`
- 다른 추천 2세트 순환(`itemSets`)과 2초 뒤 자동 도착 — 실서비스는 서버 추천과 결과 도착 시점
- 앱바 · 칩 · 핀 · 하단 버튼은 목업 (모양만 시안에 맞춤)
- 디자인 비교용 옵션(바탕 · 도트 · 글로우 · 파형 · 구름 값)은 최종 값으로 고정하고 뺐습니다 (git 커밋 `3653c18` 에 남아 있음)

---

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
