# Nook — 스마트팜 웹 대시보드

늘봄(Neulbom)의 가정용 IoT 스마트팜 플랫폼 **Nook**의 프론트엔드 프로젝트입니다.  
React PWA(Progressive Web App)로 제작되어 웹 브라우저와 모바일 홈 화면 앱으로 모두 사용 가능합니다.

---

## 목차

1. [사전 준비](#1-사전-준비)
2. [로컬 실행 방법](#2-로컬-실행-방법)
3. [접속 방법](#3-접속-방법)
4. [모바일에서 앱으로 설치하기 (PWA)](#4-모바일에서-앱으로-설치하기-pwa)
5. [주요 개발 명령어](#5-주요-개발-명령어)
6. [프로젝트 구조](#6-프로젝트-구조)
7. [기술 스택](#7-기술-스택)
8. [개발 로드맵](#8-개발-로드맵)

---

## 1. 사전 준비

### 필수 설치

| 도구    | 버전    | 다운로드            |
| ------- | ------- | ------------------- |
| Node.js | 20 이상 | https://nodejs.org  |
| Git     | 최신    | https://git-scm.com |

### Node.js 버전 확인

```bash
node -v   # v20.x.x 이상이어야 함
npm -v    # 10.x.x 이상이어야 함
```

### nook-api 백엔드 필요

로그인, 기기 조회 등 API 기능을 사용하려면 **nook-api**가 먼저 실행되어 있어야 합니다.

- 저장소: `D:\DEV\intelliJ\workspace\nook-api`
- 실행 방법: nook-api README 참고 (`docker compose up -d` 또는 `./gradlew bootRun`)
- API 포트: `http://localhost:8080`

> **화면만 보고 싶다면** nook-api 없이도 개발 서버 실행은 가능합니다. 단, 로그인/데이터 조회 시 API 오류가 발생합니다.

---

## 2. 로컬 실행 방법

### Step 1 — 저장소 클론 (처음 한 번만)

```bash
git clone https://github.com/In-HyeokJang/neulbom-nook-web.git
cd neulbom-nook-web
```

### Step 2 — 의존성 설치 (처음 한 번만)

```bash
npm install
```

### Step 3 — 환경변수 파일 생성 (처음 한 번만)

```bash
# .env.example 파일을 복사해서 .env.local 생성
copy .env.example .env.local
```

> `.env.local`은 git에 올라가지 않습니다. 팀 내에서 별도로 공유받으세요.

### Step 4 — 개발 서버 실행

```bash
npm run dev
```

터미널에 아래처럼 출력되면 성공입니다:

```
  VITE v8.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

---

## 3. 접속 방법

### 브라우저에서 접속

개발 서버 실행 후 브라우저를 열고 아래 주소로 접속합니다.

```
http://localhost:5173
```

### 첫 화면

- 로그인 페이지가 표시됩니다.
- 계정이 없으면 **회원가입** 버튼을 눌러 계정을 먼저 만드세요.
- nook-api의 샘플 데이터 계정: `demo@nook.app` / `password1234` (로컬 개발 환경 한정)

### 같은 WiFi의 스마트폰에서 접속

개발 서버 실행 시 `Network` 주소로 스마트폰에서도 접속 가능합니다.

```
http://192.168.x.x:5173   ← 터미널에 출력된 Network 주소 사용
```

---

## 4. 모바일에서 앱으로 설치하기 (PWA)

이 앱은 **PWA** 방식으로 홈 화면에 앱처럼 설치할 수 있습니다.  
앱스토어 다운로드 없이 브라우저에서 바로 설치됩니다.

> **주의:** PWA 설치는 **빌드 미리보기(`npm run preview`)** 또는 **배포된 실서버**에서만 동작합니다.  
> 개발 서버(`npm run dev`)에서는 Service Worker가 비활성화되어 있어 설치 기능이 작동하지 않습니다.

### 안드로이드 (Chrome)

1. Chrome으로 Nook 주소 접속
2. 주소창 오른쪽 `⋮` 메뉴 탭
3. **"홈 화면에 추가"** 선택
4. 설치 후 홈 화면에 Nook 아이콘 생성

### 아이폰 (Safari)

1. Safari로 Nook 주소 접속
2. 하단 공유 버튼 (사각형 + 화살표) 탭
3. **"홈 화면에 추가"** 선택
4. 설치 후 홈 화면에 Nook 아이콘 생성

> ⚠️ iPhone은 Chrome이 아닌 **Safari**에서만 PWA 설치가 가능합니다.

---

## 5. 주요 개발 명령어

```bash
# 개발 서버 실행 (코드 저장 시 자동 새로고침)
npm run dev

# 타입 오류 검사
npm run typecheck

# 코드 스타일 검사
npm run lint

# 코드 자동 정리 (저장 시 Prettier 적용)
npm run format

# 프로덕션 빌드 (배포용 파일 생성)
npm run build

# 빌드 결과 미리보기 (PWA 기능 포함 테스트)
npm run preview
```

### 빌드 결과물 위치

```
dist/
├── index.html        ← 메인 HTML
├── assets/           ← JS, CSS 번들
├── sw.js             ← Service Worker (오프라인 캐시)
└── manifest.webmanifest  ← PWA 메타 정보
```

---

## 6. 프로젝트 구조

```
nook-web/
├── public/              # 정적 파일 (아이콘, 이미지)
├── src/
│   ├── api/             # Axios HTTP 클라이언트 + API 함수
│   │   ├── client.ts    # Axios 인스턴스 (JWT 자동 주입, Refresh 토큰 처리)
│   │   ├── auth.ts      # 인증 API (로그인, 회원가입, 로그아웃)
│   │   └── devices.ts   # 기기 API (목록, 등록, 센서 데이터, 제어)
│   ├── components/
│   │   ├── layout/      # 공통 레이아웃 (헤더, 탭 네비, 푸터)
│   │   ├── ui/          # 재사용 UI 컴포넌트 (Button, Card, Toast 등)
│   │   └── charts/      # 차트 컴포넌트 (SensorChart)
│   ├── pages/           # 페이지별 컴포넌트
│   │   ├── auth/        # 로그인, 회원가입
│   │   ├── dashboard/   # 메인 대시보드
│   │   ├── devices/     # 기기 목록, 등록, 설정
│   │   └── settings/    # 앱 설정
│   ├── stores/          # 전역 상태 (인증 정보)
│   ├── styles/          # 공통 Tailwind 클래스 상수
│   ├── types/           # TypeScript 타입 정의
│   └── utils/           # 유틸 함수 (날짜 포맷, 에러 파싱)
├── docs/
│   └── daily/           # 개발 일지 (YYYY-MM-DD.md)
├── .env.example         # 환경변수 예시 (실제 값 없음)
├── CLAUDE.md            # Claude Code 설정 및 코딩 규칙
└── vite.config.ts       # Vite 빌드 설정
```

---

## 7. 기술 스택

| 분류          | 기술                       | 역할                         |
| ------------- | -------------------------- | ---------------------------- |
| 언어          | TypeScript                 | 타입 안전성                  |
| UI 프레임워크 | React 19                   | 컴포넌트 기반 UI             |
| 빌드 도구     | Vite 8                     | 빠른 개발 서버 + 번들링      |
| 스타일        | Tailwind CSS v4            | 유틸리티 클래스 CSS          |
| 라우팅        | React Router v7            | SPA 페이지 전환              |
| HTTP          | Axios                      | API 통신 (JWT 자동 처리)     |
| 차트          | Chart.js + react-chartjs-2 | 센서 데이터 시각화           |
| PWA           | vite-plugin-pwa            | 오프라인 캐시 + 홈 화면 설치 |
| 코드 품질     | ESLint + Prettier + Husky  | 커밋 전 자동 검사            |

---

## 8. 개발 로드맵

```
✅ Phase 1~4 : nook-api 백엔드 완성
✅ Phase 5   : React PWA 웹 대시보드 (현재)
              - 로그인/회원가입
              - 대시보드 (센서 카드 + 라인 차트)
              - 기기 목록/등록/설정
              - PWA (홈 화면 설치)
⬜ Phase 6   : 베타 출시 + 실사용자 피드백 수집
⬜ Phase 7   : React Native 앱 (앱스토어 배포)
              - 실사용자 수요 검증 후 진행
              - Google Play Store + Apple App Store 등록
              - React/React Native 문법 80% 호환으로 재사용 가능
```

> **Phase 7 참고:** 지금 배우는 React 문법은 React Native에서 그대로 활용됩니다.  
> 컴포넌트, useState, useEffect, Context API 등 핵심 개념은 완전히 동일합니다.  
> 달라지는 부분은 `<div>` → `<View>`, `<p>` → `<Text>` 같은 HTML 태그 대신 네이티브 컴포넌트를 쓰는 것입니다.

---

## 관련 저장소

| 저장소          | 설명                              |
| --------------- | --------------------------------- |
| `nook-api`      | Spring Boot 백엔드 API 서버       |
| `nook-web`      | React PWA 웹 대시보드 (이 저장소) |
| `nook-firmware` | ESP32 C++ 펌웨어 (Phase 3 이후)   |
