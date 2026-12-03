# Intro B · 행운권 이벤트 소개 — 인터랙션 가이드

> 개발 전달용 인터랙션 가이드입니다. 값은 MDS 모션 토큰(`../src/common/mds-motion.css`) 기준입니다.
> 화면 스타일은 `src/style.css`, 앱바 스크롤 처리는 `src/script.js` 에 그대로 들어 있습니다.

- 프로토타입: `intro/index.html`
- Figma:
- Jira:
- 수정일: 2026-12-03

## 전달 범위

| 항목 | 처리 |
|---|---|
| 이미지 카드 부유 | **코드로 처리** (CSS 애니메이션, 아래 1) |
| 당첨 메시지 교차 | **코드로 처리** (CSS 애니메이션, 아래 2) |
| 앱바 배경 | **코드로 처리** (스크롤 위치 + CSS 전환, 아래 3) |

---

## 이 화면의 핵심 인터랙션 — 이것만 구현

1. **이미지 카드 부유** — 4.5s · 5s · 7s 세 겹 · ease-in-out (MDS 외) · 무한 반복 (1)
2. **당첨 메시지 교차** — 2s 노출 · 0.3s 페이드인아웃 · `mds.motion.ease` · 무한 반복 (2)
3. **앱바 배경** — 52px 이상 스크롤 시 · 0.3s · `mds.motion.ease` (3)

- 이징은 MDS 모션 토큰 이름입니다. 개발 쪽 같은 이름의 토큰을 쓰면 됩니다. ease-in-out 은 CSS 기본 곡선이라 MDS 토큰이 아닙니다 (`mds.motion.power1.easeInOut` 과 다름).
- 세부 수치는 본문에만 있습니다. 위 목록은 범위와 시간 · 이징만 요약합니다.
- 그 외 파일(공통 `../src/common/` 의 폰 프레임 · 상태바 · 페이지 로딩 · 옵션 · 폰 동기화, 앱바 · 정보 · 버튼 목업 이미지)은 **프로토타입 확인용**입니다. 옮기지 않습니다.
- **실서비스로 바꿀 값**: 없음 (카드 이미지 · 메시지 문구는 실서비스 데이터로)
- 동작 줄이기(`prefers-reduced-motion: reduce`) 설정이면 1 · 2 반복 모션을 멈춥니다 (메시지는 첫 번째만 보임).

---

## Intro B

### 1. 이미지 카드 부유

| 항목 | 값 |
|---|---|
| 대상 | `.img_wrap` 안 이미지 카드 (327×327, 모서리 24) |
| 트리거 | 화면 진입 (화면이 보인 뒤 시작) · 무한 반복 |
| 구조 | 세 겹이 따로 움직임: `.img_float`(위아래) > `.rotate_x`(X축) > `.rotate_y`(Y축) > `.img_card`(이미지 면) |
| 위아래 이동 | translateY `-4px ↔ 4px` · 4.5s |
| X축 기울기 | rotateX `-4° ↔ 4°` · 5s |
| Y축 기울기 | rotateY `-6° ↔ 6°` · 7s |
| 원근 | `.img_wrap` perspective 800px |
| 이징 | ease-in-out (MDS 외) |

세 겹의 주기(4.5 · 5 · 7s)가 달라 같은 모양이 반복되지 않습니다. 이미지 면은 모션 층과 분리해 둥근 모서리가 3D 회전 중에도 깨지지 않게 합니다.

```css
.img_wrap { perspective: 800px; }
.img_float { transform-style: preserve-3d; animation: floatVertical 4.5s ease-in-out infinite; }
.img_wrap .rotate_x, .img_wrap .rotate_y { transform-style: preserve-3d; }
.img_wrap .rotate_x { animation: floatX 5s ease-in-out infinite; }
.img_wrap .rotate_y { animation: floatY 7s ease-in-out infinite; }

@keyframes floatVertical { 0%, 100% { transform: translateY(-4px); } 50% { transform: translateY(4px); } }
@keyframes floatX { 0%, 100% { transform: rotateX(-4deg); } 50% { transform: rotateX(4deg); } }
@keyframes floatY { 0%, 100% { transform: rotateY(-6deg); } 50% { transform: rotateY(6deg); } }
```

### 2. 당첨 메시지 교차

| 항목 | 값 |
|---|---|
| 대상 | `.msg` 2장 (높이 42, 같은 자리에 겹침) |
| 트리거 | 화면 진입 (화면이 보인 뒤 시작) · 무한 반복 |
| 순서 | 1번 2s 노출 → 0.3s 동안 1번 페이드아웃 · 2번 페이드인 → 2번 2s 노출 → 0.3s 교차 → 처음으로 |
| 한 바퀴 | 4.6s (2 + 0.3 + 2 + 0.3) |
| 이징 | `mds.motion.ease` |

```css
.msg { position: absolute; inset: 0; animation: fadeMessage 4.6s ease infinite; }
.msg:nth-child(2) { animation-name: fadeMessageNext; opacity: 0; }

/* 2s / 4.6s = 43.478%, 2.3s / 4.6s = 50% */
@keyframes fadeMessage {
  0%, 43.47826087% { opacity: 1; }
  50%, 93.47826087% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes fadeMessageNext {
  0%, 43.47826087% { opacity: 0; }
  50%, 93.47826087% { opacity: 1; }
  100% { opacity: 0; }
}
```

### 3. 앱바 배경

| 항목 | 값 |
|---|---|
| 대상 | `.AppBar` (높이 52, 상태바 영역까지 덮음) |
| 트리거 | 스크롤 위치 52px 이상 → `is-scrolled` 추가, 미만 → 제거 |
| 처음 | 배경 투명 (헤더 블러 배경이 앱바 뒤까지 보임) |
| 스크롤 후 | 배경 검정 80% + backdrop-filter blur 20px |
| 전환 | background-color 0.3s · `mds.motion.ease` |

```js
const SCROLL_THRESHOLD = 52; // 앱바 높이
scrollArea.addEventListener('scroll', () => {
  appBar.classList.toggle('is-scrolled', scrollArea.scrollTop >= SCROLL_THRESHOLD);
}, { passive: true });
```

```css
.AppBar { background: transparent; transition: background-color .3s ease; }
.AppBar.is-scrolled { background: rgba(0, 0, 0, .8); backdrop-filter: blur(20px); }
```
