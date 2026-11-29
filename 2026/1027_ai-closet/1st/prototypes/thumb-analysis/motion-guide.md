# thumb-analysis · 이미지 분석 로딩(섬네일) — 모션 가이드

개발 전달용 모션 가이드입니다. 사진에서 아이템을 추출하는 동안 **섬네일 위에서 도는 그라디언트**와, 분석이 끝나 **섬네일이 완료 이미지로 교체되는 효과**를 다룹니다. 사용자 조작 없이 저절로 재생되는 연출입니다.

| 전달 범위 | 내용 |
|---|---|
| 로티 제공 | 없음 |
| 코드로 처리 | 섬네일 분석 그라디언트 · 완료 교체(페이드 + 사선 마스크) · 스켈레톤 · 하단 버튼 로딩 아이콘 전부 (CSS · JS) |

- 프로토타입: `index.html` (최종 공유본: `yjs-ixd.com/musinsa/2026/1012_AICodi/Analysis_Img/`, 2026-10-12)
- 기준: 375 × 812, 섬네일 **72 × 86**, 아이템 3개 (3개 모두 같은 시간에 같은 모션)
- 이징은 MDS 모션 토큰 이름으로 적었습니다 (`mds.ease` 등). 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. 프로토타입 값은 `../src/common/mds-motion.css`

---

## 이 화면의 핵심 모션 — 이것만 구현

1. **섬네일 분석 그라디언트** — 4s · linear · 무한 반복 (1장)
2. **완료 교체** — 원본 섬네일 · 그라디언트 페이드아웃 400ms · `mds.ease` / 완료 이미지 사선 마스크 600ms · `mds.power1.easeInOut` (2장)
3. **스켈레톤** — 1.2s · linear · 무한 반복, 완료 시 즉시 교체 (3장)

