# Nook Web UI 리디자인 — Claude AI 프롬프트 가이드

> **목적**: nook-web 프론트엔드를 claude.ai 디자인 스타일로 전면 재설계하기 위한 순서별 프롬프트 모음.
> **대상 도구**: claude.ai (아티팩트 생성)
> **API 레이어는 변경하지 않는다** — `api/`, `types/`, `stores/`, `utils/`는 이미 완성된 상태.

---

## 진행 순서

| 단계 | 프롬프트                              | 출력 결과                                                                  |
| ---- | ------------------------------------- | -------------------------------------------------------------------------- |
| 0    | 공통 컨텍스트 (첫 대화 시작 시 1회만) | 기억 세팅                                                                  |
| 1    | 디자인 토큰                           | `src/index.css`                                                            |
| 2    | 공통 UI 컴포넌트                      | Button, Card, Input, Badge, Alert, Toast, Skeleton, EmptyState, PageHeader |
| 3    | AppLayout                             | `src/components/layout/AppLayout.tsx`                                      |
| 4    | 인증 페이지                           | `LoginPage.tsx`, `SignupPage.tsx`                                          |
| 5    | 대시보드 페이지                       | `DashboardPage.tsx`                                                        |
| 6    | 기기 관련 페이지                      | `DevicesPage`, `RegisterDevicePage`, `DeviceSettingsPage`                  |
| 7    | 설정 + 라우팅                         | `SettingsPage`, `App.tsx`, `ErrorBoundary`                                 |

각 단계에서 받은 코드를 파일에 붙여넣고 `npx tsc --noEmit` 확인 후 다음 단계로 진행.

---

## STEP 0 — 공통 컨텍스트 (첫 대화 시작 시 1회만 전달)

```
# 프로젝트 컨텍스트 (기억해둘 것)

- 서비스: Nook — 가정용 IoT 스마트팜 모니터링/제어 웹 앱 (PWA)
- 회사: 늘봄 (Neulbom)
- 스택: React 19 + TypeScript + Tailwind CSS v4 + Vite + react-router-dom v7
- 폰트: Inter (또는 Geist) — 한국어 폰트는 Pretendard
- 언어: 한국어 UI
- 아이콘: SVG inline (Heroicons 스타일, 외부 라이브러리 없이)
- 차트: recharts (chart.js 대신 변경 예정)

## 이미 확정된 API 타입 (변경 금지)
interface Device {
  id: string; name: string; zone: string | null
  deviceKey: string; status: 'ONLINE' | 'OFFLINE'
  lastSeenAt: string | null; createdAt: string
}
interface SensorDataPoint {
  time: string; temperature: number | null; humidity: number | null
  soilMoisture: number | null; light: number | null; co2: number | null
}
interface DeviceSettings {
  id: string; deviceId: string; cropType: string
  waterIntervalMin: number; waterDurationSec: number; isActive: boolean
  temperatureMax: number | null; temperatureMin: number | null
  soilMoistureMin: number | null; humidityMin: number | null
  updatedAt: string
}

## 디자인 방향
claude.ai 자체 인터페이스 디자인을 레퍼런스로:
- 다크 사이드바 (#1C1C1E 계열) + 라이트 메인 콘텐츠 영역
- 브랜드 컬러는 초록 유지 (식물/팜 서비스 정체성)
- 매우 클린한 카드, 섬세한 그림자, 정밀한 간격
- 모바일 우선, 반응형 완벽 지원
```

---

## STEP 1 — 디자인 토큰 & 글로벌 CSS

