# Nook 배포 가이드

단계별 배포 전략입니다. 로컬 → IP 베타 → 도메인 정식 순으로 진행합니다.

---

## 단계별 전략

| 단계      | 환경        | 방법                     | 시점             |
| --------- | ----------- | ------------------------ | ---------------- |
| **1단계** | 로컬        | localhost끼리 연결       | 지금             |
| **2단계** | IP 베타     | Oracle Cloud IP + Vercel | 사용자 테스트 시 |
| **3단계** | 도메인 정식 | 도메인 구매 + HTTPS      | 수요 검증 후     |

---

## 1단계 — 로컬 개발 (지금)

### 구조

```
브라우저 → http://localhost:5173 (nook-web, Vite 개발 서버)
                    ↓ /api/* 요청 자동 프록시
           http://localhost:8080 (nook-api, Spring Boot)
                    ↓
           localhost:5432 (PostgreSQL)
           localhost:1883 (EMQX MQTT)
```

### 핵심: Vite 프록시

`vite.config.ts`에 이미 설정되어 있음:

```typescript
server: {
  proxy: {
    '/api': { target: 'http://localhost:8080', changeOrigin: true }
  }
}
```

→ React에서 `/api/v1/auth/login` 호출 시 자동으로 `http://localhost:8080/api/v1/auth/login`으로 전달.  
→ **CORS 문제 없음** (브라우저 입장에서는 같은 localhost:5173에 요청하는 것처럼 보임)

### 실행 순서

**터미널 1 — nook-api 실행**

```bash
cd D:\DEV\intelliJ\workspace\nook-api

# 방법 A: Docker로 전체 실행 (PostgreSQL + EMQX + nook-api 한번에)
docker compose up -d

# 방법 B: DB는 Docker, 앱은 직접 실행 (코드 수정 시 빠름)
docker compose up -d postgres emqx
./gradlew bootRun
```

**터미널 2 — nook-web 실행**

```bash
cd D:\DEV\intelliJ\workspace\nook-web
npm run dev
```

**브라우저 접속**

```
http://localhost:5173
```

### 확인 체크리스트

- [ ] `docker ps` — postgres, emqx 컨테이너 실행 중
- [ ] `http://localhost:8080/actuator/health` — `{"status":"UP"}` 응답
- [ ] `http://localhost:5173` — 로그인 화면 표시
- [ ] 회원가입 → 로그인 → 대시보드 진입 성공

---

## 2단계 — IP 베타 배포 (도메인 없이)

### 구조

```
사용자 브라우저
    │
    ├─ https://nook-xxx.vercel.app  ← Vercel (nook-web 자동 배포)
    │
    └─ http://123.456.789.0:8080   ← Oracle Cloud VM 공인 IP (nook-api)
              │
         Docker Compose
           ├── nook-api (:8080)
           ├── postgres (:5432, 외부 비공개)
           └── emqx (:1883/:8883)
```

> **주의:** 도메인 없이 IP를 직접 쓰면 HTTPS가 없어 HTTP로만 동작합니다.  
> Chrome에서 http:// API 호출 시 Mixed Content 경고가 발생할 수 있습니다.  
> 이 경우 nook-web도 Vercel 대신 Oracle VM에서 같이 서빙하면 해결됩니다.

### nook-web — Vercel 배포

**Vercel 환경변수 설정** (Vercel 대시보드 → Settings → Environment Variables):

```
VITE_API_BASE_URL = http://123.456.789.0:8080/api/v1
```

> 나중에 도메인 구매 시 이 값만 `https://api.nook.app/api/v1` 으로 바꾸면 됨.

### nook-api — Oracle Cloud VM 배포

**VM에서 실행:**

```bash
# 저장소 클론 (처음 한 번)
git clone https://github.com/In-HyeokJang/neulbom-nook-api.git
cd neulbom-nook-api

# .env 파일 생성 (.env.example 참고해서 실제 값 입력)
cp .env.example .env
nano .env

# Docker 이미지 빌드 + 실행
./gradlew build -x test
docker build -t nook-api:latest .
docker compose up -d
```

**Oracle Cloud 방화벽 포트 오픈** (VM → Security List):

```
8080/tcp   ← nook-api HTTP
1883/tcp   ← MQTT (ESP32 통신)
8883/tcp   ← MQTT TLS
```

### nook-api CORS 설정 수정 (IP 허용)

`application-prod.yml` 또는 `SecurityConfig.kt` 에 Vercel 도메인 추가:

```yaml
# application-prod.yml
cors:
  allowed-origins:
    - http://localhost:5173
    - https://nook-xxx.vercel.app # Vercel 자동 생성 도메인
    - https://nook-web.vercel.app # 커스텀 Vercel 도메인 (설정 시)
```

### IP 베타 단계 한계

- HTTP라서 브라우저 경고 가능 (Mixed Content)
- IP가 바뀌면 Vercel 환경변수 다시 설정 필요
- Oracle Cloud Free Tier VM은 IP가 고정이므로 실제로는 잘 안 바뀜

---

## 3단계 — 도메인 정식 배포

### 도메인 구매 후 DNS 설정

```
도메인 예시: nook.app

DNS A 레코드:
  nook.app       → Vercel (자동 연결, Vercel 대시보드에서 설정)
  api.nook.app   → 123.456.789.0 (Oracle Cloud VM 공인 IP)
```

### Caddy가 HTTPS 자동 처리

```
# Caddyfile (Oracle VM에서)
api.nook.app {
    reverse_proxy nook-api:8080
}
```

→ `api.nook.app` 접속 시 Let's Encrypt 인증서 자동 발급 → HTTPS 완성

### 환경변수 업데이트

```
# Vercel 환경변수
VITE_API_BASE_URL = https://api.nook.app/api/v1   ← http → https, IP → 도메인

# nook-api CORS 추가
- https://nook.app
- https://www.nook.app
```

### 도메인 구매 추천

| 서비스               | 특징                                 |
| -------------------- | ------------------------------------ |
| Cloudflare Registrar | 가장 저렴 (원가 판매), DNS 관리 편함 |
| Namecheap            | 저렴, .app 도메인 지원               |
| GoDaddy              | 한국어 지원, 비쌈                    |

> `.app` 도메인은 HTTPS 필수 강제 도메인이라 보안상 좋음.  
> `.com` 은 저렴하고 범용적.

---

## 요약 — 단계별 변경 사항

| 항목          | 1단계 로컬      | 2단계 IP 베타     | 3단계 도메인 |
| ------------- | --------------- | ----------------- | ------------ |
| nook-web 주소 | localhost:5173  | Vercel 자동 URL   | nook.app     |
| nook-api 주소 | localhost:8080  | 123.x.x.x:8080    | api.nook.app |
| HTTPS         | ❌              | ❌ (경고 가능)    | ✅ 자동      |
| CORS 설정     | 불필요 (프록시) | Vercel URL 추가   | 도메인 추가  |
| 환경변수 변경 | 없음            | VITE_API_BASE_URL | URL 업데이트 |