- 세부 수치(색 · 두께 · 블러 · 마스크 계산)는 각 장에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(인덱스 옵션 연결 `options.js` · 공통 `common.*`의 폰 프레임 · 상태바 · 페이지 로딩 · 앱바 · 타이틀 · 아이템 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 분석 완료 시점 (프로토타입은 4초 뒤 자동 완료) · 하단 버튼 진행률 %를 실제 진행에 맞출지 시간으로 채울지 (4장)

```
[사진 업로드] → 분석 중 (그라디언트 · 스켈레톤 · 버튼 로딩 반복) ──(분석 결과 도착)──→ 완료 교체 (0 ~ 600ms) → 완료 화면
```

---

## 1. 섬네일 분석 그라디언트 (핵심 1)

섬네일 테두리 안쪽에 **두께 6px의 그라디언트 링**을 그리고, 링의 색 시작 각도를 계속 돌립니다. 블러로 번지게 해서 빛이 테두리를 따라 도는 것처럼 보입니다.

### 1-1. 구조

```
.ImageThumbnail (72×86, 모서리 4, overflow hidden)
 ├ .OriginalImage    ← 분석 중인 원본 섬네일
 ├ .CompleteImage    ← 완료 이미지 (처음엔 투명, 2장에서 등장)
 └ .AILoading > .Effect > .InnerGlow   ← 섬네일과 같은 크기, blur · 투명도
                         └ ::before    ← conic 그라디언트 링 (안쪽은 마스크로 뚫음), 회전
```

### 1-2. 수치

| 항목 | 값 | 변수 |
|---|---|---|
| 색 (conic, 시계방향) | `#86BAFF` 0° → `#E476FF` 90° → `#878FFF` 225° → `#86BAFF` 360° | `--ai-effect-color-1 / 2 / 3` |
| 링 두께 | 6px (섬네일 테두리 안쪽) | `--inner-glow-width` |
| 번짐 | blur 6px | `--inner-glow-blur` |
| 투명도 | 0.75 | `--inner-glow-opacity` |
| 회전 | 그라디언트 시작 각도 180° → 540° (한 바퀴), **4s linear 무한** | `--inner-glow-duration` |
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
  animation: InnerGlowRotate 4s linear infinite;
}
@keyframes InnerGlowRotate { from { --inner-glow-angle: 180deg; } to { --inner-glow-angle: 540deg; } }
```

---

## 2. 완료 교체 (핵심 2)

분석 결과가 온 순간(0ms) 세 가지가 **동시에** 시작합니다. 3개 섬네일 모두 같은 시간에 진행합니다.

### 2-1. 타임라인

| 시간 | 섬네일 | 아이템 정보 | 하단 버튼 |
|---|---|---|---|
| 0ms | ① 원본 섬네일 + 그라디언트 **페이드아웃 시작** (400ms · `mds.ease`)<br>② 완료 이미지 **사선 마스크 등장 시작** (600ms) | 스켈레톤 → 완료 정보 **즉시 교체** (모션 없음) | "100% 완료" |
| 400ms | ① 끝 (원본·그라디언트 투명) | | |
| 600ms | ② 끝 (완료 이미지 전체 보임) → 그라디언트 요소 제거 | | 로딩 아이콘 사라지고 **"3개 아이템 등록하기"** 활성 |

### 2-2. 원본 섬네일 + 그라디언트 페이드아웃

| 항목 | 값 | 변수 |
|---|---|---|
| 대상 | 원본 섬네일 · 그라디언트(`.AILoading`) | |
| 투명도 | 1 → 0 | |
| 시간 · 이징 | **400ms · `mds.ease`** (`cubic-bezier(.25, .1, .25, 1)`) | `--loading-fade-duration` · `--loading-fade-easing` |

### 2-3. 완료 이미지 사선 마스크 등장

완료 이미지는 원본 위에 겹쳐 있고, **경계가 넓게 번진 사선 마스크**가 섬네일을 한쪽 끝에서 반대쪽 끝까지 지나가며 드러납니다. 마스크 경계 위치 하나만 움직입니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 방향 | `linear-gradient(105deg, …)` — 마스크 진행 방향 105° (왼쪽 위 → 오른쪽 아래로 살짝 기운 사선) | `--image-mask-angle` |
| 시간 | **600ms** | `--image-mask-duration` |
| 이징 | **`mds.power1.easeInOut`** (`cubic-bezier(.33, 0, .67, 1)`) | `--image-mask-easing` |
| 마스크 모양 | 경계 앞(지나간 쪽) 불투명 → 경계 뒤 투명, 경계 앞뒤로 번짐 폭만큼 부드럽게 | |

**경계 위치 계산** (섬네일 크기 `W × H`, 각도 `θ`)

| 값 | 식 | 72 × 86 · 105° 일 때 |
|---|---|---|
| 사선 방향 길이 | `W·|sin θ| + H·|cos θ|` | 91.80px |
| 번짐 폭 (feather) | `3W·|sin θ| + H·|cos θ|` | 230.90px |
| 시작 경계 (완전히 가려짐) | `−번짐/2 − 1` | −116.45px |
| 끝 경계 (완전히 보임) | `길이 + 번짐/2 + 1` | 208.25px |
| 진행 중 경계 | `시작 + (끝 − 시작) × 이징 진행률` | 예) 300ms → 45.90px |

마스크: `linear-gradient(105deg, #000 (경계 − 번짐/2), transparent (경계 + 번짐/2))`

**코드 (웹, 프로토타입 그대로)**

```css
@property --reveal-edge { syntax: '<length>'; inherits: false; initial-value: 0px; }
.CompleteImage.is-masking {
  --reveal-mask: linear-gradient(105deg, #000 calc(var(--reveal-edge) - var(--reveal-feather) / 2), transparent calc(var(--reveal-edge) + var(--reveal-feather) / 2));
  -webkit-mask-image: var(--reveal-mask);
  mask-image: var(--reveal-mask);
}
```

```js
// 섬네일마다 시작·끝 경계를 계산하고, 경계 위치(--reveal-edge)만 600ms · Power1 EaseInOut 으로 이동
const rad = 105 * Math.PI / 180, x = Math.abs(Math.sin(rad)), y = Math.abs(Math.cos(rad));
const length = W * x + H * y, feather = W * 3 * x + H * y;
const start = -feather / 2 - 1, end = length + feather / 2 + 1;
image.style.setProperty('--reveal-feather', `${feather}px`);
image.classList.add('is-masking');
image.animate({ '--reveal-edge': [`${start}px`, `${end}px`] },
              { duration: 600, easing: 'cubic-bezier(.33, 0, .67, 1)', fill: 'both' });
// 끝나면 마스크를 지워 완료 이미지를 그대로 둠
```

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
| 완료 | 로딩 아이콘 사라지고 "3개 아이템 등록하기" 활성 (2-1 타임라인 600ms) |

> 진행률(%)을 실제 분석 진행에 맞출지, 시간 기준으로 채울지는 개발과 정해 주세요. 프로토타입은 분석 시간(4초) 동안 0 → 100%를 시간 비율로 채웁니다.

---

## 5. 조건

| 항목 | 규칙 |
|---|---|
| 시작 시점 | 분석 결과가 온 순간. 완료 이미지(섬네일 3장 · 정보 이미지)를 **먼저 다 받은 뒤** 교체 시작 (덜 받은 상태로 마스크가 지나가지 않게) |
| 받기 실패 | 교체하지 않고 버튼에 "이미지를 불러오지 못했어요. 새로고침해 주세요" |
| 동작 줄이기 설정 | 그라디언트 회전 · 스켈레톤 반짝임 멈춤, 페이드 · 사선 마스크 없이 바로 교체 |
| 동시 재생 | 3개 아이템 모두 같은 시간 · 같은 이징 (순차 지연 없음) |

---

## 6. 파일 구성

| 파일 | 내용 |
|---|---|
| `src/css/thumbnail.css` | **핵심**: 섬네일 크기 · 분석 그라디언트 · 완료 교체(페이드 · 사선 마스크 CSS), 관련 변수 전부 |
| `src/js/thumbnail.js` | **핵심**: 사선 마스크 경계 계산 · 애니메이션 (`ThumbnailReveal.revealAll`) |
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