```
위에서 공유한 컨텍스트 기반으로 Nook 스마트팜 앱의 디자인 시스템을 잡아줘.

## 목표
src/index.css 파일 전체를 새로 작성해줘.
Tailwind CSS v4 (@import 'tailwindcss'; @theme {} 문법 사용).

## 디자인 방향 (claude.ai 스타일 참고)
- 배경: 순수 흰색(#FFFFFF) 메인 + 아주 연한 중립 회색(#F7F7F5) 페이지 배경
- 사이드바 전용 다크 컬러: #1C1C1E (almost-black)
- 브랜드 포인트: 초록 (#16A34A) — 버튼, 링크, 활성 상태에만 사용, 과하지 않게
- 텍스트: #0D0D0D (주), #6B7280 (보조), #9CA3AF (힌트)
- 보더: #E5E7EB (기본), #D1D5DB (강조 보더)
- 카드 그림자: 매우 미묘하게 (box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04))
- border-radius: 카드 12px, 버튼 8px, 인풋 8px, 뱃지 6px

## CSS 변수로 정의할 것 (@theme 블록)
--color-brand: #16A34A          (초록 브랜드)
--color-brand-hover: #15803D
--color-brand-light: #F0FDF4
--color-sidebar-bg: #1C1C1E     (다크 사이드바)
--color-sidebar-text: #E5E5E5
--color-sidebar-active: #2D2D2F
--color-page-bg: #F7F7F5
--color-surface: #FFFFFF
--color-surface-raised: #FAFAFA
--color-text-primary: #0D0D0D
--color-text-secondary: #6B7280
--color-text-tertiary: #9CA3AF
--color-border: #E5E7EB
--color-border-strong: #D1D5DB
--color-success: #16A34A
--color-warning: #D97706
--color-error: #DC2626
--color-info: #2563EB
(센서 차트용)
--color-chart-temp: #EF4444
--color-chart-humidity: #3B82F6
--color-chart-soil: #16A34A
--color-chart-light: #F59E0B

## body 기본 설정
- font-family: 'Inter', 'Pretendard', -apple-system, sans-serif
- font-size: 15px (베이스 — 모바일에서 너무 크지 않게)
- line-height: 1.6
- background-color: var(--color-page-bg)
- -webkit-font-smoothing: antialiased

## 추가로 정의할 것
- 스크롤바 스타일 (얇고 미니멀)
- :focus-visible 링 스타일 (초록 ring)
- 기본 transition (150ms ease-out)

결과물: src/index.css 파일 전체 코드만 출력해줘.
```

---

## STEP 2 — 공통 UI 컴포넌트

```
Nook 앱의 공통 UI 컴포넌트들을 만들어줘.
프롬프트 1에서 잡은 디자인 토큰 기반.
각 컴포넌트는 별도 파일로 출력해줘.

## 1. src/components/ui/Button.tsx
variants: 'primary' | 'secondary' | 'ghost' | 'danger'
sizes: 'sm' | 'md' | 'lg'
props: loading?: boolean (spinner 표시), disabled, className, children
- primary: bg-[var(--color-brand)] text-white, hover 약간 어둡게
- secondary: bg-white border border-[var(--color-border)] text-gray-700
- ghost: 배경 없음, hover시 bg-gray-100
- danger: text-red-600, hover bg-red-50
- loading 시 spinner SVG 인라인으로, 텍스트는 숨기지 말고 opacity-0으로 (레이아웃 유지)

## 2. src/components/ui/Card.tsx
export: Card, CardHeader, CardBody, CardFooter, CardTitle
- Card: 흰 배경, border border-[var(--color-border)], rounded-xl, 미묘한 그림자
- CardHeader: px-5 py-4, border-b
- CardBody: px-5 py-4
- 내부 padding 일관성 유지

## 3. src/components/ui/Input.tsx
props: id, label?, type, value, onChange, placeholder, required, error?, hint?, autoComplete
- label 위에, input 아래 error 메시지 (빨간 텍스트)
- focus 시 border-[var(--color-brand)] + ring
- error 상태 시 border-red-400

## 4. src/components/ui/Badge.tsx (StatusBadge 대체 포함)
variants: 'success' | 'error' | 'warning' | 'info' | 'neutral'
+ StatusBadge: status: 'ONLINE' | 'OFFLINE' → success / error 뱃지로
- 작은 dot + 텍스트 조합
- 둥근 pill 형태

## 5. src/components/ui/Alert.tsx
variants: 'success' | 'error' | 'warning' | 'info'
- 아이콘(SVG inline) + 메시지
- 각 variant별 배경/보더 색상

## 6. src/components/ui/Toast.tsx
ToastProvider + useToast hook
- 화면 우하단 fixed 위치
- success/error/info 3가지
- 3초 자동 사라짐, 수동 닫기 버튼
- slide-in 애니메이션 (Tailwind 트랜지션으로)

## 7. src/components/ui/Skeleton.tsx
- SkeletonBox: 기본 펄스 애니메이션 박스
- SensorCardSkeleton: 4개 카드 그리드 스켈레톤
- CardSkeleton: 카드 1개 스켈레톤

## 8. src/components/ui/EmptyState.tsx
props: icon: string, title: string, description: string, action?: ReactNode
- 중앙 정렬, 아이콘 크게, 제목, 설명, 액션 버튼
- 클린하고 심플하게

## 9. src/components/ui/PageHeader.tsx
props: title: string, subtitle?: string, action?: ReactNode
- title 크게, subtitle 작게 (회색), 우측에 action 버튼
- 하단에 border-b 없이 (마진만으로 구분)

각 파일 코드를 순서대로 출력해줘.
```

