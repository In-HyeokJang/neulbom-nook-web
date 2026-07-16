---
version: alpha
name: Nook-design-system
description: '가정에서 화분을 키우는 일반 소비자를 위한 스마트 화분 모니터링 PWA. 흰 카드 + 연회색 페이지 배경 위에 브랜드 그린(#22c55e)을 유일한 강조색으로 쓰는 밝고 차분한 시스템. 다크 탭바(#1c1c1e)가 모바일 하단을 잡아주고, 데스크톱에서는 같은 톤의 좌측 사이드바로 전환된다. 타이포는 Pretendard Variable 기반의 작은 본문(13~15px)으로 정보 밀도를 높이되, 수치 나열이 아니라 "지금 괜찮은가"를 읽히게 하는 것이 목표. 아이콘은 SVG 라인 세트(Icon 컴포넌트)만 쓰고 이모지는 금지. 센서 5종은 각자의 고정색을 가지며, 이 색만이 코드에서 인라인으로 허용되는 동적 값이다.'

colors:
  # 브랜드 / 강조 — 강조색은 그린 하나뿐. 장식용으로 쓰지 말 것.
  brand: '#22c55e'
  brand-dark: '#15803d' # hover
  brand-pressed: '#14532d' # pressed
  brand-light: '#dcfce7' # 연배경
  brand-xlight: '#f0fdf4' # 페이지 톤 배경
  on-brand: '#ffffff'
  # 표면
  page-bg: '#f8f9fa'
  surface: '#ffffff'
  surface2: '#f7fef9'
  tabbar: '#1c1c1e' # 모바일 탭바 / 데스크톱 사이드바 / body 배경
  # 텍스트
  ink: '#111827'
  ink-sub: '#6b7280'
  ink-hint: '#9ca3af'
  # 경계
  hairline: '#e5e7eb'
  hairline-strong: '#d1d5db'
  border-green: '#bbf7d0'
  border-focus: '#22c55e'
  # 시맨틱
  success: '#22c55e'
  danger: '#ef4444'
  error-bg: '#fee2e2'
  warning: '#f59e0b'
  warning-bg: '#fef3c7'
  warning-border: '#fed7aa'
  warning-text: '#92400e'
  info: '#2563eb'

# 센서 5종 고정색 — 데이터 기반 값이라 인라인 style 허용 대상.
chart:
  temp: '#ef4444'
  humidity: '#3b82f6'
  soil: '#22c55e'
  light: '#f59e0b'
  co2: '#8b5cf6'

typography:
  fontFamily: "'Pretendard Variable', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
  base:
    fontSize: 15px
    lineHeight: 1.5
  # 실제 코드에서 쓰이는 빈도순 스케일. 신규 화면은 이 안에서 고를 것.
  display: # NotFound 404 등 대형 숫자
    fontSize: 52px
    fontWeight: 700
  title:
    fontSize: 20px
    fontWeight: 700
  section:
    fontSize: 17px
    fontWeight: 600
  body:
    fontSize: 15px
    fontWeight: 400
  body-sm:
    fontSize: 14px
    fontWeight: 400
  label: # 가장 많이 쓰이는 크기
    fontSize: 13px
    fontWeight: 500
  caption:
    fontSize: 12px
    fontWeight: 400
  micro: # 배지·단위 표기
    fontSize: 11px
    fontWeight: 500

rounded:
  btn: 10px # --radius-btn (0.625rem)
  card: 14px # --radius-card (0.875rem)
  lg: 16px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px

elevation:
  flat: 'none' # 기본 카드는 그림자 없이 hairline 경계로 분리
  raised: '0 1px 3px rgba(0, 0, 0, 0.2)'
  overlay: '0 4px 16px rgba(0, 0, 0, 0.2)' # Toast
  modal: '0 8px 32px rgba(0, 0, 0, 0.24)' # PWA 설치 프롬프트
  focus-brand: '0 0 0 3px rgba(34, 197, 94, 0.12)'
  focus-danger: '0 0 0 3px rgba(239, 68, 68, 0.1)'

breakpoints:
  mobile: '~767px'
  tablet: '768px~1023px'
  desktop: '1024px~'
---

# Nook Design System

> 이 문서는 **실제 코드(`src/index.css` + 각 `*.module.css`)에서 추출한 현재 상태**다.
> 이상적인 목표가 아니라 지금 화면에 그려지는 값이다. 코드를 바꾸면 이 문서도 같이 바꾼다.
> 규칙의 정본은 `CLAUDE.md` 4장이고, 이 문서는 그 값 부분을 상세화한 것이다.

## Overview

Nook은 스마트팜 관제 도구처럼 보이면 안 된다. 타겟은 몬스테라 한 그루를 처음 들인 27세 직장인
(`CLAUDE.md` 1-1장 페르소나)이고, 화면의 목적은 센서값 나열이 아니라 **"지금 얘 괜찮아?"에 한 문장으로
답하는 것**이다. 그래서 시스템 전체가 밝고 조용하다. 색으로 놀라게 하는 곳은 이상 상황뿐이다.

