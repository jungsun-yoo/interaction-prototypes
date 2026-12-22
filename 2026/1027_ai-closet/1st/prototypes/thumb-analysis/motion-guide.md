# thumb-analysis · 이미지 분석 로딩(섬네일) — 모션 가이드

개발 전달용 모션 가이드입니다. 사진에서 아이템을 추출하는 동안 **섬네일 위에서 도는 그라디언트**와, 분석이 끝나 **섬네일이 완료 이미지로 교체되는 효과**를 다룹니다. 사용자 조작 없이 저절로 재생되는 연출입니다.

| 전달 범위 | 내용 |
|---|---|
| 로티 제공 | 없음 |
| 코드로 처리 | 섬네일 분석 그라디언트 · 완료 교체(페이드 + 사선 띠 + AI 컬러 빛) · 스켈레톤 · 하단 버튼 로딩 아이콘 전부 (CSS · JS) |

- 프로토타입: `index.html` (최종 공유본: `yjs-ixd.com/musinsa/2026/1012_AICodi/Analysis_Img/`, 2026-10-12)
- 기준: 375 × 812, 섬네일 **72 × 86**, 아이템 3개 (3개 모두 같은 시간에 같은 모션)
- 이징은 MDS 모션 토큰 이름으로 적었습니다 (`mds.ease` 등). 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. 프로토타입 값은 `../src/common/mds-motion.css`

---

## 이 화면의 핵심 모션 — 이것만 구현

1. **섬네일 분석 그라디언트** — 2s · linear · 무한 반복 (1장)
2. **완료 교체** — 원본 섬네일 · 그라디언트 페이드아웃 300ms · `mds.ease` / 사선 띠(마스크 + AI 컬러 빛) 800ms · `mds.power1.easeInOut` (2장)
3. **스켈레톤** — 1.2s · linear · 무한 반복, 완료 시 즉시 교체 (3장)