---

## STEP 3 — AppLayout (레이아웃 쉘)

```
Nook 앱의 전체 레이아웃 쉘을 만들어줘.
파일: src/components/layout/AppLayout.tsx

## 구조 (claude.ai 인터페이스 참고)
┌──────────────────────────────────────┐
│  좌: 다크 사이드바 (220px)  │  우: 메인 콘텐츠  │
│  ─────────────────────────  │  ──────────────── │
│  상단: 로고 "Nook" + 아이콘 │  헤더바 (상단 고정) │
│  중간: 네비게이션 메뉴      │  스크롤 가능 콘텐츠 │
│  하단: 유저 정보 + 로그아웃 │                   │
└──────────────────────────────────────┘

## 사이드바 스펙
- 배경: var(--color-sidebar-bg) = #1C1C1E
- 너비: 220px (고정), 모바일에서는 숨김
- 로고 영역 (상단): "🌱 Nook" 텍스트 로고, 흰색
- 네비게이션 아이템:
  - 대시보드 (홈 아이콘)
  - 기기 관리 (서버/칩 아이콘)
  - 설정 (기어 아이콘)
- 활성 아이템: bg-[var(--color-sidebar-active)] = #2D2D2F, 왼쪽에 초록 3px 인디케이터 바
- 비활성: text-[var(--color-sidebar-text)] hover:bg-white/5
- 하단 유저 섹션: nickname 이니셜 아바타 + 닉네임 + 이메일 + 로그아웃 버튼
  (유저 정보는 useAuth()에서 가져옴)

## 메인 영역 헤더바 스펙
- 높이: 52px, sticky top-0, z-40
- 배경: 흰색, 하단 border-b
- 좌측: 현재 페이지 타이틀 (useLocation으로 판단)
- 우측: 빈 공간 (알림 등 추후 확장용)
- 모바일에서만 보이는 햄버거 메뉴 (사이드바 드로어 열기)

## 모바일 드로어
- 오버레이 + 좌측에서 슬라이드인
- 사이드바와 동일한 내용, 270px 너비

## 모바일 하단 탭바
- md 이상에서 hidden
- 3개 탭 (대시보드, 기기, 설정)
- 활성 탭: 초록 텍스트 + 상단 인디케이터

## 메인 콘텐츠
- max-width: 1024px, 수평 중앙 정렬
- 패딩: px-6 py-8 (모바일), px-10 py-10 (데스크톱)
- ErrorBoundary로 감싸기

## 임포트 필요한 것
- useAuth from '@/stores/authStore'
- Link, useLocation, Outlet from 'react-router-dom'
- ErrorBoundary from '@/components/ui/ErrorBoundary'

완성된 AppLayout.tsx 코드 전체를 출력해줘.
```