시각적 뼈대는 세 층이다. 연회색 페이지 배경(`#f8f9fa`) 위에 흰 카드(`#ffffff`)가 hairline
경계(`#e5e7eb`)로 얹히고, 다크 셸(`#1c1c1e`)이 모바일에서는 하단 탭바로 데스크톱에서는 좌측
사이드바로 나타난다. 강조색은 브랜드 그린 하나뿐이다.

## Colors

### 강조

브랜드 그린 `#22c55e` 는 **유일한 강조색**이다. 주요 CTA, 활성 탭, 포커스 링, 정상 상태에만 쓴다.
장식으로 뿌리지 말 것 — 그린이 여기저기 있으면 "정상"이라는 신호가 죽는다.
hover는 `#15803d`, pressed는 `#14532d`.

### 표면

| 역할            | 색        |
| --------------- | --------- |
| 페이지 배경     | `#f8f9fa` |
| 카드/입력 표면  | `#ffffff` |
| 톤 배경(그린기) | `#f0fdf4` |
| 셸(탭바/사이드) | `#1c1c1e` |

### 텍스트

주 `#111827` / 보조 `#6b7280` / 힌트 `#9ca3af`. 3단계 밖으로 나가지 말 것.

### 시맨틱

정상 `#22c55e` · 주의 `#f59e0b` · 위험 `#ef4444` · 정보 `#2563eb`.
경고는 배경 `#fef3c7` + 테두리 `#fed7aa` + 텍스트 `#92400e` 세트로 쓴다.

### 센서 5종 고정색

온도 `#ef4444` · 습도 `#3b82f6` · 토양 `#22c55e` · 조도 `#f59e0b` · CO₂ `#8b5cf6`.
**이 색과 `ALERT_COLOR[type]` 만이 인라인 style이 허용되는 동적 값이다** (데이터에서 나오는 값이라
CSS 클래스로 고정할 수 없음). 그 외 상태는 전부 variant 클래스로 처리한다.

## Typography

Pretendard Variable 기반, 본문 15px/1.5. 한글 가독성 때문에 Pretendard가 1순위고 Inter는 라틴 폴백이다.

본문이 13~15px로 작은 편인데 의도된 것이다 — 모바일 한 화면에 기기 상태를 다 담기 위해서다.
다만 **11px 미만은 쓰지 말 것**. 실사용자 연령대를 감안하면 이미 하한이다.

굵기는 400(본문) / 500(라벨) / 600(섹션 제목) / 700(타이틀·큰 버튼)만 쓴다.

## Layout

### 셸

```
모바일   (~767px)  : 하단 다크 탭바, 1열
태블릿   (768~1023): 좌측 사이드바 208px + 콘텐츠 max 760px
데스크톱 (1024px~) : 좌측 사이드바 236px + 콘텐츠 max 1040px
```

### 반응형 분기 원칙 (엄수)

**JS로 브레이크포인트를 판별하지 않는다.** `useBreakpoint` 훅은 2026-07-16에 삭제했고 다시 만들지
않는다. 요소를 **둘 다 렌더하고 CSS `display` 미디어쿼리로 전환**한다 — `AppLayout`이 표준 예시다.
미디어쿼리는 모바일 퍼스트 `min-width: 768px` / `min-width: 1024px` 두 개만 쓴다.

### 여백

페이지 헤더 상단 여백은 모바일 `56px`(노치 대응) / 태블릿+ `28px`.

## Elevation & Depth

기본 카드는 **그림자가 없다.** hairline 경계로만 분리한다 — 밝은 배경에서 그림자를 겹치면 지저분해진다.
그림자는 실제로 떠 있는 것에만 쓴다: Toast(`0 4px 16px`), PWA 설치 프롬프트(`0 8px 32px`).
포커스는 그림자가 아니라 3px 링(`0 0 0 3px rgba(34,197,94,0.12)`)이다.

## Shapes

버튼 `10px` / 카드 `14px` / 큰 패널 `16px` / 아바타·배지 `9999px`.
CSS 변수 `--radius-btn`(0.625rem), `--radius-card`(0.875rem)가 있으니 신규 코드는 변수를 쓴다.

> 현재 코드에는 4/5/6/8/9/10/12/13/14/16/20px 이 섞여 있다(Known Gaps 참조). 신규 작업에서 늘리지 말 것.

## Components

### Button

variant × size 조합. `Button.module.css`가 정본.

| variant   | 배경   | 텍스트    | 테두리          |
| --------- | ------ | --------- | --------------- |
| primary   | 브랜드 | `#fff`    | 없음            |
| secondary | `#fff` | `#111`    | 1.5px `#e5e7eb` |
| ghost     | 투명   | `#666`    | 없음            |
| danger    | 투명   | `#ef4444` | 1.5px `#fecaca` |

| size | font | padding   | radius | min-height |
| ---- | ---- | --------- | ------ | ---------- |
| sm   | 13px | 8px 16px  | 10px   | 36px       |
| md   | 14px | 10px 20px | 12px   | 44px       |
| lg   | 15px | 14px 24px | 14px   | 52px       |

