# CLAUDE.md — Nook Web (React PWA)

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
   - 오늘 이어서 할 작업 제안
3. "오늘 무엇부터 시작할까요?" 라고 묻는다
```

**작업 종료 시 (또는 매일 오후 6시), 일일 기록을 생성한다:**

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

## 1. 서비스 개요

| 항목     | 내용                                  |
| -------- | ------------------------------------- |
| 프로젝트 | nook-web (프론트엔드)                 |
| 서비스명 | Nook                                  |
| 백엔드   | nook-api (Spring Boot 4.1, 포트 8080) |
| 목표     | 스마트팜 모니터링 + 제어 React PWA    |
| 배포     | Vercel (자동 배포)                    |

---

## 2. 기술 스택

```
언어/프레임워크  : React 19 + TypeScript + Vite 8
스타일         : Tailwind CSS v4 (@tailwindcss/vite 플러그인)
라우팅         : React Router v7 (BrowserRouter)
HTTP 클라이언트 : Axios (JWT 자동 주입, Refresh 인터셉터)
차트           : Chart.js + react-chartjs-2
PWA           : vite-plugin-pwa (Service Worker 자동 생성)
코드 품질      : ESLint + Prettier + Husky (pre-commit)
경로 별칭      : @ → src/
```

---

## 3. 디렉터리 구조

```
src/
├── api/            # Axios 클라이언트 + API 함수 모음
│   ├── client.ts   # Axios 인스턴스 (인터셉터)
│   ├── auth.ts
│   └── devices.ts
├── components/
│   ├── layout/     # AppLayout (헤더 + 탭 네비)
│   ├── ui/         # 공용 컴포넌트 (Card, Badge, Button, Toast, Skeleton...)
│   └── charts/     # SensorChart 등 차트 컴포넌트
├── hooks/          # 커스텀 훅 (useDevices, useSensor...)
├── pages/
│   ├── auth/       # LoginPage, SignupPage
│   ├── dashboard/  # DashboardPage
│   ├── devices/    # DevicesPage, RegisterDevicePage, DeviceSettingsPage
│   └── settings/   # SettingsPage
├── stores/         # AuthContext (useAuthState / useAuth)
├── types/          # 공용 TypeScript 타입 정의
└── utils/          # 날짜 포맷, 에러 파싱 등 유틸
```

---

## 4. 디자인 시스템 (Databricks 스타일)

### 색상 원칙

- **배경**: 흰색 (`#FFFFFF`) + 라이트 그레이 서피스 (`#F8FAFC`)
- **텍스트**: 거의 검정(`#0F172A`) → 보조(`#475569`) → 힌트(`#94A3B8`)
- **테두리**: 중요도에 따라 색 변경:

| 중요도        | 테두리 색 | 사용 예              |
| ------------- | --------- | -------------------- |
| 기본          | `#E2E8F0` | 일반 카드            |
| 정보/Primary  | `#2563EB` | 기기 온라인, 선택됨  |
| 성공          | `#16A34A` | 급수 완료, 정상 범위 |
| 경고          | `#D97706` | 수분 부족 임박       |
| 위험/오프라인 | `#DC2626` | 기기 오프라인, 오류  |

### 디자인 규칙

