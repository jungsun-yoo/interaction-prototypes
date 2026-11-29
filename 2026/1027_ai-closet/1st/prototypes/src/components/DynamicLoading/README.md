# 무신사 다이나믹 로딩 (DynamicLoading)

원형 로딩 인디케이터입니다. 원이 돌면서 **호의 길이가 16% → 85% → 16%로 늘었다 줄며** 나아갑니다.
호 길이가 고정된 일반 스피너와 달리 길이가 계속 변해서 '다이나믹 로딩'이라고 부릅니다.
버튼 안 · 화면 가운데 등 어디에나 쓸 수 있습니다.

## 파일

| 파일 | 내용 |
|---|---|
| `dynamic-loading.css` | 이 파일 하나만 가져가면 동작합니다. 값은 모두 이 파일 안 기본값입니다. |

## 배경에 따라 두 가지

| 배경 | 클래스 | 바 | 트랙 (바 뒤 옅은 원) |
|---|---|---|---|
| 검정(어두운) 배경 | `dynamicLoading` | 흰색 `#FFFFFF` | 흰색 20% |
| 흰(밝은) 배경 | `dynamicLoading is-light` | 검정 `#000000` | gray400 `#CCCCCC` |

## 마크업

```html
<span class="dynamicLoading" aria-hidden="true">   <!-- 흰 배경: class="dynamicLoading is-light" -->
  <span class="dynamicLoadingIcon">
    <svg class="dynamicLoadingSpinner" focusable="false">
      <circle class="dynamicLoadingBg" cx="50%" cy="50%" fill="none"></circle>
      <circle class="dynamicLoadingArc" cx="50%" cy="50%" pathLength="100" fill="none" stroke-dasharray="16 84"></circle>
    </svg>
  </span>
</span>
```

## 모션 값

| 항목 | 값 | 변수 (덮어쓰기) |
|---|---|---|
| 크기 · 선 두께 | 12px · 2px | `--loading-size` · `--loading-thickness` |
| 회전 | 0 → 360°, **1.4s linear 무한** | `--loading-duration` |
| 호 길이 | 16 → 85(47%) → 85 유지(52%) → 16, 끝에서 한 바퀴만큼 앞으로. 1.4s 무한, 구간 이징 `cubic-bezier(.4, 0, .2, 1)` (MDS 외) | `--loading-duration` |
| 색 | 위 표 | `--loading-color` · `--loading-track` |

- 회전과 호 길이는 같은 주기(1.4s)로 함께 돕니다.
- 모션 줄이기 설정에서는 멈춥니다.
- 값을 바꿀 땐 이 파일을 고치지 말고 쓰는 곳에서 덮어씁니다. 예) `.MyButton .dynamicLoading { --loading-size: 16px; }`

## 쓰는 곳 (AI 옷장)

- 이미지 분석 로딩(섬네일) · 이미지 생성 로딩 — 검정 하단 버튼 안, 검정 배경용

---

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
