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
  # 실제 코드에서 쓰이는 스케일. 신규 화면은 이 안에서 고르고, CSS는 값이 아니라
  # 토큰(var(--text-*))을 참조한다. 정의는 src/index.css @theme (rem 기반 — 어르신 글씨확대 대응,
  # "전체 키우기"는 토큰 값만 수정). 2026-07-20 전 module.css를 토큰으로 수렴함.
  display: # NotFound 404 등 대형 숫자
    token: --text-display
    fontSize: 52px
    fontWeight: 700
  hero: # 홈 인사말 / 인증 강조 헤딩
    token: --text-hero
    fontSize: 22px
    fontWeight: 700
  title:
    token: --text-title
    fontSize: 20px
    fontWeight: 700
  wordmark: # 데스크톱 사이드바 Nook 워드마크
    token: --text-wordmark
    fontSize: 19px
    fontWeight: 700
  section:
    token: --text-section
    fontSize: 17px
    fontWeight: 600
  subhead: # 카드 소제목
    token: --text-subhead
    fontSize: 16px
    fontWeight: 600
  body:
    token: --text-body
    fontSize: 15px
    fontWeight: 400
  body-sm:
    token: --text-body-sm
    fontSize: 14px
    fontWeight: 400
  label: # 가장 많이 쓰이는 크기
    token: --text-label
    fontSize: 13px
    fontWeight: 500
  caption: # 캡션 · 탭바 네비
    token: --text-caption
    fontSize: 12px
    fontWeight: 400
  micro: # 배지·단위 표기 (하한)
    token: --text-micro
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

# 미디어쿼리는 모드 전환(탭바↔사이드바, 스택↔스플릿)에만 쓴다.
# 크기·여백은 브레이크포인트로 계단식 점프시키지 말고 clamp()로 연속적으로 변화시킬 것.
breakpoints:
  mobile: '~767px'
  tablet: '768px~1023px'
  desktop: '1024px~'
fluid:
  page-gutter: 'clamp(16px, 3vw, 32px)'
  sidebar: 'clamp(208px, 17vw, 260px)'
  content-max: '1280px'
  grid: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))'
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

### 가독성 하한 (엄수 — 실사용자에 5·60대 어르신 포함, CLAUDE.md 페르소나 4)

- **11px 미만 절대 금지.** 2026-07-17에 전 화면 9~10px을 11px+로 올렸다(탭바·센서·배지 등 12곳).
- **매 화면에서 읽는 것(탭바 네비, 센서 라벨)은 12px 이상.** 탭바 라벨 = 12px가 기준.
- 저대비 회색(`#bbb`/`#888` 위 연회색)을 부가 텍스트에 남용하지 말 것 — 어르신에게 안 보인다.
  힌트 텍스트도 `#9ca3af`(ink-hint) 아래로 흐려지지 않게.
- recharts 축 눈금도 예외 아님 — 11px.

굵기는 400(본문) / 500(라벨) / 600(섹션 제목) / 700(타이틀·큰 버튼)만 쓴다.

## Layout

### 셸

```
모바일 (~767px) : 하단 다크 탭바, 1열
태블릿+ (768px~): 좌측 사이드바 clamp(208px, 17vw, 260px) + 콘텐츠 max 1280px 중앙 정렬
```

### 반응형 분기 원칙 (엄수)

**JS로 브레이크포인트를 판별하지 않는다.** `useBreakpoint` 훅은 2026-07-16에 삭제했고 다시 만들지
않는다. 요소를 **둘 다 렌더하고 CSS `display` 미디어쿼리로 전환**한다 — `AppLayout`이 표준 예시다.

**미디어쿼리는 모드 전환에만 쓴다.** 값은 계단식으로 점프시키지 않는다 — 2026-07-16에
계단식(768/1024에서 값이 튀는 방식)에서 **유동(fluid)** 방식으로 전환했다. 경계 사이 폭
(예: 900px)에서 어색해지기 때문이다.

