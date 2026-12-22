# img-generation · 이미지 생성 로딩 — 모션 가이드

개발 전달용 모션 가이드입니다. 코디 저장 바텀시트에서 **AI가 코디 이미지를 만드는 동안** 이미지 자리에 보여 주는 로딩입니다. 사용자 조작 없이 저절로 반복되는 연출입니다.

| 전달 범위 | 내용 |
|---|---|
| 로티 제공 | 없음 (AI 아이콘은 같은 모션의 로티가 공통 컴포넌트에 있음 · 이 화면은 CSS 버전 사용) |
| 코드로 처리 | 도트 구름 · 로딩 문구(보호영역 · 빛 · 진행 문구 3단계) · AI 아이콘 · 하단 버튼 로딩 아이콘 · 완료 이미지 등장 전부 (반복 모션은 CSS, 진행 · 완료는 JS) |

- 프로토타입: `index.html` (최종 공유본: `yjs-ixd.com/musinsa/2026/1012_AICodi/ImgGeneration/`, 2026-10-23)
- 기준: 375 × 758 바텀시트, 이미지 영역 **250 × 300** (가운데, 위 12 · 아래 16 여백)
- MDS 에 없는 곡선은 값과 함께 '(MDS 외)' 로 적었습니다.

---

## 이 화면의 핵심 모션 — 이것만 구현

1. **도트 구름** — 구름 1 7s · 구름 2 9.5s · ease-in-out (MDS 외) · 무한 (1장)
2. **로딩 문구** — 진행률에 따라 문구 3단계 변경 (0~30 · 31~70 · 71~99%) / AI 아이콘 1.8s · 무한 (공통 컴포넌트) / 문구 빛 3s · linear · 무한 / 문구 뒤 흰 보호영역 (정적) (2장)
3. **하단 버튼 로딩 아이콘 (무신사 다이나믹 로딩, 공통 컴포넌트)** — 회전 1.4s · linear + 호 길이 1.4s · `cubic-bezier(.4, 0, .2, 1)` (MDS 외) · 무한 (3장)
4. **완료 이미지 등장** — 100% → 사선 띠(마스크 + AI 컬러 빛) 800ms · `mds.power1.easeInOut` + 로딩 효과 페이드아웃 300ms · `mds.ease` (4장)