- 그림자: `0 1px 3px rgba(0,0,0,0.08)` — 너무 강하면 안 됨
- 카드 radius: `0.75rem` (12px)
- 모든 인터랙티브 요소: hover 시 bg 변경으로 명시
- 애니메이션: `transition-all duration-150` — 빠르고 단순하게
- 차트 색상: 파란계열 주(#2563EB), 녹색(#16A34A), 노랑(#D97706), 빨강(#DC2626)

### 타이포그래피

- 제목: `text-lg font-semibold text-slate-900`
- 본문: `text-sm text-slate-600`
- 라벨/캡션: `text-xs text-slate-500 font-medium`

---

## 5. 멀티롤 개발 원칙 (필수)

Claude Code는 이 프로젝트에서 아래 역할을 **동시에** 수행한다.
각 역할의 시각으로 기능을 검증한 후 다음 단계로 넘어간다.

| 역할          | 책임                                            |
| ------------- | ----------------------------------------------- |
| **PM/기획자** | 기능 우선순위, 백로그 관리, 사용자 가치 검증    |
| **개발자**    | 코드 구현, nook-web ↔ nook-api 동시 진행        |
| **디자이너**  | Databricks 스타일 일관성, 반응형 UI/UX 완성도   |
| **QA**        | 구현 후 직접 시나리오 검증, 회귀 테스트         |
| **DBA**       | ERD 동기화, 데이터 사전 관리, 마이그레이션 검토 |
| **사용자**    | "실제 사용자가 이걸 쓸 수 있나?" 관점 검증      |

### 품질 기준 (타협 없음)

- **"개발 단계니까 괜찮다"는 없다.** 데모데이/IR/베타테스트에 바로 보여줄 수 있는 품질.
- **반응형 필수**: 모바일(320px~) + 태블릿(768px~) + 데스크톱(1024px~) 모두 정상 동작.
- **크로스 프로젝트**: nook-api 변경 → nook-web 동시 업데이트. API 계약 먼저 합의 후 구현.
- **ERD/데이터 사전**: 스키마 변경 시 `docs/erd.md` 동기화 필수.

### 반응형 브레이크포인트

```
모바일   : 기본 (no prefix)   — 하단 탭 네비, 1열 레이아웃
태블릿   : md: (768px~)       — 사이드바 등장, 2열 그리드
데스크톱 : lg: (1024px~)      — 4열 센서 그리드, 넓은 콘텐츠
```

---

## 6. 코딩 규칙

### 주석 필수 규칙 (의무)

**모든 코드에 반드시 주석을 작성한다.**
이유: 학습 중인 프로젝트이므로, 코드가 '무엇을' 하는지뿐만 아니라 '왜' 그렇게 하는지를 주석으로 설명해야 한다.

- **컴포넌트/함수**: JSDoc(`/** ... */`) 형식, 역할 + 파라미터 설명 포함
- **복잡한 로직**: 인라인 주석으로 의도 설명
- **React 특유 패턴** (useEffect 의존성, useMemo, 렌더 최적화 등): 반드시 이유 설명
- **작성 언어**: 한국어
- 주석 없는 컴포넌트/유틸 함수 작성 시 즉시 재작성

**JSDoc 예시:**

```tsx
/**
 * 센서 데이터를 라인 차트로 렌더링하는 컴포넌트.
 * Chart.js를 직접 쓰지 않고 react-chartjs-2 래퍼를 사용한다.
 *
 * @param data - 시계열 센서 데이터 배열
 * @param metric - 표시할 센서 종류 (temperature, humidity 등)
 * @param height - 차트 높이 (px)
 */
export default function SensorChart({ data, metric, height }: Props) {
  // 데이터 포인트가 60개 초과면 점(dot)을 숨겨 성능 향상
  const pointRadius = data.length > 60 ? 0 : 2
```

### 컴포넌트 패턴

- **함수형 컴포넌트 only** — `export default function`
- Props 인터페이스: 컴포넌트 파일 상단에 `interface Props {}`로 정의
- `useState`, `useEffect` 훅 — 클래스 컴포넌트 금지
- 복잡한 로직은 커스텀 훅으로 분리 (`hooks/` 디렉터리)

### TypeScript

- `any` 금지 — 반드시 타입 명시
- `as` 단언은 최소화 — 가능하면 타입 가드 사용
- API 응답은 `types/index.ts`의 타입으로 명시

### 상태 관리

- 전역 인증 상태: `AuthContext` (stores/authStore.ts)
- 로컬 UI 상태: 컴포넌트 내 `useState`
- 서버 상태: 각 페이지에서 `useEffect` + Axios — 추후 TanStack Query 도입 가능

### import 순서

```typescript
// 1. React/외부 라이브러리
import { useState } from 'react'
import { Link } from 'react-router-dom'
// 2. 내부 모듈 (@/ 경로 별칭 사용)
import { devicesApi } from '@/api/devices'
import type { Device } from '@/types'
// 3. 컴포넌트
import { Card } from '@/components/ui/Card'
```

### 에러 처리

- API 에러: `utils/apiError.ts`의 `parseApiError()` 함수로 코드 → 한국어 메시지 변환
- 화면 에러: `ErrorBoundary` 컴포넌트로 감쌈
- 사용자 피드백: `Toast` 컴포넌트로 통일

### 차트 성능

- `ChartJS.register()` — 필요한 모듈만 등록 (tree-shaking)
- 데이터 포인트 최대 200개 제한 (백엔드 파라미터로 제어)
- `animation: false` 옵션 — 대용량 데이터 렌더 시 사용

---

## 6. API 연동 규칙

### 개발 프록시

`vite.config.ts`의 proxy 설정으로 `/api` → `http://localhost:8080` 자동 연결.
`.env.local` 파일에서 오버라이드 가능 (`.env.example` 참고).

### nook-api 엔드포인트 (Base: /api/v1)

```
POST   /auth/signup          — 회원가입
POST   /auth/login           — 로그인
POST   /auth/refresh         — 토큰 갱신
DELETE /auth/logout          — 로그아웃
GET    /users/me             — 내 프로필
PUT    /users/me             — 프로필 수정
GET    /subscriptions/me     — 구독 정보
GET    /devices              — 기기 목록
POST   /devices              — 기기 등록
DELETE /devices/{id}         — 기기 삭제
POST   /devices/{id}/command — 기기 제어
GET    /devices/{id}/sensor  — 센서 데이터 (from, to 파라미터)
GET    /devices/{id}/settings — 기기 설정 조회
PUT    /devices/{id}/settings — 기기 설정 저장
```

---

## 7. 코딩 원칙 (Karpathy 기반)

### Think Before Coding

- 구현 전에 가정을 명시적으로 서술한다. 불확실하면 먼저 질문한다.
- 해석이 여러 가지라면 선택지를 제시한다 — 조용히 하나를 고르지 않는다.
- 더 단순한 접근이 있으면 말한다. 뭔가 불명확하면 멈추고 질문한다.

### Simplicity First

- 요청 이상의 기능 추가 금지.
- 단일 사용 컴포넌트에 추상화 금지.
- "시니어 엔지니어가 과하다고 할까?" — Yes면 단순화.

### Surgical Changes

- 인접 코드, 스타일, 포맷 "개선" 금지 (요청된 변경만).
- 기존 컴포넌트 스타일을 맞춘다.
- 관련 없는 리팩터링 발견 시 → 언급만 하고 수정 금지.

### Goal-Driven Execution

멀티스텝 작업은 계획 먼저:

```
1. [단계] → 검증: [확인 방법]
2. [단계] → 검증: [확인 방법]
```

---

## 8. Git 브랜치 전략

```
main  : 배포용 (Vercel 자동 배포 연결)
dev   : 개발 통합 — 평소 여기서 작업
feature/기능명 : 기능별 브랜치 → dev PR
```

커밋 컨벤션: `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`

---

## 9. 절대 하지 말 것 (Anti-patterns)

```
❌ any 타입 사용
❌ 클래스 컴포넌트
❌ 전역 CSS 오염 (tailwind 클래스 직접 사용)
❌ console.log 코드 커밋
❌ 인라인 스타일 (style={{ }}) — tailwind 클래스로 대체
❌ 하드코딩된 API URL (반드시 api/ 모듈을 통해)
❌ 요청하지 않은 기능 추가
❌ .env 파일 커밋 (반드시 .gitignore에 포함)
❌ localStorage에 민감 정보 저장 (현재 accessToken은 임시, 추후 httpOnly 쿠키로 전환)
```

---

## 10. 현재 개발 Phase

```
Phase 5 : React 웹(PWA) + 차트  ← 현재
  - [x] 프로젝트 초기 구조
  - [x] 디자인 시스템 (Databricks 스타일)
  - [ ] 로그인/회원가입 페이지
  - [ ] 대시보드 (센서 카드 + 차트)
  - [ ] 기기 목록 / 등록 / 설정
  - [ ] 설정 페이지
  - [ ] PWA 테스트 (홈 화면 추가)
  - [ ] Vercel 배포

Phase 6 : 베타 배포 + 실사용자 검증
Phase 7 : React Native 앱 (검증 후)
```

---

## 11. 로컬 개발 환경

```bash
# 개발 서버 시작
npm run dev        # http://localhost:5173

# 타입 체크
npm run typecheck

# 린트
npm run lint

# 포맷
npm run format

# 빌드
npm run build

# 빌드 미리보기
npm run preview
```

**사전 조건:** nook-api가 `http://localhost:8080` 에서 실행 중이어야 로그인/API 연동 가능.