| 쓰임                                   | 방법                                              |
| -------------------------------------- | ------------------------------------------------- |
| 모드 전환 (탭바↔사이드바, 스택↔스플릿) | `@media (min-width: 768px)` / `1024px` 두 개만    |
| 크기·여백·폰트                         | `clamp(min, vw, max)` — 연속적으로 변한다         |
| 다열 그리드                            | `repeat(auto-fit, minmax(min(280px, 100%), 1fr))` |

열 개수를 브레이크포인트로 세지 말 것. `auto-fit` + `minmax`가 폭에 맞춰 알아서 접는다.

### 여백

페이지 좌우 여백은 `clamp(16px, 3vw, 32px)`.
페이지 헤더 상단 여백은 모바일 `56px`(노치 대응) / 태블릿+ `28px`.

### 페이지별 폭 전략 (2026-07-17)

**모든 화면을 다열로 펼치면 안 된다.** 화면 성격에 따라 다르다.

| 성격                   | 예시           | 전략                                           |
| ---------------------- | -------------- | ---------------------------------------------- |
| 대시보드 (콘텐츠 많음) | 홈             | ≥1024 마스터-디테일 2단, 세로 공간까지 채움    |
| 목록                   | 디바이스, 알림 | `auto-fit` 그리드로 카드가 스스로 열 수를 정함 |
| 폼/설정 (읽고 고침)    | 설정           | **가운데 정렬 단일 컬럼 `max-width: 720px`**   |
| 인증                   | 로그인·가입 등 | 좌우 스플릿, 폼은 `max-width: 400px`           |

> 설정 화면을 `auto-fit` 그리드로 만들지 말 것. 2026-07-16에 그렇게 했다가 1440px에서 카드 5개가
> 3열로 흩어지고 행 높이가 어긋나 "부서진 조각들"처럼 보였다. 설정 화면에 세로 여백이 남는 건
> 정상이다 — 억지로 채우려고 관계없는 항목을 나란히 놓으면 오히려 읽기 어려워진다.

### 세로 공간 채우기 (데스크톱)

데스크톱에서 "폰 앱을 늘린 것" 같아 보이는 원인은 대개 레이아웃이 아니라 **콘텐츠가 세로를 못 채우는 것**이다.
채워야 하는 페이지는 높이 체인을 연결한다:

```
AppLayout .main (flex column)  →  .page { flex: 1 }  →  .body { flex: 1 }  →  카드 { flex: 1 }
```

`.main`이 flex column인 것만으로는 다른 페이지가 바뀌지 않는다(기본 flex-grow가 0이라 콘텐츠 높이 유지).
채우길 원하는 페이지만 자기 `.page`에 `flex: 1`을 주면 된다 — `HomePage`가 표준 예시다.
그리드 안에서는 `grid-template-rows`를 명시해야 행이 늘어난다(행이 전부 `auto`면 flex:1이 하단 공백으로 남는다).

### 웹 셸 구간 (≥768)

사이드바가 나타나는 `768px`부터가 "웹앱" 구간이다. 모바일 전용 콘텐츠/데스크톱 전용 콘텐츠의
경계도 여기에 맞춘다 (예: 홈의 24시간 차트는 ≥768에서만 표시).

**모바일에서 불필요한 API 호출을 막는 법 —** 데스크톱 전용 카드를 `display: none`으로 두고
그 카드에 `IntersectionObserver`를 걸어 "보일 때만 fetch"한다. `display:none` 요소는 IO가 발화하지
않으므로 모바일에서는 요청이 아예 나가지 않는다. **JS로 브레이크포인트를 판별하지 않고도** 목적을
달성하는 방법이다(`HomeChart.tsx`가 표준 예시). `useBreakpoint`를 되살리는 대신 이 패턴을 쓸 것.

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
- **11px 미만 텍스트 금지** (어르신 사용자 — 위 "가독성 하한" 참조). 축 눈금·배지도 예외 없음.
- 호버/포커스를 JS 이벤트로 처리하지 말 것 — `:hover`/`:focus`로.

## Responsive Behavior

### 터치 타겟

