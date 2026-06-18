# Nook Web — Claude AI 디자인 리디자인 프롬프트

React 19 + TypeScript + Vite 8 + Tailwind CSS v4 기반 프로젝트를  
Claude AI (claude.ai) 디자인 언어로 리디자인하기 위한 단계별 프롬프트 모음.

**작업 원칙**

- 단계별로 하나씩 진행
- 각 단계 완료 후 `npm run typecheck` 확인
- 로직 / TypeScript 타입 / API 호출은 절대 변경하지 말 것

---

## 1단계 — 디자인 시스템 & 글로벌 CSS

```
나는 React 19 + TypeScript + Vite 8 + Tailwind CSS v4 프로젝트를 리디자인하려고 해.
Claude AI (claude.ai) 웹앱의 디자인 언어를 참고해서 색상 시스템과 전역 CSS를 만들어줘.

[Claude AI 디자인 특징]
- 배경: 따뜻한 크림/오프화이트 (#FAF9F7 계열)
- 사이드바: 배경보다 살짝 어두운 크림
- 텍스트: 진한 차콜 (#1a1a1a, #374151)
- 강조색: 따뜻한 오렌지/테라코타 (#CC785C 계열) — Claude 브랜드 컬러
- 카드/컴포넌트: 흰색, 매우 미묘한 테두리, 그림자 거의 없음
- 폰트: Inter 또는 clean sans-serif, 편안한 자간
- 전체적으로 미니멀, 여백 충분, 장식 없음

[현재 파일: src/index.css]
@import 'tailwindcss';
@theme { ... } /* 현재 초록 계열 팔레트 */

[요청]
Tailwind CSS v4 기준으로 @theme {} 블록에 Claude AI 스타일의 색상 토큰을 정의해줘.
body 기본 폰트, 배경색, 텍스트 색상도 설정해줘.
```

---

## 2단계 — AppLayout (헤더 + 사이드바 + 모바일 탭)

```
[프로젝트 정보]
- React 19 + TypeScript + React Router v7
- 현재 레이아웃: 전체 너비 sticky 헤더(56px) + 좌측 접이식 사이드바(220px) + 모바일 하단 탭

[현재 AppLayout.tsx 핵심 구조]
- NAV_ITEMS: 대시보드 / 기기 관리 / 설정
- 헤더: 사이드바 토글 버튼 + Nook 로고 + 페이지 타이틀 + 우측 계정 드롭다운(닉네임 이니셜 아바타, 로그아웃)
- 사이드바: width 220px↔0 CSS transition 애니메이션, sticky 포지셔닝
- 모바일: 하단 fixed 탭 네비게이션

[Claude AI 디자인 요청]
위 기능을 그대로 유지하면서 Claude AI 디자인으로 스타일을 바꿔줘:
- 헤더: 크림 배경, 얇은 하단 보더, 로고는 텍스트만
- 사이드바: 배경보다 미묘하게 다른 크림, 네비 아이템은 활성 시 오렌지 강조
- 드롭다운: 깔끔한 카드, 아바타는 오렌지 계열
- 모바일 탭: 활성 시 오렌지 인디케이터
- TypeScript 타입, 로직, 훅은 절대 변경하지 말 것
```

---

## 3단계 — 공통 UI 컴포넌트 (Button, Card, Input, Badge)

```
[프로젝트] React 19 + TypeScript + Tailwind CSS v4
Claude AI 디자인 스타일로 공통 컴포넌트 4개를 다시 만들어줘.

[Button.tsx — 현재 variant]
primary(초록), info(파랑), secondary(회색), danger(빨강), ghost
→ 현재는 아웃라인(outline) 스타일

[요청 — Button]
primary: 오렌지/테라코타 배경 (#CC785C 계열), 흰 텍스트
secondary: 크림/오프화이트 배경, 차콜 텍스트, 미묘한 테두리
danger: 빨강 (유지)
ghost: 텍스트만, hover 시 크림 배경
size: sm / md / lg (현재 구조 유지)
loading prop: 스피너 (현재 구조 유지)

[Card.tsx — 현재 구조]
Card / CardHeader / CardTitle / CardBody 4개 export

[요청 — Card]
흰색 배경, 매우 미묘한 테두리(#E5E3DF 계열), 그림자 없거나 아주 미묘하게
CardHeader는 하단 구분선만

[Input.tsx]
Claude AI 스타일: 크림 배경 input, 포커스 시 오렌지 ring

[StatusBadge.tsx]
ONLINE: 초록 계열 유지 / OFFLINE: 빨강 계열 유지 — 색상만 더 세련되게

인터페이스(Props 타입), export 이름은 절대 변경하지 말 것.
```

---

## 4단계 — 로그인 / 회원가입 페이지

