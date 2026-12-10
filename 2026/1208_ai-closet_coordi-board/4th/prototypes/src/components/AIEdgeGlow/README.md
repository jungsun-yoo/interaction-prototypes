# AIEdgeGlow — 위 · 아래 가장자리 AI 글로우

지면(카드 · 보드 · 화면)의 위 · 아래 가장자리에 AI 색 원뿔 그라디언트가 천천히 돌고, 좌상단에 고정 블러 배경이 깔린다.
값 출처는 AI 옷장 26-1207 코디 조합 1st `glow.css` 이다. 4th 에서 모바일 · 너비 대응 구조로 정리했다.

| 파일 | 역할 |
|---|---|
| `ai-edge-glow.css` | 모양 · 회전 · 마스크 · 고정 배경 · 동작 줄이기 |
| `ai-edge-glow.js` | 지면 크기가 바뀔 때만 가로 늘이기 배율과 회전 상자 크기를 계산 (ResizeObserver) |

## 마크업

지면 요소(`position: relative`, `overflow` 는 자유) 안에 위 · 아래 각각 하나씩 둔다.

```html
<div class="ai-edge-glow" data-edge="top" aria-hidden="true">
  <div class="ai-edge-glow-loop"><div class="ai-edge-glow-spin"></div></div>
  <div class="ai-edge-glow-static"><div class="ai-edge-glow-static-blur"><div class="ai-edge-glow-static-shape"></div></div></div>
</div>
<div class="ai-edge-glow" data-edge="bottom" aria-hidden="true"> … 같은 구조 … </div>
```

- `data-edge="bottom"` 이면 위 글로우를 그대로 뒤집는다 (`scaleY(-1)`, 모서리 · 마스크 · 고정 배경 포함).
- 글로우 뒤에 오는 요소(칩 · 버튼 등)가 글로우 위에 그려진다. 컴포넌트가 `isolation: isolate` 로 안쪽 z-index 를 가둔다.

## 조절 값 (CSS 변수 — 컴포넌트나 조상에)

| 변수 | 기본 | 뜻 |
|---|---|---|
| `--ai-edge-glow-height` | 48px | 루프가 보이는 높이 (1st 시안 32px) |
| `--ai-edge-glow-opacity` | 0.5 | 글로우 전체 진하기 (루프 + 고정 배경) |
| `--ai-edge-glow-loop-opacity` | 0.5 | 루프만 진하기 |
| `--ai-edge-glow-duration` | 3s | 루프 한 바퀴 (linear · 무한) |
| `--ai-edge-glow-radius` | 12px | 지면 모서리 |
| `--ai-edge-glow-color-1` ~ `4` | #99ACFF · #E476FF · #659EFF · #E3BCFF | 원뿔 0° · 90° · 180° · 270° 색 |
| `--ai-edge-glow-fit` | stretch | `none` 이면 가로 늘이기 끔 |
| `--ai-edge-glow-ref-aspect` | 2.8583 | 가로 늘이기 기준 비율 (폰 캔버스 343 ÷ 글로우 상자 120) |

JS 가 요소에 직접 넣는 값(적지 않음): `--ai-edge-glow-stretch` · `--ai-edge-glow-spin-size`.

## 너비 대응 · 모바일 대응 — 이렇게 만든 이유

1. **회전은 transform** — 원뿔 그라디언트를 큰 정사각형에 한 번 그리고 `transform: rotate` 로 돌린다.
   - 이전에는 `@property` 각도 변수를 애니메이션했다. iPhone 사파리에서 다시 그려지지 않아 멈춰 보였다.
   - 각도 변수 방식은 매 프레임 그라디언트를 다시 칠한다(CPU). transform 은 GPU 가 돌리기만 한다.
2. **가로 늘이기** — 원뿔은 가운데에서 각도로 색을 나눈다. 지면이 넓을수록 양 끝에는 색이 고이고 가운데만 빨리 지나간다.
   - 그래서 지면이 기준 비율보다 가로로 긴 만큼만 회전하는 원뿔을 `scaleX` 로 늘인다.
   - `scaleX` 를 `rotate` 바깥(앞)에 둔다. 이렇게 하면 원이 타원이 되어 넓은 지면에서도 폰과 같은 색 흐름이 된다.
   - 폰 캔버스(375)는 1.09배라 거의 그대로다. 1200px 지면은 3.5배로 늘어난다.
3. **회전 상자 크기는 꼭 맞게** — 정사각형 한 변 = 늘이기 전 상자의 대각선 + 4px.
   - 돌아도 빈 모서리가 생기지 않는다.
   - 늘일 때는 지면이 아무리 넓어도 약 368px 로 작게 유지된다. 그래서 GPU 메모리가 늘지 않는다.
4. **계산은 크기가 바뀔 때만** — ResizeObserver 로 지면 크기가 바뀔 때만 다시 계산한다. 브라우저 너비를 끄는 동안에도 따라간다.
   - 숨겨져 있다가 보일 때도 자동으로 계산한다.
   - CSS 값(`--ai-edge-glow-fit` · `ref-aspect`)만 바꿨다면 `AIEdgeGlow.refresh()` 를 부른다.
5. **JS 가 없을 때** — 늘이기 없이 `100cqw + 100cqh` 크기로 돈다. 상자 대각선보다 커서 빈 모서리는 없다.
6. **고정 배경은 시안 그대로** — 좌상단 360 × 48 사다리꼴 블러 (원본 SVG 를 CSS 로 옮김, iOS 사파리 SVG 블러 미지원). 지면 너비가 바뀌어도 크기 · 자리가 그대로다.
7. **동작 줄이기** — `prefers-reduced-motion: reduce` 면 루프 회전만 멈춘다. 색은 그대로 보인다.

## JS

```js
AIEdgeGlow.init(scopeOrElement) // 나중에 추가된 .ai-edge-glow 붙이기 (처음 있던 것은 자동)
AIEdgeGlow.refresh()            // CSS 값만 바꿨을 때 다시 계산
```

## 이 프로토타입에서 붙인 방법 (컴포넌트 밖, 옮기지 않음)

- `codi-canvas/src/css/topglow.css` — 캔버스 값(높이 48px · 진하기 0.5 · 루프 진하기 0.5 · 3s · 모서리 12)을 컴포넌트 변수로 넘긴다 (값은 `codi-canvas/src/css/motion.css --codi-canvas-glow-*`).
- 캔버스에서는 분석 중엔 숨기고, 로딩 완료 때 300ms 페이드인한다 (`codi-canvas/interaction-guide.md` 2-3).
