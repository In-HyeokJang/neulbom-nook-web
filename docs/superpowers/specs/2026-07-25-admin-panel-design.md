# 관리자 페이지(Admin Panel) 설계

- 작성일: 2026-07-25
- 대상 저장소: `neulbom-nook-web`(프론트) + `neulbom-nook-api`(백엔드)
- 관련 선행 작업: `neulbom-nook-api/docs/specs/2026-07-25-admin-role-jwt-design.md` (JWT role 심기)

## 1. 배경 & 문제

기존에는 사용자 페이지에서 일반 가입한 뒤 DB에서 `users.role`을 직접 `ADMIN`으로 UPDATE하면 관리자
기능(`/admin/devices` 기기 사전 발급)에 접근하는 구조였다. 그런데 role을 `ADMIN`으로 바꾸면
**로그인 직후 `GET /users/me`가 403으로 막혀 로그인 자체가 실패**한다.

원인은 인가 설정에 있다.

- `SecurityConfig`의 `.anyRequest().hasRole("USER")`가 일반 API 전체에 `ROLE_USER`를 요구한다.
- `JwtAuthenticationFilter`는 토큰의 role로 `ROLE_$role` **하나만** 부여한다.
- **RoleHierarchy(권한 상속)가 없다.** 그래서 `ADMIN` 계정은 `ROLE_ADMIN`만 갖고 `ROLE_USER`가 없어,
  일반 사용자 API에 전부 403을 맞는다. 관리자는 `/admin/**`만 접근 가능하고 정작 일반 화면을 못 쓴다.

즉 "role 바꾸면 관리자 됨"이라는 원래 설계는 맞았고, 빠진 것은 (a) 권한 상속과
(b) 관리자 전용 화면/로그인 체계다. 이 문서는 그 둘을 포함해 관리자 패널을 체계적으로 재정의한다.

## 2. 목표 / 비목표

### 목표

- 관리자 전용 로그인(`/admin/login`) + 소비자와 분리된 관리자 섹션(`/admin/*`).
- 관리자 기능 4종: **운영 대시보드 / 사용자 관리 / 기기·프로비저닝 관리 / 감사 로그**.
- 사용자 관리 부가: **비밀번호 강제 초기화**.
- 아무나 접근 못 하도록 서버 강제 인가 + 하드닝(로그인 실패 잠금, 민감작업 재확인, 관리자 세션 짧게).

### 비목표(이번 범위 제외)

- **기존 DB 전면 재설계 안 함.** 운영 데이터가 있는 `users`/`devices`/`sensor_data` 등은 그대로 둔다.
  신규 테이블은 감사 로그 하나만 추가한다.
- IP 허용목록, 2FA, 관리자 별도 도메인/배포 — 보류(YAGNI, 테스트베드 1인 관리자 기준).
- **공지사항 게시판 — 다음 단계 별도 스펙**(9장 참조). 소비자 화면·푸시가 얽혀 성격이 다르다.

## 3. 아키텍처

단일 Vercel PWA 앱 배포를 유지한다. 인프라 변경 없음.

```
프론트 (하나의 앱, 기존 배포 그대로)
├─ /login, /home, /devices …   소비자 (모바일 PWA, 하단 탭바 · AppLayout)
└─ /admin/login                관리자 전용 로그인 (데스크톱)
   /admin                      관리자 셸 (AdminLayout · 좌측 사이드바, 탭바 없음)
     ├─ /admin            대시보드
     ├─ /admin/users      사용자 관리
     ├─ /admin/devices    기기 + 프로비저닝 (기존 화면 흡수·확장)
     └─ /admin/audit      감사 로그
```

- 관리자 셸 `AdminLayout`은 소비자 `AppLayout`과 완전 분리. 데스크톱 데이터 중심(사이드바 + 넓은 테이블).
- 라우팅 가드: `ProtectedRoute`(인증) → `AdminRoute`(role=ADMIN). 기존 구조 확장. `AdminRoute`는
  비ADMIN을 `/admin/login`으로 돌려보낸다(현재는 `/home`).
- 관리자 인증은 소비자와 **같은 토큰 체계**를 쓰되, `/admin/login` 페이지가 role=ADMIN이 아니면 진입을
  거부한다. 진짜 방어는 서버(`/api/v1/admin/**` = `hasRole(ADMIN)`)에 있고 프론트 가드는 UX용이다.

## 4. 보안 모델