- 세부 수치(색 · 두께 · 블러 · 띠 위치 계산)는 각 장에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(인덱스 옵션 연결 `options.js` · 공통 `common.*`의 폰 프레임 · 상태바 · 페이지 로딩 · 앱바 · 타이틀 · 아이템 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 분석 완료 시점 (프로토타입은 4초 뒤 자동 완료) · 하단 버튼 진행률 %를 실제 진행에 맞출지 시간으로 채울지 (4장)

```
[사진 업로드] → 분석 중 (그라디언트 · 스켈레톤 · 버튼 로딩 반복) ──(분석 결과 도착)──→ 완료 교체 (0 ~ 800ms) → 완료 화면
```

---

## 1. 섬네일 분석 그라디언트 (핵심 1)

섬네일 테두리 안쪽에 **두께 6px의 그라디언트 링**을 그리고, 링의 색 시작 각도를 계속 돌립니다. 블러로 번지게 해서 빛이 테두리를 따라 도는 것처럼 보입니다.

### 1-1. 구조

```
.ImageThumbnail (72×86, 모서리 4, overflow hidden)
 ├ .OriginalImage    ← 분석 중인 원본 섬네일
 ├ .CompleteImage    ← 완료 이미지 (처음엔 투명, 2장에서 등장)
 ├ .AILoading > .Effect > .InnerGlow   ← 섬네일과 같은 크기, blur · 투명도
 │                       └ ::before    ← conic 그라디언트 링 (안쪽은 마스크로 뚫음), 회전
 └ .AIRevealLight    ← 완료 교체 때 지나가는 AI 컬러 빛 (2장)
```

### 1-2. 수치

| 항목 | 값 | 변수 |
|---|---|---|
| 색 (conic, 시계방향) | `#86BAFF` 0° → `#E476FF` 90° → `#878FFF` 225° → `#86BAFF` 360° | `--ai-effect-color-1 / 2 / 3` |
| 링 두께 | 6px (섬네일 테두리 안쪽) | `--inner-glow-width` |
| 번짐 | blur 6px | `--inner-glow-blur` |
| 투명도 | 0.75 | `--inner-glow-opacity` |
| 회전 | 그라디언트 시작 각도 180° → 540° (한 바퀴), **2s linear 무한** | `--inner-glow-duration` |
| 시작 | 화면이 보이는 순간부터 (분석 중 내내 반복) | |

### 1-3. 코드 (웹, 프로토타입 그대로)

```css
@property --inner-glow-angle { syntax: '<angle>'; inherits: false; initial-value: 180deg; }

.InnerGlow { filter: blur(6px); opacity: 0.75; }
.InnerGlow::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  padding: 6px;   /* 링 두께 */
  background: conic-gradient(from var(--inner-glow-angle), #86baff 0deg, #e476ff 90deg, #878fff 225deg, #86baff 360deg);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;   /* 안쪽(content-box)을 뚫어 링만 남김 */
  animation: InnerGlowRotate 2s linear infinite;
}
@keyframes InnerGlowRotate { from { --inner-glow-angle: 180deg; } to { --inner-glow-angle: 540deg; } }
```

---

## 2. 완료 교체 (핵심 2)

분석 결과가 온 순간(0ms) 세 가지가 **동시에** 시작합니다. 3개 섬네일 모두 같은 시간에 진행합니다. 원본 섬네일은 투명도로 사라지고, **사선 띠가 한 번 지나가며** 완료 이미지가 드러납니다. 띠 하나가 마스크와 AI 컬러 빛을 같이 나릅니다.

### 2-1. 타임라인

| 시간 | 섬네일 | 아이템 정보 | 하단 버튼 |
|---|---|---|---|
| 0ms | ① 원본 섬네일 + 그라디언트 **페이드아웃 시작** (300ms · `mds.ease`)<br>② 사선 띠 **지나가기 시작**: 완료 이미지 마스크 + AI 컬러 빛 (800ms) | 스켈레톤 → 완료 정보 **즉시 교체** (모션 없음) | "100% 완료" |
| 300ms | ① 끝 (원본·그라디언트 투명) | | |
| 800ms | ② 끝 (완료 이미지 전체 보임, 빛 사라짐) → 그라디언트 요소 제거 · 마스크 제거 | | 로딩 아이콘 사라지고 **"3개 아이템 등록하기"** 활성 |

### 2-2. 원본 섬네일 + 그라디언트 페이드아웃

| 항목 | 값 | 변수 |
|---|---|---|
| 대상 | 원본 섬네일 · 그라디언트(`.AILoading`) | |
| 투명도 | 1 → 0 | |
| 시간 · 이징 | **300ms · `mds.ease`** (`cubic-bezier(.25, .1, .25, 1)`) | `--loading-fade-duration` · `--loading-fade-easing` |

### 2-3. 사선 띠: 완료 이미지 마스크 + AI 컬러 빛

완료 이미지는 원본 위에 겹쳐 있고, **섬네일 가로의 3배 너비인 사선 띠**가 섬네일을 왼쪽에서 오른쪽으로 한 번 지나갑니다. 마스크와 빛은 **같은 위치 · 같은 시간 · 같은 이징**으로 움직입니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 방향 | `linear-gradient(105deg, …)` — 105° (왼쪽 위 → 오른쪽 아래로 살짝 기운 사선) | `--image-mask-angle` |
| 띠 크기 | 가로 300% × 세로 100% (섬네일 기준) | |
| 시간 | **800ms** · 1회 | `--image-mask-duration` |
| 이징 | **`mds.power1.easeInOut`** (`cubic-bezier(.33, 0, .67, 1)`) | `--image-mask-easing` |
| 사선 마스크 (완료 이미지) | 띠의 30% 지점까지 보임 → 70% 지점부터 가려짐. 띠 왼쪽 바깥(이미 지나간 쪽)은 전부 보임 | |
| AI 컬러 빛 | 30% 투명 → 40% `#86BAFF` → 50% `#E476FF` → 60% `#878FFF` → 70% 투명 | `--ai-effect-color-1 / 2 / 3` |
| 빛 진하기 | **0.15** 를 유지하다 끝나는 순간 0 | `--reveal-light-opacity` |
| 빛이 보이는 곳 | 완료 이미지 모양 안에서만 (이미지의 투명한 곳은 빛도 가려짐) | |
| 띠 위치 (72 × 86) | 시작 **116.2%** → 끝 **−16.2%** (`background-position` · `mask-position` 의 가로 값) | `--reveal-band-from` · `--reveal-band-to` |

**띠 위치 계산** (섬네일 크기 `W × H`): 색 띠가 섬네일 밖에서 출발해 밖에서 끝나도록 양쪽으로 조금 더 밉니다. 105° 사선이라 세로가 길수록 더 밀어야 합니다.

| 값 | 식 | 72 × 86 일 때 |
|---|---|---|
| 넘기는 양 | `5 + 9.4 × (H ÷ W)` | 16.2 |
| 시작 위치 | `100 + 넘기는 양` (%) | 116.2% |
| 끝 위치 | `−넘기는 양` (%) | −16.2% |

**코드 (웹, 프로토타입 그대로)** — 움직임은 전부 CSS 입니다. JS 는 `is-revealing` 클래스를 붙이고, 모션이 끝나면 `is-complete` 를 붙입니다.

```css
/* 원본 섬네일 + 그라디언트: 페이드아웃 */
.OriginalImage,
.AILoading { transition: opacity 300ms cubic-bezier(.25, .1, .25, 1); }
.is-revealing .OriginalImage,
.is-revealing .AILoading { opacity: 0; }

/* 완료 이미지: 마스크 두 겹 — 첫째 = 띠, 둘째(검정) = 띠 왼쪽 바깥(이미 드러난 쪽) */
.is-revealing .CompleteImage {
  opacity: 1;
  mask: linear-gradient(105deg, #000 30%, transparent 70%) 0% 0 / 300% 100% no-repeat,
        linear-gradient(#000, #000) 150% 0 / 300% 100% no-repeat;
  animation: AIRevealBand 800ms cubic-bezier(.33, 0, .67, 1) both;
}
.is-complete .CompleteImage { mask: none; animation: none; }   /* 끝나면 마스크를 지움 */

/* AI 컬러 빛: 완료 이미지 모양으로 자름 (mask-image 는 섬네일마다 완료 이미지 주소) */
.AIRevealLight {
  position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: linear-gradient(105deg, transparent 30%, #86baff 40%, #e476ff 50%, #878fff 60%, transparent 70%) 100% 0 / 300% 100% no-repeat;
  mask: none center / contain no-repeat;
}
.is-revealing .AIRevealLight { animation: AIRevealLight 800ms cubic-bezier(.33, 0, .67, 1) both; }
.is-complete .AIRevealLight { animation: none; }

@keyframes AIRevealBand {
  from { mask-position: 116.2% 0, calc(116.2% + 150%) 0; }
  to   { mask-position: -16.2% 0, calc(-16.2% + 150%) 0; }
}
@keyframes AIRevealLight {
  0%     { background-position: 116.2% 0; opacity: 0.15; }
  99.99% { opacity: 0.15; }
  100%   { background-position: -16.2% 0; opacity: 0; }
}
```

```html
<div class="AIRevealLight" style="mask-image: url('완료 이미지 주소')"></div>
```

> Safari 용 `-webkit-mask` 표기는 `src/css/thumbnail.css` 에 함께 있습니다.

---

## 3. 스켈레톤 (별도)

섬네일 오른쪽 아이템 정보 자리입니다. 핵심 모션과 분리해 `src/css/skeleton.css`에 있습니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 막대 | 2줄 · 79 × 18 / 132 × 18 · 모서리 2 · 줄 간격 8 (정보 자리 86 높이에서 세로 가운데) | |
| 바탕 | `#EBEBEB` (MDS gray200) | `--skeleton-base` |
| 반짝임 | 투명 → `#F5F5F5` (gray100) → 투명 가로 그라디언트가 왼쪽 → 오른쪽으로 지나감 (막대 너비 −100% → 100%) | `--skeleton-highlight` |
| 시간 | **1.2s linear 무한** | `--skeleton-duration` · `--skeleton-easing` |
| 완료 | 완료 정보로 **모션 없이 즉시 교체** (같은 자리) | |

---

## 4. 하단 버튼 (참고)

| 상태 | 내용 |
|---|---|
| 분석 중 | 검정 버튼(비활성), "n% 완료" (0 → 100), 오른쪽 로딩 아이콘: **무신사 다이나믹 로딩** (공통 컴포넌트 `../src/components/DynamicLoading`, 검정 배경용 — 12px · 선 2px · 바 흰색 · 트랙 흰색 20%, 회전 + 호 길이 변화 1.4s 무한, 호 길이 곡선 `cubic-bezier(.4, 0, .2, 1)` MDS 외) |
| 완료 | 로딩 아이콘 사라지고 "3개 아이템 등록하기" 활성 (2-1 타임라인 800ms) |

> 진행률(%)을 실제 분석 진행에 맞출지, 시간 기준으로 채울지는 개발과 정해 주세요. 프로토타입은 분석 시간(4초) 동안 0 → 100%를 시간 비율로 채웁니다.

---

## 5. 조건

| 항목 | 규칙 |
|---|---|
| 시작 시점 | 분석 결과가 온 순간. 완료 이미지(섬네일 3장 · 정보 이미지)를 **먼저 다 받은 뒤** 교체 시작 (덜 받은 상태로 띠가 지나가지 않게) |
| 받기 실패 | 교체하지 않고 버튼에 "이미지를 불러오지 못했어요. 새로고침해 주세요" |
| 동작 줄이기 설정 | 그라디언트 회전 · 스켈레톤 반짝임 멈춤, 페이드 · 사선 띠 · 빛 없이 바로 교체 |
| 동시 재생 | 3개 아이템 모두 같은 시간 · 같은 이징 (순차 지연 없음) |

---

## 6. 파일 구성

| 파일 | 내용 |
|---|---|
| `src/css/thumbnail.css` | **핵심**: 섬네일 크기 · 분석 그라디언트 · 완료 교체(페이드 · 사선 띠 · AI 컬러 빛), 관련 변수 전부 |
| `src/css/skeleton.css` | 스켈레톤 · 완료 정보 즉시 교체 |
| `src/css/layout.css` | 화면 배치 · 하단 버튼 · 분석 시간 |
| `../src/components/DynamicLoading/` | 하단 버튼 로딩 아이콘 — 무신사 다이나믹 로딩 공통 컴포넌트 (`dynamic-loading.css` 하나 · 사용법 `README.md`) |
| `src/js/index.js` | 분석 진행(%) · 완료 / 다시 재생 흐름 |

---

## 7. 프로토타입 전용 (전달 대상 아님)

- 인덱스 옵션 카드 연결 (`src/js/options.js`): 로딩만 보기 · 분석 시간(1~10초, 기본 4초) · 로딩 완료 · 다시 재생. QR로 연 휴대폰도 같은 값 · 같은 동작 (공통 `common.js`)
- 화면 안 "로딩 완료 / 다시 재생" 버튼 (인덱스 밖에서 열 때만 보임)
- 분석 시간 4초는 리뷰용 값입니다. 실서비스는 분석 결과가 오는 시점이 기준입니다.

---

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
