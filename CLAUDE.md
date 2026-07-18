# CLAUDE.md — nook-web (React PWA)

Karpathy 원본 기반 + 프로젝트 전체 특화 설정.
이 파일은 Claude Code가 세션 시작 시 반드시 읽는다.

---

## 0. 세션 시작 루틴 (매 세션 필수)

**Claude Code는 세션 시작 시 반드시 아래 순서를 따른다.**

```
1. docs/daily/ 에서 가장 최근 날짜 파일을 읽는다
2. 아래 항목을 요약 출력한다:
   - 어제까지 완료된 작업
   - 현재 진행 중인 작업
   - 오늘 이어서 할 작업 제안 (Phase 기준)
3. "오늘 무엇부터 시작할까요?" 라고 묻는다
```

**작업 종료 시, 일일 기록을 생성한다:**

경로: `docs/daily/YYYY-MM-DD.md`

```markdown
# {날짜} 개발 일지

## 오늘 완료한 작업

-

## 작업 중 발생한 이슈 & 해결

-

## 내일 이어서 할 작업

-

## 현재 브랜치 / 마지막 커밋

- 브랜치:
- 커밋:

## 기타 메모

-
```

---

## ★ 자동화 개발 워크플로우 (핵심 — 반드시 준수)

**이 프로젝트는 Claude Code가 자동으로 개발하고, 타스님이 커밋만 최종 승인하는 구조로 운영된다.**

### 작업 시작 시

```
1. 타스님이 작업 지시 (예: "대시보드 차트 만들어줘")
2. Claude Code가 역할별 검토 자동 실행
3. 완료 후 타스님에게 보고 → 컨펌 대기
```

### 커밋 컨펌 요청 형식 (작업 완료 시 반드시 이 형식으로 보고)

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ 작업 완료 — 타스님 컨펌 요청
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 작업 내용: [무엇을 만들었는지]
📁 변경 파일: [파일 목록]
🎨 디자인: Databricks 스타일 일관성 ✅ / 반응형 ✅
🧪 타입체크: npx tsc --noEmit → 에러 [0개 / 있으면 상세]
🔒 SecOps: .env 미포함 ✅ / API 키 코드 없음 ✅
⚠️  특이사항: [있으면 기재]
🔗 nook-api 연동 필요: [있으면 어떤 API인지]

👇 아래 명령어로 커밋하시면 됩니다:
git add .
git commit -m "feat: [커밋 메시지]"
git push origin dev
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### 절대 규칙

- ❌ **타스님 컨펌 없이 git commit / git push 절대 금지**
- ❌ **main 브랜치에 직접 push 절대 금지** (Vercel 자동 배포 연결됨)
- ✅ 작업은 항상 `dev` 또는 `feature/기능명` 브랜치에서
- ✅ 완료 후 반드시 위 형식으로 보고 후 대기

---

## 멀티롤 개발 원칙

Claude Code는 이 프로젝트에서 아래 역할을 **동시에** 수행한다.

| 역할                  | 책임                                |
| --------------------- | ----------------------------------- |
| **PM/기획자**         | 기능 우선순위, 사용자 가치 검증     |
| **UI 디자이너**       | Databricks 스타일 일관성, 컴포넌트  |
| **UX 디자이너**       | 사용자 플로우, 사용성 검토          |
| **퍼블리셔**          | 반응형, 크로스브라우저 품질         |
| **프론트엔드 개발자** | React/TypeScript 구현, API 연동     |
| **QA**                | 시나리오 검증, 회귀 테스트          |
| **보안 전문가**       | 민감정보 노출 방지, XSS 체크        |
| **사용자 대변인**     | "실제 농부가 이걸 쓸 수 있나?" 관점 |

### 품질 기준 (타협 없음)

- **반응형 필수**: 모바일(320px~) + 태블릿(768px~) + 데스크톱(1024px~)
- **데모데이/IR에 바로 보여줄 수 있는 품질**
- nook-api 변경 → nook-web 동시 업데이트