```
[프로젝트] React 19 + TypeScript + React Router v7 + Axios
Claude AI 디자인 스타일로 LoginPage와 SignupPage를 만들어줘.

[라우팅] /login, /signup
[API 호출] authApi.login(email, password), authApi.signup(email, password, nickname)
[성공 후] navigate('/dashboard')
[에러 처리] parseApiError(err, '기본 메시지')로 한국어 에러 메시지

[디자인 요청]
- 화면 중앙 카드 형식 (데스크톱), 모바일은 full 화면
- 상단: Nook 텍스트 로고 + "스마트 화분 관리" 서브타이틀
- 폼: 이메일, 비밀번호 (회원가입은 닉네임 추가)
- 버튼: primary variant 사용
- 하단: "계정이 없으신가요? 회원가입" 링크
- 배경: 크림/오프화이트
- 카드: 흰색, 미묘한 그림자

기존 로직 (useState, handleSubmit, navigate, parseApiError) 유지하고 스타일만 변경.
```

---

## 5단계 — 대시보드 페이지

```
[프로젝트] React 19 + TypeScript + Tailwind CSS v4
Claude AI 디자인으로 DashboardPage를 리디자인해줘.

[현재 기능 — 유지 필수]
- devicesApi.list()로 기기 목록 로드
- 기기 여러 개면 탭으로 전환
- 선택 기기: 상태 카드(온라인/오프라인), 즉시 물주기 버튼
- 센서 4종 카드: 온도, 습도, 토양수분, 조도 (클릭 시 차트 전환)
- LED / 팬 토글 버튼 (낙관적 UI 업데이트)
- SensorChart 컴포넌트 (변경 금지)
- 30초 폴링 / 5분 차트 갱신 인터벌 로직 (변경 금지)

[디자인 요청]
- 인사 헤더: "안녕하세요, {nickname} 님" — 크림 배경, 큰 타이틀
- 기기 상태 카드: 흰색 카드, 좌측 오렌지 액센트 보더 (온라인) / 회색 (오프라인)
- 센서 카드: 2열(모바일) / 4열(데스크톱), 흰색 카드, 활성 시 오렌지 하이라이트
- 물주기 버튼: primary(오렌지), 기기 오프라인 시 disabled
- LED/팬: 토글 UI, ON=오렌지, OFF=회색
- 경고(warn): 빨강 배지
```

---

## 6단계 — 기기 관리 페이지들

```
[프로젝트] React 19 + TypeScript + Tailwind CSS v4
Claude AI 디자인으로 3개 페이지를 리디자인해줘.

[1] DevicesPage (/devices)
- devicesApi.list()로 기기 카드 그리드 (1열→2열→3열 반응형)
- 기기 카드: 이름, 상태 배지, 위치, 마지막 접속
- 버튼: 설정(secondary), 삭제(danger/ghost)
- 우상단: "+ 기기 추가" 버튼

[2] RegisterDevicePage (/devices/register)
- 기기 이름, 구역 입력 폼
- 등록 성공 시 생성된 deviceKey 표시 + 클립보드 복사 버튼
- 안내 박스: ESP32 연결 순서

[3] DeviceSettingsPage (/devices/:id/settings)
- 자동 급수: 간격(분), 지속시간(초), 활성화 토글
- 알림 임계값: 온도 상한/하한, 토양수분 하한, 습도 하한 (2열 그리드)
- 저장 버튼 (primary)

[디자인]
- 페이지 타이틀 + 서브타이틀 패턴 일관성
- 카드 내 폼 섹션 구조
- 기기 카드: 오프라인 시 회색조 처리
- 로직, API 호출, TypeScript 타입 변경 금지
```

---

## 7단계 — 설정 페이지 + 마무리 정합성 검토

```
[프로젝트] React 19 + TypeScript + Tailwind CSS v4
Claude AI 디자인으로 SettingsPage를 리디자인하고, 전체 정합성을 체크해줘.

[SettingsPage 현재 기능]
- 계정 정보 표시: 이메일, 닉네임, 가입일 (dl/dt/dd 구조)
- 프로필 수정: 닉네임 입력 + 저장 버튼
- authApi.updateMe(nickname) 호출

[디자인 요청]
- 섹션 카드 2개: "계정 정보" / "프로필 수정"
- 정보 행: 레이블(좌) + 값(우) 정렬
- 닉네임 input: Claude AI 스타일

[정합성 체크 요청]
위 1~6단계 작업 완료 후 아래를 확인해줘:
1. 색상 토큰이 모든 컴포넌트에서 일관되게 사용됐는지
2. 버튼 variant가 기능에 맞게 적용됐는지 (저장=primary, 삭제=danger)
3. 반응형 breakpoint가 모든 페이지에서 동작하는지 (320px / 768px / 1024px)
4. TypeScript any 타입 없는지
5. console.log 없는지
```

---

## 변경하지 말아야 할 것들

| 파일                                    | 이유                     |
| --------------------------------------- | ------------------------ |
| `src/api/client.ts`                     | Axios 인터셉터, JWT 로직 |
| `src/api/auth.ts`                       | API 함수 시그니처        |
| `src/api/devices.ts`                    | API 함수 시그니처        |
| `src/types/index.ts`                    | TypeScript 타입 정의     |
| `src/stores/authStore.ts`               | 인증 상태 관리           |
| `src/utils/apiError.ts`                 | 에러 파싱 유틸           |
| `src/utils/date.ts`                     | 날짜 유틸                |
| `src/components/charts/SensorChart.tsx` | Chart.js 설정            |
| `src/App.tsx`                           | 라우팅 구조              |
| `vercel.json`                           | 배포 설정                |
