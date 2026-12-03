# Event A타입 · 스크래치 — 인터랙션 가이드

> 개발 전달용 인터랙션 가이드입니다. 값은 MDS 모션 토큰(`../src/common/mds-motion.css`) 기준입니다.
> 이 폴더(`event/`)에는 A타입(스크래치)과 B타입(카드 선택)이 같이 있어 파일 이름 앞에 `Event_A_` 를 붙였습니다. 결과 화면 코드는 A·B 공통입니다.

- 프로토타입: `event/Event_A.html`
- Figma:
- Jira:
- 수정일: 2026-12-03

## 파일 구성

| 파일 | 역할 |
|---|---|
| `Event_A.html` | 화면 마크업 (스크래치 카드 · 당첨 · 낙첨 결과 · 하단 플로팅) |
| `src/css/type-a.css` | 스크래치 카드 디자인 · 부유 모션 |
| `src/css/result.css` | 결과 화면 (A·B 공통) |
| `src/css/layout.css` | 앱바 · 하단 플로팅 위치 (A·B 공통) |
| `src/js/type-a.js` | 긁기 · 카드 퇴장 |
| `src/js/result.js` | 결과 분기 · 결과 등장 모션 (A·B 공통) |
| `src/js/amount-counter.js` | 당첨금 롤링 |
| `src/js/mds-motion.js` | MDS 이징 · 스프링 토큰을 JS 애니메이션에서 쓰기 |
| `src/lottie/lucky_win.json` · `lucky_lose.json` | 당첨 · 낙첨 로티 |
| `src/js/proto-restart.js`, `src/img/dummy/` | **프로토타입 확인용** (옵션 바꾸면 다시 시작 · 앱바 · 버튼 목업 이미지) |

## 전달 범위

| 항목 | 처리 |
|---|---|
| 스크래치 카드 부유 · 긁기 · 카드 퇴장 | **코드로 처리** (아래 1 ~ 3) |
| 결과 로티 (당첨 · 낙첨) | **로티 제공** (`src/lottie/`) + 위치 이동은 코드 (아래 4 · 5) |
| 당첨금 롤링 · 하단 플로팅 등장 | **코드로 처리** (아래 4 · 6) |

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **스크래치 카드 부유** — 5s · 7s 두 겹 + 빛 반사 · ease-in-out (MDS 외) · 무한 반복 (1)
2. **긁기** — 50% 이상 긁고 떼면 결과로 (2)
3. **카드 퇴장** — 카드 뒤집기 0.3s · `mds.motion.power2.easeIn`, 글로우 · 안내 문구 0.2s · `mds.motion.ease` (3)
4. **결과 · 당첨** — 로티 이동 1s, 문구 · 금액 0.4s 뒤 페이드인, 당첨금 롤링, 2s 뒤 하단 플로팅 (4)
5. **결과 · 낙첨** — 로티 이동 1s · `mds.motion.power3.easeOut`, 문구 0.6s 뒤, 1.5s 뒤 혜택 목록 (5)