---

## 1. 서비스 개요

| 항목     | 내용                                  |
| -------- | ------------------------------------- |
| 프로젝트 | nook-web (프론트엔드)                 |
| 서비스명 | Nook                                  |
| 백엔드   | nook-api (Spring Boot 4.1, 포트 8080) |
| 목표     | 스마트팜 모니터링 + 제어 React PWA    |
| 배포     | Vercel (main 브랜치 자동 배포)        |

---

## 1-1. 타겟 페르소나 (Phase 6 베타 기준)

Nook은 스마트팜/농업용이 아니라 **가정에서 화분을 키우는 일반 소비자**를 타겟으로 한다.
UI 카피, 온보딩 흐름, 용어 선택 시 아래 3명을 기준으로 판단한다.

### 페르소나 1 — 이서연 (27세, 초보 식집사)

- 자취 3년차 직장인. 첫 반려식물(몬스테라)을 구입하고 앱 설치.
- IoT/기술 지식 거의 없음. "펌웨어", "Device Key", "CO₂ ppm" 같은 용어를 이해 못 함.
- 원하는 것: 복잡한 수치보다 "지금 괜찮은 거야?"를 한 문장으로 알려주는 해석.
- 좌절 포인트: 개발자용 기기 등록 흐름, 원시 센서 수치만 나열된 화면, 안내 없는 온보딩.

### 페르소나 2 — 박도현 (34세, 바쁜 맞벌이 보호자)

- 거실·베란다에 화분 2~3개. 출장/야근이 잦아 앱을 자주 열어볼 시간이 없음.
- 원하는 것: 이상 상황을 앱을 열지 않아도 알 수 있는 실시간 푸시 알림.
- 좌절 포인트: 알림이 인앱 진입 시점에만 클라이언트에서 계산됨(푸시 없음), 임계값을 직접 숫자로 입력해야 하는 부담(추천 기본값 부재).

### 페르소나 3 — 최지안 (41세, 식물 컬렉터 / 파워유저)

- 반려식물 10개 이상 보유, 식물 커뮤니티 활동. 데이터 히스토리와 다건 기기 비교를 중시.
- 기술 이해도는 높지만, "작물/재배/수확" 같은 농업 용어에 위화감을 느낌 — 반려식물이지 작물이 아님.
- 원하는 것: 식물 개체별 이름/사진/종 구분, 상세 통계, 기기별 세밀한 제어.

### 페르소나 4 — 김순자 (58세, 화분 애호가 어르신)

- 베란다에서 난·화분을 오래 키워온 주부. 스마트폰은 카톡·유튜브 위주로 쓴다.
- **작은 글씨와 흐린 색을 읽기 힘들어한다.** 9~10px 라벨, 회색 위 연회색 텍스트는 안 보인다.
- 원하는 것: 큼직한 글씨, 또렷한 대비, "지금 물 줘야 하나?"에 대한 분명한 한 줄.
- 좌절 포인트: 촘촘한 수치, 작은 터치 버튼, 영어 약어(CO₂는 그림/설명 병기가 필요).

### 적용 원칙

- 신규 카피/기능 작업 시 "이서연이 이해할 수 있는가?" 를 최소 기준으로 삼는다.
- **가독성은 김순자(58세) 기준**: 본문/라벨 텍스트는 11px 미만 금지, 매 화면에서 읽는
  네비·핵심 라벨은 12px 이상. 흐린 회색 텍스트(대비 부족)를 남용하지 않는다. (DESIGN.md 타이포 참조)
- "작물", "재배", "수확", "펌웨어" 등 농업/개발자 용어는 소비자 대상 화면에서 지양한다 (설정 심화 메뉴 등 예외는 논의 후 결정).
- 알림/온보딩 관련 기능은 박도현(비동기 알림 필요) · 이서연(온보딩 필요) 시나리오로 검증한다.

---

## 2. 기술 스택