disabled는 `opacity: 0.45`. 전환은 `opacity 150ms, transform 100ms`.

### Icon

`@/components/ui/Icon` 의 `<Icon name="..." />` 만 사용. `currentColor`를 상속하므로 색은 부모에서 준다.
새 아이콘은 `Icon.tsx`의 `PATHS`에 추가 후 `IconName`에 등록.

### Card

흰 표면 + `14px` radius + hairline 경계 + 그림자 없음. 공용 `Card` 컴포넌트는 삭제됐다 —
각 페이지의 `*.module.css`에서 직접 정의한다.

## Do's and Don'ts

### Do

- 스타일은 컴포넌트 옆 `*.module.css` + `className={s.x}`.
- 반응형은 CSS 미디어쿼리로. 요소는 둘 다 렌더하고 `display`로 전환.
- 상태는 variant 클래스(`active`/`offline`/`selected`/`on` 등)로.
- 아이콘은 `Icon` 컴포넌트(SVG)만.
- 색·radius는 `src/index.css`의 CSS 변수로.
- 카피는 "이서연(초보 식집사)이 이해할 수 있는가"를 최소 기준으로.

### Don't

- **인라인 `style={{}}` 금지.** 예외는 센서색·`ALERT_COLOR` 같은 데이터 기반 동적값뿐.
- **이모지 금지** (🌱💧⚠️). OS마다 렌더링이 달라 데모·IR 품질을 해친다.
- **JS 브레이크포인트 판별 금지.** `useBreakpoint`를 되살리지 말 것.
- 강조 그린을 장식으로 쓰지 말 것.
- 기본 카드에 그림자 넣지 말 것.
- "작물", "재배", "수확", "펌웨어", "Device Key" 같은 농업/개발자 용어를 소비자 화면에 쓰지 말 것.
- 11px 미만 텍스트 금지.
- 호버/포커스를 JS 이벤트로 처리하지 말 것 — `:hover`/`:focus`로.

## Responsive Behavior

### 터치 타겟

버튼 `min-height`는 sm 36 / md 44 / lg 52px. **주요 액션은 md 이상**을 쓴다 (44px = iOS 권장 최소치).
탭바 항목도 44px 이상을 유지한다.

### 접기 전략

- 모바일: 1열. 사이드 컬럼은 본문 아래로 내려온다.
- 태블릿+: 2열 그리드. 데스크톱에서 최대 1040px 중앙 정렬.
- 콘텐츠 토글(예: Home 인사말 "Nook" ↔ "안녕하세요")은 두 요소 렌더 + `display` 전환.

## Agent Prompt Guide

이 문서를 쓰는 에이전트에게:

1. 새 화면은 **처음부터** `*.module.css`로 작성한다. 인라인으로 만들고 나중에 옮기지 않는다.
2. 색은 위 팔레트 밖으로 나가지 않는다. 새 색이 필요하다고 느끼면 대부분 기존 시맨틱 색으로 충분하다.
3. radius/font-size는 위 스케일에서 고른다. 새 값을 추가하지 않는다.
4. 배치 작업 후 `npx tsc --noEmit` + `npm run lint` + `npm run build` 3종을 통과시킨 뒤 `dev`에 커밋한다.
   **push는 타스님이 직접 한다.**
5. 시각 검증은 playwright `channel:'msedge'` + `localStorage` 토큰 주입 +
   `page.route('**/api/v1/**')` 목킹으로 nook-api 없이 가능하다.

## Known Gaps

현재 코드와 이 문서 사이의 알려진 불일치. 정리 대상이지 따라할 대상이 아니다.

1. **`CLAUDE.md` 4장이 "Databricks 스타일"(primary `#2563EB`, 텍스트 `#0F172A`, 배경 `#F8FAFC`)로
   적혀 있으나 실제 코드는 브랜드 그린 시스템이다.** 이 문서가 코드 기준이며, CLAUDE.md 색상표는
   현행화가 필요하다.
2. **`src/index.css` `@theme`에 중복 키 5개** — `--color-surface`, `--color-text`, `--color-text-sub`,
   `--color-text-hint`, `--color-border`가 두 번씩 선언돼 있다. 나중 선언이 이기므로 앞 블록
   (`#111111`/`#666666`/`#999999`)은 죽은 값이다. 실제 적용값은 `#111827`/`#6b7280`/`#9ca3af`.
3. **radius 값이 12종, font-size가 12종으로 흩어져 있다.** 토큰(`--radius-btn`/`--radius-card`)이
   있는데도 하드코딩이 많다.
4. **`src/App.css`는 import되지 않는 죽은 파일**이다. 정의되지 않은 `--shadow`/`--social-bg`를
   참조하고 Vite 템플릿 잔재로 보인다.
5. Tailwind v4가 스택에 있으나 실제 스타일링은 CSS Modules로 하고 있다. `@theme` 토큰 정의 용도로만
   쓰이는 상태.