버튼 `min-height`는 sm 36 / md 44 / lg 52px. **주요 액션은 md 이상**을 쓴다 (44px = iOS 권장 최소치).
탭바 항목도 44px 이상을 유지한다.

### 접기 전략

- 모바일: 1열. 사이드 컬럼은 본문 아래로 내려온다.
- 태블릿+: 콘텐츠 컬럼 최대 1280px 중앙 정렬(AppLayout). 다열은 `auto-fit` 그리드로.
- 홈은 데스크톱에서 `[기기 목록] | [상세]` 마스터-디테일(≥1024). 목록·상세 폭은 clamp.
- 콘텐츠 토글(예: Home 인사말 "Nook" ↔ "안녕하세요")은 두 요소 렌더 + `display` 전환.

### 세로 공간 채우기 (데스크톱 하단 공백 방지)

데스크톱은 세로가 남아 "폰 앱을 늘린" 느낌이 나기 쉽다. 콘텐츠가 적은 페이지(홈/상세)는
`AppLayout .main`(flex column) → `.page`(flex:1) → 본문 순으로 **높이 체인**을 열어 남은 공간을
채운다. 차트가 그 공간을 먹는다. 설정처럼 폼 성격 화면은 채우지 않고 가운데 정렬 단일 컬럼으로 둔다
(억지로 채우면 관계없는 항목이 나란히 놓여 읽기 어려워짐).

## Agent Prompt Guide

이 문서를 쓰는 에이전트에게:

1. 새 화면은 **처음부터** `*.module.css`로 작성한다. 인라인으로 만들고 나중에 옮기지 않는다.
2. 색은 위 팔레트 밖으로 나가지 않는다. 새 색이 필요하다고 느끼면 대부분 기존 시맨틱 색으로 충분하다.
3. font-size는 위 스케일의 **토큰(`var(--text-*)`)을 참조**한다. px 하드코딩·새 값 추가 금지.
   radius도 위 스케일에서 고른다(`--radius-*` 토큰화는 아직, Known Gaps 참조).
4. 배치 작업 후 `npx tsc --noEmit` + `npm run lint` + `npm run build` 3종을 통과시킨 뒤 `dev`에 커밋한다.
   **push는 타스님이 직접 한다.**
5. 시각 검증은 playwright `channel:'msedge'` + `localStorage` 토큰 주입 +
   `page.route('**/api/v1/**')` 목킹으로 nook-api 없이 가능하다.

## Known Gaps

현재 코드와 이 문서 사이의 알려진 불일치. 정리 대상이지 따라할 대상이 아니다.

1. **radius 값이 12종으로 흩어져 있다.** 토큰(`--radius-btn`/`--radius-card`)이 있는데도
   하드코딩이 많다. (font-size는 2026-07-20에 `--text-*` 토큰으로 수렴 완료 — 아래 "해소됨" 참조.)
2. **`src/App.css`는 import되지 않는 죽은 파일**이다. 정의되지 않은 `--shadow`/`--social-bg`를
   참조하고 Vite 템플릿 잔재로 보인다. (삭제 대기 — 타스님 컨펌 필요)
3. Tailwind v4가 스택에 있으나 실제 스타일링은 CSS Modules로 하고 있다. `@theme` 토큰 정의 용도로만
   쓰이는 상태.

### 해소됨

- ~~`CLAUDE.md` 4장 색상표가 Databricks 팔레트(primary `#2563EB`)로 적혀 코드와 불일치~~
  → 2026-07-17 현행화. 4장은 이제 이 문서를 가리킨다.
- ~~`src/index.css` `@theme` 중복 키 5개(`--color-text` 등이 두 번 선언)~~
  → 2026-07-17 앞 블록(죽은 값) 제거. 적용값은 그대로 `#111827`/`#6b7280`/`#9ca3af`.
- ~~font-size 12종이 module.css에 하드코딩~~ → 2026-07-20 `--text-*` 토큰(rem 기반) 정의 후 전
  module.css를 `var(--text-*)`로 1:1 치환(값 무변경). Auth 히어로의 `clamp()` 유동 타이포는 의도적으로 유지.