1. **RoleHierarchy 추가** (핵심, 로그인 버그 해결):
   ```kotlin
   @Bean
   fun roleHierarchy(): RoleHierarchy =
       RoleHierarchyImpl.fromHierarchy("ROLE_ADMIN > ROLE_USER")
   ```
   ADMIN이 USER 권한을 상속받아 일반 API도 통과한다. role=ADMIN 계정 로그인이 정상 동작한다.
   `ROLE_DEVICE`(기기 인증 전용)는 상속 사슬에서 제외한다 — 관리자가 기기 전용 권한을 가질 이유가 없고,
   센서 API(`hasAnyRole(USER, DEVICE)`)는 ADMIN>USER로 이미 통과한다.
2. **서버 강제 인가**: `/api/v1/admin/**` 는 `hasRole(ADMIN)`. 프론트 우회해도 서버가 403.
3. **관리자 전용 로그인**: `/admin/login`에서 로그인 후 role≠ADMIN이면 진입 거부(서버 API도 이중 차단).
4. **하드닝 3종**:
   - **로그인 실패 잠금**: 관리자 로그인 연속 실패 시 일시 잠금. 기존 Rate Limiting 확장.
   - **민감작업 재확인**: role 변경·계정 삭제 전 비밀번호 재입력 모달 → `POST /auth/verify-password`.
   - **관리자 세션 짧게**: role=ADMIN의 access token 만료를 짧게(기본 30분). refresh는 유지.
5. **감사 로그**: 모든 관리자 변경 작업을 자동 기록(5장).
6. **정지 계정 로그인 차단**: `AuthService` 로그인 경로에 `is_active` 검사 추가(현재는 `is_deleted`만 확인).

## 5. 데이터 설계

### 5.1 기존 컬럼 재사용 (신규 컬럼 없음)

- 계정 정지/활성: `users.is_active` (V1, 기본 TRUE) 토글.
- 계정 삭제: `users.is_deleted` (V5, 기본 FALSE) 소프트 삭제. **물리 삭제는 관리자 화면 밖**, DBA가 DB에서
  직접(FK 의존 순서대로: sensor_data/device_settings/crop_cycles → device_provisioning 참조해제 →
  subscriptions → devices → password_reset_tokens/settings/refresh_tokens → users).

### 5.2 신규 테이블 — 감사 로그

논리: 관리자(role=ADMIN인 User)가 대상(User/Device)에 행위(Action)를 하고, 각 행위가 감사 로그 1건이 된다.

물리 — `admin_audit_logs` (Flyway `V18__admin_audit_logs.sql`):

| 컬럼        | 타입                               | 설명                                                                                                                               |
| ----------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| id          | UUID PK (`uuid_generate_v4()`)     |                                                                                                                                    |
| admin_id    | UUID NOT NULL REFERENCES users(id) | 수행 관리자                                                                                                                        |
| admin_email | VARCHAR(255) NOT NULL              | 스냅샷(대상 계정이 삭제돼도 추적 유지)                                                                                             |
| action      | VARCHAR(50) NOT NULL               | `USER_ROLE_CHANGE` / `USER_SUSPEND` / `USER_ACTIVATE` / `USER_DELETE` / `USER_PASSWORD_RESET` / `DEVICE_PROVISION` / `ADMIN_LOGIN` |
| target_type | VARCHAR(30)                        | `USER` / `DEVICE` / null                                                                                                           |
| target_id   | UUID                               | 대상 식별자                                                                                                                        |
| detail      | JSONB                              | before/after, 파라미터 등                                                                                                          |
| ip          | VARCHAR(45)                        | 요청 IP                                                                                                                            |
| created_at  | TIMESTAMPTZ NOT NULL DEFAULT NOW() |                                                                                                                                    |

인덱스: `(created_at DESC)`, `(admin_id)`, `(action)`.

## 6. 백엔드 API

전부 `/api/v1/admin/**`, `hasRole(ADMIN)`. 변경 작업은 감사 로그를 남긴다.

```
GET    /admin/stats                 대시보드 통계(가입자 수/활성/기기 수/프로비저닝 현황/최근 가입)
GET    /admin/users?query=&page=    사용자 목록/검색(이메일·닉네임·이름)
GET    /admin/users/{id}            사용자 상세
PATCH  /admin/users/{id}/role       role 변경             (민감 → 재인증)
PATCH  /admin/users/{id}/status     정지/활성(is_active)
POST   /admin/users/{id}/password-reset  비밀번호 강제 초기화(임시 비번 발급 또는 재설정 토큰)
DELETE /admin/users/{id}            소프트 삭제(is_deleted) (민감 → 재인증)
GET    /admin/devices?query=        전체 기기 목록(+소유자/상태)
POST   /admin/devices               프로비저닝 배치 발급(기존 유지)
GET    /admin/provisionings         발급 배치/claim 현황
GET    /admin/audit-logs?action=&adminId=&page=   감사 로그 조회
POST   /auth/verify-password        민감작업 재인증(현재 로그인 관리자 비밀번호 확인)
```