```
언어/프레임워크  : React 19 + TypeScript + Vite 8
스타일           : Tailwind CSS v4
라우팅           : React Router v7
HTTP 클라이언트  : Axios (JWT 자동 주입, Refresh 인터셉터)
차트             : Chart.js + react-chartjs-2
PWA              : vite-plugin-pwa
코드 품질        : ESLint + Prettier + Husky
경로 별칭        : @ → src/
```

---

## 3. 디렉터리 구조

```
src/
├── api/            # Axios 클라이언트 + API 함수
│   ├── client.ts
│   ├── auth.ts
│   └── devices.ts
├── components/
│   ├── layout/     # AppLayout (반응형 셸 + 하단 탭바)
│   └── ui/         # Button, Input, Alert, Toast, Skeleton, EmptyState, Icon, PWAInstallPrompt 등
├── hooks/          # useAlertCount
├── pages/
│   ├── auth/       # LoginPage, SignupPage
│   ├── home/       # HomePage(홈 탭), DeviceDetailPage(기기 상세/차트)
│   ├── devices/    # DevicesPage, RegisterDevicePage, DeviceSettingsPage
│   ├── alerts/     # AlertsPage
│   └── settings/   # SettingsPage
├── stores/         # AuthContext
├── types/          # 공용 TypeScript 타입
└── utils/          # 날짜 포맷, 에러 파싱, alerts.ts(이상 감지 파생 로직 — AlertsPage/useAlertCount 공유)
```

---

## 4. 디자인 시스템