---

## STEP 4 — 인증 페이지 (Login + Signup)

```
Nook 앱의 인증 페이지 2개를 만들어줘.

## 공통 레이아웃
- 전체 화면: 좌우 2분할
  - 좌측(데스크톱만): 다크 패널 (#1C1C1E), 서비스 소개
    - 상단: 🌱 Nook 로고
    - 중간: "스마트팜을 더 스마트하게" 타이틀
    - 하단: 3가지 특장점 (센서 모니터링 / 원격 제어 / 자동 급수)
  - 우측(전체 너비 → 모바일): 흰 배경, 폼 영역 (max-w-[400px], 수직 중앙)
- 모바일: 좌측 패널 숨김, 우측 폼만 전체 화면

## 1. src/pages/auth/LoginPage.tsx
- 상단: "다시 오셨군요 👋" 타이틀
- 이메일 + 비밀번호 Input 컴포넌트 사용
- 로그인 버튼 (primary, full-width)
- 에러 Alert
- 하단: "계정이 없으신가요? 회원가입" 링크
- 성공 시 navigate('/dashboard', { replace: true })
- useAuth().login() 호출

## 2. src/pages/auth/SignupPage.tsx
- 상단: "Nook 시작하기" 타이틀
- 닉네임 + 이메일 + 비밀번호 + 비밀번호 확인 Input
- 비밀번호 확인 불일치 시 인라인 에러
- 회원가입 버튼 (primary, full-width)
- 에러 Alert
- 하단: "이미 계정이 있으신가요? 로그인" 링크
- 성공 시 navigate('/login')
- authApi.register(nickname, email, password) 호출

## 임포트 필요한 것
- useAuth from '@/stores/authStore'
- authApi from '@/api/auth'
- Input, Button, Alert from '@/components/ui/*'
- parseApiError from '@/utils/apiError'

LoginPage.tsx와 SignupPage.tsx 코드를 출력해줘.
```

---

## STEP 5 — 대시보드 페이지

```
Nook 앱의 메인 대시보드 페이지를 만들어줘.
파일: src/pages/dashboard/DashboardPage.tsx

## 데이터 흐름
- 마운트 시: devicesApi.list() → 기기 목록 조회, 첫 번째 기기 자동 선택
- 기기 선택 시: Promise.allSettled([
    devicesApi.getLatestSensor(id),        // 현재값 카드
    devicesApi.getSensorData(id, 6h범위),  // 차트
    devicesApi.getSettings(id),            // 임계값 경고용
  ])
- 30초마다: getLatestSensor() 폴링 → latest state 갱신 (useRef + setInterval)
- 5분마다: getSensorData() 폴링 → sensorData state 갱신
- 언마운트/기기변경 시: clearInterval cleanup

## state 목록
devices: Device[], selected: Device | null, settings: DeviceSettings | null
sensorData: SensorDataPoint[], latest: SensorDataPoint | null
loading: boolean, watering: boolean
ledOn: boolean | null, fanOn: boolean | null, ledLoading: boolean, fanLoading: boolean
activeChart: 'temperature' | 'humidity' | 'soilMoisture' | 'light'

## 레이아웃 섹션 (위에서 아래)

### 1. 인사 헤더
- "{nickname}의 농장" 타이틀
- 현재 날짜

### 2. 기기 선택 탭 (기기 2개 이상일 때만 표시)
- 가로 스크롤 가능한 pill 탭
- 선택된 기기: 초록 배경, 비선택: 흰 배경 + 보더
- 각 탭에 ONLINE/OFFLINE dot 표시

### 3. 기기 상태 배너
- 기기명 + StatusBadge + 구역 정보
- ONLINE: 연초록 배경, OFFLINE: 연빨간 배경
- 우측: "기기 설정" 링크

### 4. 현재값 카드 그리드 (2열 모바일 / 4열 데스크톱)
4개 카드: 온도(°C), 습도(%), 토양수분(%), 조도(lux)
각 카드:
- 라벨 + 단위
- 큰 숫자값 (없으면 "—")
- 임계값 초과 시 "주의" badge
- 클릭 시 해당 차트로 전환 (활성 카드 강조)
- 로딩 중: SensorCardSkeleton

임계값 경고 (settings 기반):
  온도: temperatureMax 초과 OR temperatureMin 미만
  습도: humidityMin 미만
  토양수분: soilMoistureMin 미만 (설정 없으면 30% 기본)
  조도: 항상 false

### 5. 제어 패널 카드
흰 카드 안에 3개 버튼 (1행 3열 그리드):
- 물주기 💧: 클릭 후 5초 비활성 + "급수 중..." 상태
- LED 💡/🔦: ON/OFF 토글, 낙관적 업데이트 + 실패 롤백
- 팬 🌀/💨: ON/OFF 토글, 낙관적 업데이트 + 실패 롤백
OFFLINE 시 전체 비활성화

### 6. 센서 차트 (recharts 사용)
- 선택된 activeChart 기준 라인 차트
- 6시간 데이터 (sensorData 배열)
- X축: 시간 (HH:mm 포맷), Y축: 센서값
- 반응형 (ResponsiveContainer)
- 차트 없을 때: EmptyState

### 기기 없을 때
EmptyState → "첫 기기 등록하기" 버튼 → /devices/register

## 임포트 필요한 것
- devicesApi from '@/api/devices'
- Device, DeviceSettings, SensorDataPoint from '@/types'
- useAuth from '@/stores/authStore'
- useToast from '@/components/ui/Toast'
- parseApiError from '@/utils/apiError'
- hoursAgo from '@/utils/date'
- recharts: LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid

완성된 DashboardPage.tsx 코드 전체를 출력해줘.
```