- 감사 기록은 컨트롤러 공통 처리(인터셉터 또는 AOP)로 중복 없이 남긴다.
- 비밀번호 강제 초기화 기본 방식: **기존 `password_reset_tokens` 재사용해 재설정 토큰을 발급**하고,
  관리자 화면에 재설정 링크/코드를 1회 노출한다(관리자가 사용자에게 전달). 임시 비밀번호 직접 생성 방식은
  쓰지 않는다(평문 비밀번호가 관리자 화면·전달 경로에 남는 위험 회피).

## 7. 프론트엔드

- `AdminLoginPage` — 전용 로그인(데스크톱, 소비자와 톤 구분). 성공 후 role≠ADMIN이면 거부.
- `AdminLayout` — 좌측 사이드바 셸(대시보드/사용자/기기/감사). 소비자 `AppLayout`과 분리.
- `AdminDashboardPage` — 통계 카드.
- `AdminUsersPage` — 검색 + 테이블 + 행 액션(role 변경/정지/삭제/비번 초기화), 재인증 모달.
- `AdminDevicesPage`(기존 확장) — 전체 기기 목록 + 프로비저닝 배치 발급 통합.
- `AdminAuditPage` — 감사 로그 테이블 + 필터(action/기간).
- `api/admin.ts` 확장, 관리자용 타입 `types/index.ts` 추가.

스타일 규칙(엄수): 루트 `DESIGN.md` 토큰 사용, CSS Modules(`*.module.css` + `className`), 인라인 style 금지,
아이콘은 `<Icon>`만(이모지 금지), 텍스트 11px 미만 금지. 관리자 화면은 데스크톱 우선, 태블릿까지 반응형.

## 8. 구현 순서

1. **백엔드 보안 코어** — RoleHierarchy 수정(→ 로그인 즉시 복구), `AuthService` is_active 검사,
   `V18__admin_audit_logs.sql`.
2. **백엔드 admin API** — users/devices/stats/audit + verify-password + 감사 기록 공통 처리.
3. **프론트 관리자 셸/로그인/대시보드** — `AdminLayout`, `AdminLoginPage`, `AdminDashboardPage`, 라우팅/가드.
4. **프론트 사용자/기기/감사 화면** — `AdminUsersPage`, `AdminDevicesPage`(확장), `AdminAuditPage`.
5. **하드닝** — 로그인 실패 잠금, 재인증 모달, 관리자 짧은 세션.
6. **QA/E2E 스모크** — 인가/잠금/정지·삭제·감사 검증(9.1).

## 9. 검증 관점(팀 롤)

- **PM**: 범위 = 4기능 + 비번 초기화, 1인 관리자/테스트베드. IP허용목록·2FA·공지 보류.
- **디자이너/퍼블리셔**: 데스크톱 데이터 밀도 UI, 그린 시스템 재사용, CSS Modules, 11px 금지.
- **백엔드**: RoleHierarchy, admin 컨트롤러, 감사 공통 처리, is_active 로그인 검사.
- **DBA**: V18 마이그레이션 + 인덱스, 기존 컬럼 재사용, 물리삭제는 수동 절차 문서화.
- **인프라**: 배포 변화 없음(단일 Vercel + EC2), 관리자 세션 만료 env 추가.
- **QA(9.1)**:
  - USER 계정으로 `/admin/**` 호출 → 403.
  - role=ADMIN 로그인 → 일반 API도 정상(200), 관리자 API 정상.
  - 관리자 로그인 연속 실패 → 잠금.
  - 정지(is_active=false)·소프트삭제(is_deleted=true) 계정 → 로그인 차단.
  - role 변경/삭제 시 재인증 요구, 감사 로그 1건 기록 확인.

## 10. 다음 단계(별도 스펙 예정): 공지사항

관리자가 공지사항을 게시하고 사용자에게 노출하는 기능. 이번 범위에서 제외하되 이어서 진행한다.

- 이번에 만드는 관리자 셸/인증/감사로그 위에 관리자측 CRUD만 얹으면 되어 재사용성이 높다.
- **추후 네이티브 앱 배포와 호환**: 공지 목록/상세는 REST API 하나로 웹·앱이 동일하게 소비한다.
  플랫폼별로 갈리는 것은 "공지 푸시"뿐(웹 Web Push vs 앱 FCM/APNs)이며, 그 알림 레이어만 앱 시점에 추가한다.
  지금 데이터/조회 모델을 제대로 잡아두면 앱에서 재개발 없이 이어진다.
- 신규 테이블 `announcements`(제목/본문/게시상태/게시기간/작성자), 소비자 조회 화면, (선택) 읽음 처리.