- 이징 · 스프링은 MDS 모션 토큰 이름입니다. 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. ease-in-out 은 CSS 기본 곡선이라 MDS 토큰이 아닙니다.
- 세부 수치는 본문에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(공통 `../src/common/` 의 폰 프레임 · 상태바 · 페이지 로딩 · 옵션 · 폰 동기화, `proto-restart.js`, `src/img/dummy/` 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 결과 분기(`result.js` `readSelectedState` — 프로토타입은 인덱스 옵션 '결과 상태'), 상금(`REWARD_AMOUNT` 3,000), 혜택 목록(`SAMPLE_MISSIONS`).

---

## Event A

### 1. 스크래치 카드 부유

| 항목 | 값 |
|---|---|
| 대상 | `.scratch_inner` (240×240, 모서리 12) |
| 트리거 | 긁을 준비가 되면(`is-ready`) · 무한 반복. 누르는 동안은 멈춤 |
| 확대 | 준비되면 scale `1 → 1.07` · 0.2s · `mds.motion.ease` |
| X축 기울기 | `.rotate_x` rotateX `-6° ↔ 6°` · 5s |
| Y축 기울기 | `.rotate_y` rotateY `-8° ↔ 8°` · 7s |
| 빛 반사 | `.shine-x` 가로 `-30 ↔ 30px` · 7s, `.shine-y` 세로 `-30 ↔ 30px` · 5s (흰 원형 그라디언트, screen 합성) |
| 원근 | `.scratch_container` perspective 800px |
| 이징 | ease-in-out (MDS 외) |

Intro B 이미지 카드(327)보다 카드가 작아(240) 기울기 각도를 2°씩 크게 두었습니다. 빛 반사 주기는 기울기와 엇갈리게 짝지었습니다 (가로 7s ↔ X축 5s, 세로 5s ↔ Y축 7s).

```css
.scratch_container { perspective: 800px; }
.scratch_inner { transition: transform .2s var(--mds-motion-ease); }
.scratch_inner.is-ready { transform: scale(1.07); }
.scratch_inner.is-ready .rotate_x { animation: floatX 5s ease-in-out infinite; }
.scratch_inner.is-ready .rotate_y { animation: floatY 7s ease-in-out infinite; }
.scratch_inner.is-ready .shine-x { animation: shineX 7s ease-in-out infinite; }
.scratch_inner.is-ready .shine-y { animation: shineY 5s ease-in-out infinite; }

@keyframes floatX { 0%, 100% { transform: rotateX(-6deg); } 50% { transform: rotateX(6deg); } }
@keyframes floatY { 0%, 100% { transform: rotateY(-8deg); } 50% { transform: rotateY(8deg); } }
@keyframes shineX { 0%, 100% { transform: translateX(-30px); } 50% { transform: translateX(30px); } }
@keyframes shineY { 0%, 100% { transform: translateY(-30px); } 50% { transform: translateY(30px); } }
```

### 2. 긁기

| 항목 | 값 |
|---|---|
| 대상 | `#scratchCanvas` (커버 이미지 `scratch.png` 를 그린 캔버스, 아래에 `scratch_back`) |
| 트리거 | 카드를 누른 채 움직임 (pointer) |
| 브러시 | 반지름 40px 원 · 선 (`destination-out` 으로 지움) |
| 완료 | 손을 뗐을 때 지운 면적 50% 이상 → 카드 퇴장(3) |
| 미완료 | 50% 미만이면 커버를 다시 그려 처음 상태로, 부유 모션 다시 시작 |
| 긁는 동안 | 부유 · 빛 반사 멈춤(`is-ready` 해제), 안내 문구 숨김 |

```js
const SCRATCH_RADIUS = 40;    // 브러시 반지름 (px)
const SCRATCH_THRESHOLD = 50; // 완료 기준 (%)
// pointerup 때 지운 픽셀 비율을 계산해 50% 이상이면 exitScratch(), 아니면 resetCanvas()
```

### 3. 카드 퇴장

| 항목 | 값 |
|---|---|
| 트리거 | 긁기 완료 |
| 카드 뒤집기 | `.scratch_container` perspective(800px) rotateX `0° → 90°` · 0.3s · `mds.motion.power2.easeIn` |
| 글로우 · 안내 문구 | `.back_glow` · `.description` opacity `1 → 0` · 0.2s · `mds.motion.ease` |
| 끝나면 | 카드 영역을 지우고 결과 화면 시작 (카드 중심 좌표를 넘김 → 4 당첨 로티 출발점) |

### 4. 결과 · 당첨

| 항목 | 값 |
|---|---|
| 로티 | `lucky_win.json` (1125×900, 60fps, 약 3s) · 375×300 으로 그려 375×100 자리 가운데 · 한 번 재생 |
| 로티 이동 | 카드 중심 → 디자인 위치 · 1s · 경로 키프레임(`AE_WIN_Y`, AE 에서 뽑은 튕김 곡선) · linear |
| 문구 · 금액 | 0.4s 뒤 opacity `0 → 1` · 0.3s · `mds.motion.ease` |
| 당첨금 롤링 | 0.4s 뒤 시작 · 자릿수별 롤링 1s (자리마다 0.1s 간격) · `mds.motion.ease` · 콤마 0.3s 뒤 0.2s 페이드인 · 너비 0.2s 뒤 0.4s + 2자리 넘는 자리당 0.2s |
| 안내 이미지 | 2s 뒤 opacity `0 → 1` · 0.3s · `mds.motion.ease` (미로그인일 때만 보임) |
| 하단 플로팅 버튼 | 2s 뒤 아래에서 위로 · 0.5s · `mds.motion.power3.easeOut`, 공유 버튼 0.2s 페이드인 |
| 툴팁 | 하단 플로팅이 끝난 뒤 scale `0.75 → 1` · `mds.motion.spring.elastic` + opacity 0.15s linear |
| 햅틱 (앱) | iOS success · Android default |

결과 문구는 '결과 상태'에 따라 바뀝니다.

| 결과 상태 | 설명 문구 | 안내 이미지 |
|---|---|---|
| 로그인 | 결제 시 현금처럼 사용할 수 있어요 | 없음 |
| 무머니 미가입자 | 결제시 현금처럼 사용할 수 있는 결제수단으로, 무신사머니 가입 후 사용할 수 있어요 | 없음 |
| 미로그인 | 결제 시 현금처럼 사용할 수 있어요 | 있음 |

### 5. 결과 · 낙첨

| 항목 | 값 |
|---|---|
| 로티 | `lucky_lose.json` (336×336, 60fps, 약 2s) · 112×112 로 그려 64×64 자리 가운데 · 한 번 재생 |
| 로티 이동 | 아래 60px → 디자인 위치 · 1s · `mds.motion.power3.easeOut` |
| 문구 | 0.6s 뒤 opacity `0 → 1` · 0.6s · `mds.motion.ease` |
| 혜택 목록 | 1.5s 뒤 제목 · 목록이 아래 120px → 제자리 + 페이드인 · 0.6s · `mds.motion.power3.easeOut` (구분선은 고정) |
| 하단 플로팅 버튼 | 1.5s 뒤 아래에서 위로 · 0.5s · `mds.motion.power3.easeOut` ('처음으로') |
| 햅틱 (앱) | iOS failure · Android default |

### 6. 하단 플로팅 위치

- 화면 아래 끝에 붙고, 아래 안전영역만큼 버튼 아래 여백을 둡니다.
- 등장 전에는 버튼 영역 높이만큼 아래로 내려가 있다가(공유 버튼 줄 64px 만 남김) 4 · 5 의 시점에 올라옵니다.