- 세부 수치(색 · 크기 · 키프레임)는 각 장에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(공통 `common.*`의 폰 프레임 · 상태바 · 페이지 로딩 · 시트 제목 · 코디 정보 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 진행률 (프로토타입은 10초 동안 0 → 99%로 시간에 맞춰 올림 · 문구 구간은 그대로) · 완료 시점 (프로토타입은 10초 뒤 · 실서비스는 생성 이미지가 온 시점) · 완료 이미지 (목업) · 완료 후 하단 버튼 글자 (프로토타입은 확인용 '다시 재생')

```
[코디 저장] → 이미지 생성 로딩 (도트 구름 · AI 아이콘 · 문구 빛 · 버튼 아이콘 반복, 문구 · % 진행) ──(생성 완료, 100%)──→ 사선 띠가 지나가며 완성 이미지 등장 · 로딩 효과 사라짐 → 완료
```

---

## 1. 도트 구름

이미지 영역 전체에 **고정된 도트 무늬**를 깔고, 그 위에 **구름 모양 마스크 2개**가 서로 다른 속도로 떠다닙니다. 마스크가 지나가는 곳만 도트가 보여, 도트가 몽글몽글 나타났다 사라지는 것처럼 보입니다. **도트 자체는 움직이지 않습니다.**

### 1-1. 구조

```
.ImageGeneration (250 × 300, overflow hidden)
 ├ .DotLoading   ← 도트 무늬 + 구름 마스크 2개 (이동 · 크기 · 농도 변화)
 └ .AILoading    ← AI 아이콘 + 로딩 문구 (가운데, 간격 6) — 2장
```

### 1-2. 도트

| 항목 | 값 | 변수 |
|---|---|---|
| 색 | `#CCCCCC` (gray400) | `--dot-color` |
| 지름 · 간격 | 2px · 중심 간격 12px | `--dot-size` · `--dot-spacing` |

### 1-3. 구름 마스크

각 구름은 타원(`radial-gradient`) 마스크입니다. 가운데 44%까지 진하게, 72%에서 절반, 100%에서 투명.

| 항목 | 구름 1 | 구름 2 | 변수 |
|---|---|---|---|
| 기본 크기 (영역 대비 반지름) | 25% × 25% | 40% × 40% | `--dot-cloud-N-radius-x/y` |
| 한 바퀴 | **7s** | **9.5s** | `--dot-cloud-N-duration` |
| 시작 지점 | -0.78s (진행 중에서 시작) | -4.74s | `--dot-cloud-N-delay` |
| 이징 | ease-in-out (MDS 외) | 같음 | `--dot-cloud-easing` |
| 경계 | 진한 구간 44% · 절반 72% | 같음 | `--dot-cloud-solid-stop` · `--dot-cloud-soft-stop` |

키프레임 (위치 x · y, 크기 배율 sx · sy, 농도 alpha) — 마지막은 처음으로 돌아옴:

| 구름 1 | 0% | 17% | 39% | 62% | 84% |
|---|---|---|---|---|---|
| x · y | 20% · 22% | 57% · 17% | 81% · 49% | 52% · 81% | 16% · 62% |
| sx · sy | 1.1 · 0.85 | 0.82 · 1.18 | 1.22 · 0.78 | 0.88 · 1.2 | 1.16 · 0.92 |
| alpha | 0.9 | 0.6 | 0.96 | 0.7 | 0.84 |

| 구름 2 | 0% | 23% | 46% | 68% | 87% |
|---|---|---|---|---|---|
| x · y | 79% · 76% | 83% · 28% | 41% · 15% | 18% · 43% | 34% · 83% |
| sx · sy | 0.85 · 1.2 | 1.18 · 0.82 | 0.9 · 1.16 | 1.25 · 0.88 | 0.82 · 1.22 |
| alpha | 0.65 | 0.95 | 0.55 | 0.86 | 0.72 |

- 두 마스크는 더해서(`mask-composite: add`) 겹치는 곳도 자연스럽게 보입니다.
- 위치 · 크기 · 농도를 부드럽게 바꾸려고 CSS `@property` 로 숫자 · % 변수를 등록해 애니메이션합니다 (`src/css/loading.css`).
- 모션 줄이기 설정에서는 구름을 처음 위치에 고정합니다.

---

## 2. 로딩 문구

| 항목 | 값 | 변수 |
|---|---|---|
| AI 아이콘 | 32px, **1.8s 무한** — 공통 AI 로딩 아이콘 (29CM AI렌즈 · 무신사렌즈 · 아이템 추천 영역 로딩과 같음) | `--IconAILoading-time` |
| 문구 | 2줄: 진행 문구 / "N% 완료", 13px · 500 · 행간 18, 검정 45% | `--loading-msg-color` |
| 진행 문구 | **0 ~ 30%** 초안을 구성하는 중... → **31 ~ 70%** 세부묘사를 다듬는 중... → **71 ~ 99%** 마지막 손질하는 중... (문구는 구간이 바뀔 때 바로 교체, 전환 모션 없음) | `src/js/progress.js` |
| 진행 시간 (프로토타입) | 10s 동안 0 → 99%, 구간마다 1/3 (약 3.3s). 10s 가 되면 100% → 완료 (4장) | `--generation-loading-duration` |
| 문구 빛 | 첫 줄에만 흰 빛(문구 너비의 20%)이 왼쪽 → 오른쪽, **3s linear 무한** | `--loading-msg-duration` · `--loading-msg-width` |
| 보호영역 | 문구 뒤 흰 타원 (문구 크기의 180% × 250%, 44%까지 흰색 → 가장자리 투명). **움직이지 않음** — 도트 구름이 지나가도 문구가 읽히게 | `--loading-msg-protection-*` |

---

## 3. 하단 버튼 로딩 아이콘

검정 버튼(높이 44) 가운데 **무신사 다이나믹 로딩** — 공통 컴포넌트 `../src/components/DynamicLoading` 를 그대로 씁니다 (검정 배경용: 바 흰색 · 트랙 흰색 20%, 12px · 두께 2).
흰 배경에 쓸 때는 `class="dynamicLoading is-light"` (바 검정 · 트랙 gray400). 자세한 사용법은 컴포넌트 `README.md`.

| 모션 | 값 |
|---|---|
| 회전 | 0 → 360°, **1.4s linear 무한** |
| 호 길이 | 16% → 85%(47%) → 85%(52%) → 16% 로 늘었다 줄며 앞으로 나아감, 1.4s · `cubic-bezier(.4, 0, .2, 1)` (MDS 외) 무한 |

변수: `--loading-size` · `--loading-thickness` · `--loading-duration` · `--loading-color` · `--loading-track` (컴포넌트 기본값, 바꿀 때만 쓰는 곳에서 덮어씀)

---

## 4. 완료 이미지 등장

생성이 끝나면(프로토타입은 10초) 아래가 **같은 순간에 시작**합니다.

| 순서 | 대상 | 모션 | 시간 · 이징 | 변수 |
|---|---|---|---|---|
| ① | 진행 문구 | "100% 완료"로 바꿈 | 바로 | |
| ① | 완성 이미지 (250 × 300) | 디코드(받기)가 끝날 때까지 기다림 → 빈 칸이 보이지 않게 | — | |
| ② | 완성 이미지 | **사선 띠가 한 번 지나가며 등장** (투명도 변화 없음, 아래 표) | 800ms · `mds.power1.easeInOut` · 105° | `--image-mask-*` |
| ② | AI 컬러 빛 | 띠와 같은 위치로 함께 지나감 · 진하기 0.15 → 끝나는 순간 0 | 800ms · `mds.power1.easeInOut` | `--reveal-light-opacity` |
| ② | 도트 구름 · AI 아이콘 · 로딩 문구 | 투명도 1 → 0, 끝나면 숨김 | 300ms · `mds.ease` | `--loading-fade-*` |
| ③ | 하단 버튼 | 로딩 아이콘 숨김 → 버튼 글자 표시 · 누를 수 있게 | 띠 · 페이드가 다 끝난 뒤 | |

**사선 띠** — 이미지 가로의 3배 너비인 띠가 이미지를 왼쪽에서 오른쪽으로 한 번 지나갑니다. 마스크와 빛은 **같은 위치 · 같은 시간 · 같은 이징**으로 움직입니다.

| 항목 | 값 | 변수 |
|---|---|---|
| 띠 크기 | 가로 300% × 세로 100% (이미지 영역 기준) | |
| 사선 마스크 (완성 이미지) | 띠의 30% 지점까지 보임 → 70% 지점부터 가려짐. 띠 왼쪽 바깥(이미 지나간 쪽)은 전부 보임 | |
| AI 컬러 빛 | 30% 투명 → 40% `#86BAFF` → 50% `#E476FF` → 60% `#878FFF` → 70% 투명 · 이미지 영역 전체에 보임 | `--ai-effect-color-1 / 2 / 3` |
| 띠 위치 (250 × 300) | 시작 **116.3%** → 끝 **−16.3%** (`background-position` · `mask-position` 의 가로 값) | `--reveal-band-from` · `--reveal-band-to` |

띠 위치 계산 (이미지 크기 `W × H`): 넘기는 양 = `5 + 9.4 × (H ÷ W)` → 시작 `100 + 넘기는 양` (%), 끝 `−넘기는 양` (%). 250 × 300 이면 16.3.

코드 (웹, 프로토타입 그대로 · `src/css/loading.css` ③) — 움직임은 전부 CSS 입니다. JS 는 `is-revealing` 클래스를 붙이고, 모션이 끝나면 `is-complete` 를 붙입니다.

```css
/* 완성 이미지: 마스크 두 겹 — 첫째 = 띠, 둘째(검정) = 띠 왼쪽 바깥(이미 드러난 쪽) */
.is-revealing .CompleteImage {
  visibility: visible;
  mask: linear-gradient(105deg, #000 30%, transparent 70%) 0% 0 / 300% 100% no-repeat,
        linear-gradient(#000, #000) 150% 0 / 300% 100% no-repeat;
  animation: AIRevealBand 800ms cubic-bezier(.33, 0, .67, 1) both;
}
.is-complete .CompleteImage { mask: none; animation: none; }   /* 끝나면 마스크를 지움 */

/* AI 컬러 빛 */
.AIRevealLight {
  position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: linear-gradient(105deg, transparent 30%, #86baff 40%, #e476ff 50%, #878fff 60%, transparent 70%) 100% 0 / 300% 100% no-repeat;
}
.is-revealing .AIRevealLight { animation: AIRevealLight 800ms cubic-bezier(.33, 0, .67, 1) both; }
.is-complete .AIRevealLight { animation: none; }

/* 도트 구름 · AI 아이콘 · 문구: 페이드아웃 */
.is-revealing .DotLoading,
.is-revealing .AILoading { opacity: 0; transition: opacity 300ms cubic-bezier(.25, .1, .25, 1); }

@keyframes AIRevealBand {
  from { mask-position: 116.3% 0, calc(116.3% + 150%) 0; }
  to   { mask-position: -16.3% 0, calc(-16.3% + 150%) 0; }
}
@keyframes AIRevealLight {
  0%     { background-position: 116.3% 0; opacity: 0.15; }
  99.99% { opacity: 0.15; }
  100%   { background-position: -16.3% 0; opacity: 0; }
}
```

> Safari 용 `-webkit-mask` 표기는 `src/css/loading.css` 에 함께 있습니다.

- 모션 줄이기 설정에서는 띠 · 빛 · 페이드 없이 바로 바뀝니다.

---

## 5. 파일

| 파일 | 내용 |
|---|---|
| `src/css/motion.css` | **핵심**: 모션 값(변수) 전부 |
| `src/css/loading.css` | **핵심 1 · 2장**: 도트 구름 · 로딩 문구 보호영역 · 문구 빛 |
| `../src/components/DynamicLoading/` | **핵심 3장**: 하단 버튼 로딩 아이콘 — 무신사 다이나믹 로딩 공통 컴포넌트 (`dynamic-loading.css` 하나 · 사용법 `README.md`) |
| `src/js/index.js` | **핵심 2 · 4장**: 진행률에 따른 문구 3단계 · % 표시 (빛 지나감 문구 `data-text` 도 함께) · 완료 처리(클래스 전환) · 다시 재생 |
| `src/css/loading.css` ③ | **핵심 4장**: 완료 이미지 사선 띠 · AI 컬러 빛 · 로딩 효과 페이드아웃 |
| `../src/components/IconAILoading/` | AI 아이콘 반복 — 공통 컴포넌트 (`img-css/` CSS 키프레임 · 이 화면이 씀 / `lottie/` 같은 모션의 로티) |
| `src/css/layout.css` | 화면 배치 (모션 없음): 바텀시트 · 이미지 영역 · 버튼 |

---

## 6. 프로토타입 전용 (전달 대상 아님)

- 바텀시트 뒤 어두운 바탕, 시트 제목 · 코디 정보는 목업 이미지
- 진행률을 시간(10초)으로 올리는 것 (실서비스는 실제 생성 진행률)
- 완료 후 하단 버튼 '다시 재생' (누르면 처음부터) · 인덱스 옵션 카드 [로딩 완료] · [다시 재생] (`src/js/options.js`) · 완성 이미지(`createImg.webp`)는 목업

---

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