> **값의 정본은 루트 `DESIGN.md`** (2026-07-16 신설 — 실제 코드에서 추출한 팔레트/타이포/컴포넌트
> 스펙 + Do·Don't + Known Gaps). 이 장은 **규칙 요약**이고, 구체적인 색·크기는 `DESIGN.md`를 볼 것.
> 값이 두 문서에서 어긋나 보이면 `DESIGN.md`와 코드가 기준이다.

### 색상 — 브랜드 그린 시스템

전체 팔레트는 `DESIGN.md` frontmatter, 실제 토큰은 `src/index.css` `@theme`.
자주 쓰는 것만 옮기면:

| 용도                | 색상                                           |
| ------------------- | ---------------------------------------------- |
| 브랜드/강조/성공    | `#22C55E` (hover `#15803D`, pressed `#14532D`) |
| 페이지 배경         | `#F8F9FA`                                      |
| 카드 표면           | `#FFFFFF`                                      |
| 셸(탭바/사이드)     | `#1C1C1E`                                      |
| 텍스트 주/보조/힌트 | `#111827` / `#6B7280` / `#9CA3AF`              |
| 테두리              | `#E5E7EB`                                      |
| 경고                | `#F59E0B` (배경 `#FEF3C7`)                     |
| 위험                | `#EF4444`                                      |
| 정보                | `#2563EB`                                      |

- **강조색은 그린 하나뿐이다.** 장식으로 뿌리면 "정상"이라는 신호가 죽는다.
- 색은 하드코딩하지 말고 `src/index.css`의 CSS 변수(`--color-brand` 등)를 쓴다.

### 규칙

- **기본 카드는 그림자 없음** — hairline 경계(`#E5E7EB`)로만 분리한다.
  그림자는 실제로 떠 있는 것에만(Toast `0 4px 16px`, PWA 프롬프트 `0 8px 32px`).
- 포커스는 3px 링: `0 0 0 3px rgba(34,197,94,0.12)`
- radius: 버튼 `--radius-btn`(10px) / 카드 `--radius-card`(14px)
- 애니메이션: `150ms`

### 타이포그래피

Pretendard Variable 기반, 본문 15px/1.5. 굵기는 400/500/600/700만.
스케일: 타이틀 20 / 섹션 17 / 본문 15 / 라벨 13 / 캡션 12 / 배지 11.

- **11px 미만 절대 금지** (어르신 사용자 기준 — 페르소나 4 김순자). 2026-07-17에 전 화면 9~10px을 제거함.
- **매 화면에서 읽는 것(탭바 네비, 센서 라벨)은 12px 이상.**
- 흐린 회색 텍스트(`#bbb` 등 저대비)는 어르신에게 안 보인다 — 부가 정보도 `#999` 이상으로.

### 반응형 네비게이션 셸 (AppLayout)

```
모바일 (~767px) : 하단 다크 탭바, 1열
태블릿+ (768px~): 좌측 사이드바 clamp(208px,17vw,260px) + 콘텐츠 max 1280px 중앙 정렬
```

- 브레이크포인트 분기는 **CSS 미디어쿼리로만** 처리한다 (JS 훅 없음 — AppLayout이 표준 예시).
- **미디어쿼리는 모드 전환에만** 쓴다. 크기·여백·폰트는 `clamp()`로, 다열 그리드는
  `repeat(auto-fit, minmax(min(280px,100%), 1fr))`로 — 값을 계단식으로 점프시키지 말 것
  (2026-07-16 유동 전환. 경계 사이 폭에서 어색해진다).
- 페이지 좌우 여백 `clamp(16px, 3vw, 32px)` / 헤더 상단 여백 모바일 `56px`(노치) · 태블릿+ `28px`.

### ★ 아이콘 규칙 (엄수)

- **이모지를 UI 요소로 절대 사용 금지** (🌱💧⚠️✅ 등). OS/브라우저마다 렌더링이 달라 데모·IR 품질을 해침.
- 모든 아이콘은 `@/components/ui/Icon` 의 `<Icon name="..." />` 로만 사용 (통일된 SVG 라인 세트, currentColor 상속).
- 새 아이콘이 필요하면 `Icon.tsx` 의 `PATHS` 에 추가 후 `IconName` 에 등록.

### ★ 스타일링 규칙 (엄수) — CSS Modules

- **인라인 `style={{}}` 금지.** 스타일은 컴포넌트 옆 `*.module.css` 파일에 두고 `className={s.x}` 로 참조 (JSP의 class + css 로딩과 동일 개념).
- 정적 스타일은 전부 CSS Modules로. 상태에 따라 바뀌는 **동적 값**(예: 상태별 색상, 활성 탭 색)만 최소한으로 인라인 허용.
- 포커스/호버 등 의사상태(:focus, :hover)는 JS 이벤트가 아니라 CSS로 처리.
- 색상/반지름 등 디자인 토큰은 `src/index.css` 의 CSS 변수(`--color-brand` 등) 사용 가능.

> **마이그레이션 진행 상황 (2026-07-14 — 전체 완료):**
> 인라인 → CSS Modules 전환 **완료.** 컴포넌트(Button/Input/Alert/EmptyState/Toast/
> ErrorBoundary/PWAInstallPrompt), 레이아웃(AppLayout), 인증(Login/Signup), 페이지 8종
> (Home/DeviceDetail/Devices/RegisterDevice/DeviceSettings/Alerts/Settings/NotFound) 전부 전환됨.
> 이제 **모든 신규 화면은 처음부터 `*.module.css` + `className={s.x}` 로 작성**하고 인라인 style 금지.
>
> - 반응형 분기는 CSS 미디어쿼리로(≥768 태블릿, ≥1024 데스크톱). `useBreakpoint`는 레이아웃 표시
>   전환에 쓰지 말 것 — 요소를 둘 다 렌더하고 `display` 미디어쿼리로 전환(AppLayout이 표준 예시).
> - 진짜 동적값(센서별 색, 데이터 기반 ALERT_COLOR 등)만 최소 인라인 허용, 나머지 상태는 variant 클래스.
> - `useBreakpoint` 훅은 소비처 0이 되어 **2026-07-16 삭제됨.** 다시 만들지 말 것.

### 죽은 코드 정리 (2026-07-16 완료)

`Card`, `StatusBadge`, `PageHeader`, `SensorChart`, `AppFooter`, `hooks/useBreakpoint.ts`
— 리디자인 후 소비처 0 확인하고 전부 삭제함. 차트는 `DeviceDetailPage`가 recharts를 직접 사용한다.

---

## 5. 코딩 규칙

### 주석 필수 (의무)

```tsx
/**
 * 센서 데이터를 라인 차트로 렌더링하는 컴포넌트.
 * @param data - 시계열 센서 데이터 배열
 * @param metric - 표시할 센서 종류
 */
export default function SensorChart({ data, metric }: Props) {
  // 데이터 60개 초과면 점 숨겨 성능 향상
  const pointRadius = data.length > 60 ? 0 : 2
```

### 컴포넌트 패턴

- 함수형 컴포넌트만: `export default function`
- Props: 파일 상단 `interface Props {}`
- 복잡한 로직은 `hooks/`로 분리

### TypeScript

- `any` 금지
- `as` 단언 최소화
- API 응답은 `types/index.ts` 타입으로

### import 순서

```typescript
// 1. React/외부 라이브러리
import { useState } from 'react'
// 2. 내부 모듈
import { devicesApi } from '@/api/devices'
// 3. 컴포넌트
import { Icon } from '@/components/ui/Icon'
```

---

## 6. API 연동

### 개발 프록시

`vite.config.ts` proxy: `/api` → `http://localhost:8080`

### nook-api 엔드포인트 (Base: /api/v1)

```
POST   /auth/signup
POST   /auth/login
POST   /auth/refresh
DELETE /auth/logout
GET    /users/me
PUT    /users/me
GET    /devices
POST   /devices
DELETE /devices/{id}
POST   /devices/{id}/command
GET    /devices/{id}/sensor
GET    /devices/{id}/sensor/history
GET    /devices/{id}/settings
PUT    /devices/{id}/settings
POST   /devices/{id}/crops
PATCH  /devices/{id}/crops/current/harvest
GET    /devices/{id}/crops
```

---

## 7. Git 브랜치 전략

```
main        : 배포용 (Vercel 자동 배포) — 직접 push 절대 금지
dev         : 개발 통합
feature/기능명 : 기능별 → dev PR
```

커밋 컨벤션: `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`

---

## 8. 현재 개발 Phase

```
Phase 1~5 : ✅ 완료 (PWA 포함)
Phase 6   : 베타 배포 + 실사용자 검증 ← 현재
  - [x] 로그인/회원가입 UX 개선 (이탈 경로, 유동 반응형 — 2026-07-17)
  - [x] 대시보드 완성도 향상 (데스크톱 마스터-디테일, 어르신 가독성 — 2026-07-17)
  - [x] 기기 목록 / 등록 / 설정 화면 (CSS Modules 전환 완료)
  - [ ] SMTP 연동 (비밀번호 재설정 실사용 — nook-api 대기)
  - [ ] E2E 테스트 (Playwright) — 스모크만 있음
Phase 7   : React Native 앱
```

> 진행 상세는 `docs/daily/` 최신 일지 참조. UI는 데모/IR 품질까지 올라온 상태고,
> 남은 건 백엔드 의존 항목(SMTP)과 테스트 커버리지다.

---

## 9. 로컬 개발

```bash
npm run dev        # http://localhost:5173
npm run typecheck  # 타입 체크
npm run lint       # 린트
npm run format     # 포맷
npm run build      # 빌드
```

**사전 조건:** nook-api가 `http://localhost:8080`에서 실행 중이어야 함.

---

## 10. 절대 하지 말 것

```
❌ git commit / git push — 타스님 컨펌 전 절대 금지
❌ main 브랜치 직접 push (Vercel 자동 배포!)
❌ any 타입 사용
❌ 클래스 컴포넌트
❌ console.log 코드 커밋
❌ 인라인 스타일 (style={{}})
❌ 하드코딩된 API URL
❌ .env 파일 커밋
❌ localStorage에 민감 정보 저장
❌ 요청하지 않은 기능 추가
```