---

## STEP 6 — 기기 관련 3개 페이지

```
Nook 앱의 기기 관련 페이지 3개를 만들어줘.

## 1. src/pages/devices/DevicesPage.tsx — 기기 목록

마운트 시 devicesApi.list() 조회.

레이아웃:
- PageHeader: "기기 관리" + "등록된 기기 N개" + "+ 기기 추가" 버튼 (→ /devices/register)
- 로딩: CardSkeleton 2~3개
- 기기 없음: EmptyState
- 기기 있음: 그리드 (1열 모바일 / 2열 md / 3열 xl)

기기 카드 (각 Device 항목):
- 헤더: 기기명 + StatusBadge
- 내용: 구역 위치, device_key 앞 8자리 + "···", 마지막 접속 시간
- OFFLINE 기기: 연빨간 배경 + 경고 텍스트
- ONLINE 기기: 흰 배경 + 연초록 보더
- 하단 버튼: "설정" (→ /devices/{id}/settings), "삭제" (confirm 후 devicesApi.delete(id))

---

## 2. src/pages/devices/RegisterDevicePage.tsx — 기기 등록

스텝 1: 기기 이름 + 구역(선택) 입력 → devicesApi.register() 호출
스텝 2: 성공 시 발급된 device_key 표시

등록 폼:
- PageHeader: "새 기기 등록"
- 기기 이름 Input (필수, placeholder: "베란다 텃밭 1호")
- 구역 Input (선택, placeholder: "베란다, 거실 등")
- "등록하기" Button
- 에러 Alert

성공 화면:
- 등록 완료 체크 아이콘
- 발급된 device_key 표시 (모노스페이스 폰트, 복사 버튼)
- 복사 성공 시 버튼 텍스트 2초간 "복사됨 ✓"으로 변경
- ESP32 설정 안내 박스:
  "이 키를 ESP32 펌웨어의 DEVICE_KEY 변수에 입력하세요.
   MQTT 토픽: nook/{deviceKey}/sensor"
- "기기 목록으로" 링크

---

## 3. src/pages/devices/DeviceSettingsPage.tsx — 기기 설정

useParams().id로 deviceId 추출.
마운트 시: devicesApi.getSettings(id) 조회.

PageHeader: "기기 설정" + 뒤로가기 링크

섹션 1 — 자동 급수 설정 (Card):
- 작물 종류 (cropType) Input
- 급수 간격 (waterIntervalMin) 숫자 Input (분 단위)
- 급수 시간 (waterDurationSec) 숫자 Input (초 단위)
- 자동 급수 활성 (isActive) 토글 스위치
  토글: 흰색 thumb, 비활성 bg-gray-200, 활성 bg-[var(--color-brand)]
  thumb이 오른쪽으로 이동 (translate-x-5)

섹션 2 — 알림 임계값 (Card):
- 2열 그리드 (모바일 1열)
- 온도 상한 (°C), 온도 하한 (°C), 토양수분 하한 (%), 습도 하한 (%)
- 각각 숫자 Input, 비워두면 null (알림 비활성)
- 섹션 설명: "임계값을 벗어나면 대시보드에 경고가 표시됩니다"

저장: devicesApi.saveSettings(id, {
  cropType, waterIntervalMin, waterDurationSec, isActive,
  temperatureMax, temperatureMin, soilMoistureMin, humidityMin
})
저장 성공: Toast 표시

---

3개 파일 코드를 순서대로 출력해줘.
```

---

## STEP 7 — 설정 페이지 & 라우팅 마무리

```
Nook 앱의 마지막 페이지와 마무리 작업을 해줘.

## 1. src/pages/settings/SettingsPage.tsx — 계정/프로필 설정

useAuth()에서 user 정보 가져옴.

레이아웃:
- 페이지 타이틀: "설정"

섹션 1 — 내 계정 정보 (Card):
- 유저 아바타 (이니셜 원형) + 닉네임 + 이메일
- 정보 rows: 이메일, 닉네임, 권한, 가입일

섹션 2 — 프로필 수정 (Card):
- 닉네임 Input + "저장" Button
- authApi.updateMe(nickname) 호출 후 refreshUser()
- 성공/실패 Toast

섹션 3 — 구독 플랜 (Card):
- 현재 플랜: FREE / BASIC / PRO 표시
- "플랜 업그레이드" 버튼 (추후 구현 — disabled 상태)

---

## 2. src/App.tsx — 라우팅

아래 구조로 App.tsx를 만들어줘:

routes:
- /login → LoginPage
- /signup → SignupPage
- / → redirect to /dashboard
- AppLayout으로 감싸는 보호된 라우트:
  - /dashboard → DashboardPage
  - /devices → DevicesPage
  - /devices/register → RegisterDevicePage
  - /devices/:id/settings → DeviceSettingsPage
  - /settings → SettingsPage

PrivateRoute 컴포넌트:
- useAuth().isLoggedIn 확인
- false면 <Navigate to="/login" replace />

---

## 3. src/components/ui/ErrorBoundary.tsx

클래스형 컴포넌트로 작성.
에러 발생 시 "예상치 못한 오류가 발생했습니다" 메시지 + 새로고침 버튼.

---

## 4. vite.config.ts

alias: { '@': './src' } 설정 포함.
PWA 플러그인 설정 포함 (vite-plugin-pwa).

---

4개 항목 코드를 순서대로 출력해줘.
```

---

## 작업 완료 후 체크리스트

```bash
# 1. 패키지 추가 (recharts)
npm install recharts

# 2. 타입 체크
npx tsc --noEmit

# 3. 린트
npx eslint src --max-warnings 0

# 4. 로컬 실행 확인
npm run dev
```

### 변경하지 않는 파일 (API 레이어 — 건드리지 말 것)

- `src/api/client.ts`
- `src/api/auth.ts`
- `src/api/devices.ts`
- `src/types/index.ts`
- `src/stores/authStore.ts`
- `src/utils/date.ts`
- `src/utils/apiError.ts`
- `vite.config.ts` (STEP 7에서만 수정)
