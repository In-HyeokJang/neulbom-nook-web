# 관리자 대시보드 통계 + 감사로그 조회 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development (권장) 또는 executing-plans. 스텝은 체크박스(`- [ ]`).
> **재개 안내:** /clear 후 새 세션에서 "이 계획 실행해줘"라고 하면 이 문서만으로 이어서 구현 가능. api·web BASE는 착수 시 각 repo `git rev-parse --short HEAD`로 다시 확인할 것(값이 바뀌었을 수 있음).

**Goal:** 관리자가 대시보드에서 가입자·기기·프로비저닝 통계를 한눈에 보고, 감사로그(누가 언제 무엇을 했나)를 조회할 수 있게 한다. admin 스펙 §6(Plan 3)의 나머지.

**Architecture:** api에 조회 전용 `GET /admin/stats` + `GET /admin/audit-logs`(액션 필터·페이징)를 추가하고, web `AdminLayout`에 "대시보드/감사로그" 네비 + 두 화면을 얹는다. 감사 테이블·기록(`AdminAuditLog`+`record`)은 이미 있으므로 조회만 붙인다.

**Tech Stack:** Kotlin/Spring Boot + JPA (api) · React 19 + TS + CSS Modules (web).

**정본 설계:** [`docs/superpowers/specs/2026-07-25-admin-panel-design.md`](../specs/2026-07-25-admin-panel-design.md) §5~6.

## Global Constraints

- 로컬 게이트(api): `./gradlew compileKotlin compileTestKotlin` + 관련 단위테스트(`./gradlew test --tests "..."`). 통합/native는 배포 후(로컬 Docker 없음, 보고 명시). 테스트는 **plain Mockito**(@Mock+MockitoExtension+`when`), 엔티티는 실제 인스턴스.
- 게이트(web): `npx tsc --noEmit` + `npm run lint` 0에러. **`npm run format` 금지**(손정렬). 인라인 `style={{}}` 금지(CSS Modules), `any` 금지, 이모지 UI 금지(`<Icon>`만), 11px 미만 금지. 데스크톱 우선.
- 커밋만, push 금지. api·web 브랜치 `dev`. `git add`는 명시 파일만. 이모지(코드/커밋) 금지.
- 보안: 전 엔드포인트 `hasRole(ADMIN)`(기존 `/api/v1/admin/**` 규칙이 커버, SecurityConfig 수정 불필요). 조회 전용이라 감사 기록 안 남김.
- **스탯 타일은 dataviz 스킬 가이드를 따라** 일관되게(색·정렬·대비). 차트 라이브러리 없이 타일만(MVP).

## 파일 구조

**api (`/d/workspace/neulbom-api/neulbom-nook-api`)** — 전부 `domain/admin` 패키지

- Modify: `.../user/UserRepository.kt` (count 메서드), `.../device/DeviceRepository.kt`, `.../device/DeviceProvisioningRepository.kt`
- Create: `.../admin/dto/AdminStatsResponse.kt`, `.../admin/AdminStatsService.kt`, `.../admin/AdminStatsController.kt`
- Modify: `.../admin/AdminAuditLogRepository.kt` (액션 필터 쿼리)
- Create: `.../admin/dto/AdminAuditLogResponse.kt`, `.../admin/AdminAuditQueryService.kt`, `.../admin/AdminAuditLogController.kt`
- Test: `.../admin/AdminStatsServiceTest.kt`, `.../admin/AdminAuditQueryServiceTest.kt`

**web (`/d/workspace/neulbom-web/neulbom-nook-web`)**

- Modify: `src/types/index.ts`, `src/api/admin.ts`, `src/components/layout/AdminLayout.tsx`(+css), `src/App.tsx`, `src/components/ui/Icon.tsx`(아이콘)
- Create: `src/pages/admin/AdminDashboardPage.tsx`(+css), `src/pages/admin/AdminAuditPage.tsx`(+css)

---

# Phase A — api

### Task 1: GET /admin/stats

**Files:** repo 3개(count) / `dto/AdminStatsResponse.kt` / `AdminStatsService.kt` / `AdminStatsController.kt` / `AdminStatsServiceTest.kt`

**Interfaces (Produces):** `GET /api/v1/admin/stats` → `ApiResponse<AdminStatsResponse(totalUsers, activeUsers, suspendedUsers, activeDevices, provisioningIssued, provisioningClaimed, provisioningUnclaimed, recentSignups7d)>` (모두 Long)

- [ ] **Step 1: 단위테스트(Mockito, mock repo → DTO 검증)** `AdminStatsServiceTest.kt`

```kotlin
package com.neulbom.nook.api.domain.admin

import com.neulbom.nook.api.domain.device.DeviceProvisioningRepository
import com.neulbom.nook.api.domain.device.DeviceRepository
import com.neulbom.nook.api.domain.user.UserRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.Mock
import org.mockito.Mockito.`when`
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.any

@ExtendWith(MockitoExtension::class)
class AdminStatsServiceTest {
    @Mock lateinit var userRepository: UserRepository
    @Mock lateinit var deviceRepository: DeviceRepository
    @Mock lateinit var provisioningRepository: DeviceProvisioningRepository

    @Test
    fun `stats는 정지수·미등록수를 뺄셈으로 채운다`() {
        val service = AdminStatsService(userRepository, deviceRepository, provisioningRepository)
        `when`(userRepository.countByIsDeletedFalse()).thenReturn(10L)
        `when`(userRepository.countByIsActiveTrueAndIsDeletedFalse()).thenReturn(7L)
        `when`(userRepository.countByCreatedAtAfterAndIsDeletedFalse(any())).thenReturn(3L)
        `when`(deviceRepository.countByIsActiveTrue()).thenReturn(4L)
        `when`(provisioningRepository.count()).thenReturn(20L)
        `when`(provisioningRepository.countByClaimedAtIsNotNull()).thenReturn(12L)

        val r = service.stats()
        assertEquals(10L, r.totalUsers); assertEquals(7L, r.activeUsers); assertEquals(3L, r.suspendedUsers)
        assertEquals(4L, r.activeDevices)
        assertEquals(20L, r.provisioningIssued); assertEquals(12L, r.provisioningClaimed); assertEquals(8L, r.provisioningUnclaimed)
        assertEquals(3L, r.recentSignups7d)
    }
}
```

(mockito-kotlin의 `any()`가 없으면 `org.mockito.ArgumentMatchers.any()` 사용. 기존 테스트 스타일 확인 후 맞출 것.)

- [ ] **Step 2: 실패 확인** `./gradlew compileTestKotlin` → 미정의로 FAIL.

- [ ] **Step 3: repo count 메서드 추가**
      `UserRepository.kt`:

```kotlin
import java.time.OffsetDateTime
    fun countByIsDeletedFalse(): Long
    fun countByIsActiveTrueAndIsDeletedFalse(): Long
    fun countByCreatedAtAfterAndIsDeletedFalse(createdAt: OffsetDateTime): Long
```

`DeviceRepository.kt`:

```kotlin
    fun countByIsActiveTrue(): Long
```

`DeviceProvisioningRepository.kt`:

```kotlin
    fun countByClaimedAtIsNotNull(): Long
```

- [ ] **Step 4: DTO** `dto/AdminStatsResponse.kt`

```kotlin
package com.neulbom.nook.api.domain.admin.dto

data class AdminStatsResponse(
    val totalUsers: Long,
    val activeUsers: Long,
    val suspendedUsers: Long,
    val activeDevices: Long,
    val provisioningIssued: Long,
    val provisioningClaimed: Long,
    val provisioningUnclaimed: Long,
    val recentSignups7d: Long,
)
```

- [ ] **Step 5: 서비스** `AdminStatsService.kt`

```kotlin
package com.neulbom.nook.api.domain.admin

import com.neulbom.nook.api.domain.admin.dto.AdminStatsResponse
import com.neulbom.nook.api.domain.device.DeviceProvisioningRepository
import com.neulbom.nook.api.domain.device.DeviceRepository
import com.neulbom.nook.api.domain.user.UserRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime

/** 관리자 대시보드 통계 집계(조회 전용). */
@Service
@Transactional(readOnly = true)
class AdminStatsService(
    private val userRepository: UserRepository,
    private val deviceRepository: DeviceRepository,
    private val provisioningRepository: DeviceProvisioningRepository,
) {
    fun stats(): AdminStatsResponse {
        val total = userRepository.countByIsDeletedFalse()
        val active = userRepository.countByIsActiveTrueAndIsDeletedFalse()
        val issued = provisioningRepository.count()
        val claimed = provisioningRepository.countByClaimedAtIsNotNull()
        return AdminStatsResponse(
            totalUsers = total,
            activeUsers = active,
            suspendedUsers = total - active,
            activeDevices = deviceRepository.countByIsActiveTrue(),
            provisioningIssued = issued,
            provisioningClaimed = claimed,
            provisioningUnclaimed = issued - claimed,
            recentSignups7d = userRepository.countByCreatedAtAfterAndIsDeletedFalse(OffsetDateTime.now().minusDays(7)),
        )
    }
}
```

- [ ] **Step 6: 컨트롤러** `AdminStatsController.kt` (AdminUserController 패턴)

```kotlin
package com.neulbom.nook.api.domain.admin

import com.neulbom.nook.api.domain.admin.dto.AdminStatsResponse
import com.neulbom.nook.api.global.response.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/** 관리자 대시보드 통계. ADMIN 전용(SecurityConfig가 /admin/** 게이트). */
@Tag(name = "Admin Stats", description = "관리자 대시보드 통계")
@RestController
@RequestMapping("/api/v1/admin/stats")
class AdminStatsController(private val adminStatsService: AdminStatsService) {
    @GetMapping
    fun stats(): ApiResponse<AdminStatsResponse> = ApiResponse.ok(adminStatsService.stats())
}
```

- [ ] **Step 7: 게이트** `./gradlew compileKotlin compileTestKotlin && ./gradlew test --tests "*AdminStatsServiceTest"` → 컴파일+테스트 통과.
- [ ] **Step 8: 커밋** `git add`(위 파일들) → `git commit -m "feat(admin): 대시보드 통계 GET /admin/stats"`

---

### Task 2: GET /admin/audit-logs (액션 필터·페이징)

**Files:** `AdminAuditLogRepository.kt`(필터 쿼리) / `dto/AdminAuditLogResponse.kt` / `AdminAuditQueryService.kt` / `AdminAuditLogController.kt` / `AdminAuditQueryServiceTest.kt`

**Interfaces:** `GET /api/v1/admin/audit-logs?action=&page=&size=` → `ApiResponse<Page<AdminAuditLogResponse(id, adminEmail, action, targetType?, targetId?, detail?, ip?, createdAt)>>`, 최신순.

- [ ] **Step 1: 단위테스트** `AdminAuditQueryServiceTest.kt` — 액션 null이면 findAll, 있으면 findByAction 호출 + DTO 매핑 검증(Mockito, `PageImpl`로 stub). 기존 테스트 스타일 따라 작성. 핵심 검증: 반환 `content[0].action == "USER_DELETE"`, `adminEmail` 매핑.
- [ ] **Step 2: 실패 확인** `./gradlew compileTestKotlin` → FAIL.
- [ ] **Step 3: 리포지토리 필터 쿼리** `AdminAuditLogRepository.kt`에 추가(기존 `findAllByOrderByCreatedAtDesc` 유지):

```kotlin
    fun findByActionOrderByCreatedAtDesc(action: AuditAction, pageable: Pageable): Page<AdminAuditLog>
```

- [ ] **Step 4: DTO** `dto/AdminAuditLogResponse.kt`

```kotlin
package com.neulbom.nook.api.domain.admin.dto

import com.neulbom.nook.api.domain.admin.AdminAuditLog
import java.time.OffsetDateTime
import java.util.UUID

data class AdminAuditLogResponse(
    val id: UUID,
    val adminEmail: String,
    val action: String,
    val targetType: String?,
    val targetId: UUID?,
    val detail: String?,
    val ip: String?,
    val createdAt: OffsetDateTime,
) {
    companion object {
        fun from(l: AdminAuditLog) = AdminAuditLogResponse(
            id = l.id!!, adminEmail = l.adminEmail, action = l.action.name,
            targetType = l.targetType, targetId = l.targetId, detail = l.detail, ip = l.ip, createdAt = l.createdAt,
        )
    }
}
```

- [ ] **Step 5: 서비스** `AdminAuditQueryService.kt`

```kotlin
package com.neulbom.nook.api.domain.admin

import com.neulbom.nook.api.domain.admin.dto.AdminAuditLogResponse
import com.neulbom.nook.api.global.exception.BusinessException
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/** 관리자 감사로그 조회(조회 전용). action 필터는 선택. */
@Service
@Transactional(readOnly = true)
class AdminAuditQueryService(
    private val repository: AdminAuditLogRepository,
) {
    fun list(action: String?, pageable: Pageable): Page<AdminAuditLogResponse> {
        val page = if (action.isNullOrBlank()) {
            repository.findAllByOrderByCreatedAtDesc(pageable)
        } else {
            val parsed = runCatching { AuditAction.valueOf(action) }.getOrElse {
                throw BusinessException("INVALID_ACTION", "알 수 없는 감사 action입니다.", HttpStatus.BAD_REQUEST)
            }
            repository.findByActionOrderByCreatedAtDesc(parsed, pageable)
        }
        return page.map(AdminAuditLogResponse::from)
    }
}
```

- [ ] **Step 6: 컨트롤러** `AdminAuditLogController.kt`

```kotlin
package com.neulbom.nook.api.domain.admin

import com.neulbom.nook.api.domain.admin.dto.AdminAuditLogResponse
import com.neulbom.nook.api.global.response.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.web.PageableDefault
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/** 관리자 감사로그 조회. ADMIN 전용. */
@Tag(name = "Admin Audit", description = "관리자 감사로그 조회")
@RestController
@RequestMapping("/api/v1/admin/audit-logs")
class AdminAuditLogController(private val adminAuditQueryService: AdminAuditQueryService) {
    @GetMapping
    fun list(
        @RequestParam(required = false) action: String?,
        @PageableDefault(size = 20) pageable: Pageable,
    ): ApiResponse<Page<AdminAuditLogResponse>> = ApiResponse.ok(adminAuditQueryService.list(action, pageable))
}
```

- [ ] **Step 7: 게이트** `./gradlew compileKotlin compileTestKotlin && ./gradlew test --tests "*AdminAuditQueryServiceTest"`.
- [ ] **Step 8: 커밋** `git commit -m "feat(admin): 감사로그 조회 GET /admin/audit-logs (액션 필터)"`

---

### ▶ 배포 체크포인트 A (타스님): api dev→main 배포 후 curl로 `/admin/stats`·`/admin/audit-logs` 200 확인(관리자 토큰).

---

# Phase B — web

### Task 3: 타입 + API 클라이언트

**Files:** `src/types/index.ts`, `src/api/admin.ts`

- [ ] **Step 1: 타입**(`types/index.ts` 끝)

```ts
export interface AdminStats {
  totalUsers: number
  activeUsers: number
  suspendedUsers: number
  activeDevices: number
  provisioningIssued: number
  provisioningClaimed: number
  provisioningUnclaimed: number
  recentSignups7d: number
}

export interface AdminAuditLog {
  id: string
  adminEmail: string
  action: string
  targetType: string | null
  targetId: string | null
  detail: string | null
  ip: string | null
  createdAt: string
}
```

- [ ] **Step 2: API**(`api/admin.ts` adminApi에 추가 + import에 `AdminStats, AdminAuditLog` 반영)

```ts
  /** 대시보드 통계. */
  getStats: () => client.get<{ success: boolean; data: AdminStats }>('/admin/stats'),

  /** 감사로그 조회(액션 필터 선택). */
  listAuditLogs: (action: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminAuditLog> }>('/admin/audit-logs', {
      params: { action: action || undefined, page, size },
    }),
```

- [ ] **Step 3: 게이트** `npx tsc --noEmit && npm run lint`.
- [ ] **Step 4: 커밋** `git commit -m "feat(admin): 대시보드·감사로그 API 클라이언트 + 타입"`

---

### Task 4: 네비 + 대시보드 화면

**Files:** `Icon.tsx`(아이콘) / `AdminLayout.tsx`(+css) / `App.tsx` / `AdminDashboardPage.tsx`(+css)

- [ ] **Step 1: 아이콘 추가**(`Icon.tsx` `IconName` union + `PATHS`) — 없으면 추가:
  - `chart`: `M4 19V10M9 19V5M14 19v-7M19 19V8` (막대), `list`: `M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01`
- [ ] **Step 2: AdminLayout 네비**(`AdminLayout.tsx` NAV 배열): 맨 위에 대시보드, 사용자/기기 아래에 감사로그 추가.

```tsx
const NAV = [
  { to: adminPath(''), label: '대시보드', icon: 'chart', end: true },
  { to: adminPath('users'), label: '사용자 관리', icon: 'users' },
  { to: adminPath('devices'), label: '기기 발급', icon: 'device' },
  { to: adminPath('audit'), label: '감사 로그', icon: 'list' },
]
```

NavLink에 `end={item.end}` 전달(대시보드는 인덱스라 정확 매칭 필요). `icon` 타입은 `IconName`.

- [ ] **Step 3: App.tsx 라우팅** — 인덱스를 대시보드로, audit 추가. import 추가.

```tsx
<Route index element={<AdminDashboardPage />} />
<Route path="users" element={<AdminUsersPage />} />
<Route path="devices" element={<AdminDevicesPage />} />
<Route path="audit" element={<AdminAuditPage />} />
```

(`import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'`, `AdminAuditPage` 동일. 기존 `index → Navigate users` 줄 제거.)

- [ ] **Step 4: AdminDashboardPage** — 마운트 시 `adminApi.getStats()` → 스탯 타일 그룹. **dataviz 스킬 가이드 따라**: 사용자(총/활성/정지), 기기(활성), 프로비저닝(발급/등록/미등록), 최근7일 가입. 타일은 큰 숫자 + 라벨(11px 금지, tabular-nums), CSS Modules variant로 강조색은 브랜드 그린 하나만. 로딩은 스켈레톤/간단 표시.
- [ ] **Step 5: 게이트 + 수동확인** `npx tsc --noEmit && npm run lint`. (배포 백엔드 대상: 관리자 로그인 → `/neulbom-backoffice` 대시보드에 숫자 표시.)
- [ ] **Step 6: 커밋** `git commit -m "feat(admin): 대시보드 화면 + 네비(대시보드/감사로그) + 라우팅"`

---

### Task 5: 감사로그 화면

**Files:** `AdminAuditPage.tsx`(+css)

- [ ] **Step 1: AdminAuditPage** — `adminApi.listAuditLogs(action, page)`로 로드. 표 컬럼: 시각(`formatDate(createdAt)`)·관리자(adminEmail)·액션(한글 라벨)·대상(targetType + targetId 짧게 또는 "—")·IP. 상단 **액션 필터 select**(전체 + 아래 라벨맵) + 페이지네이션(이전/다음). AdminUsersPage 표 패턴 참고.

```tsx
const ACTION_LABEL: Record<string, string> = {
  USER_ROLE_CHANGE: '권한 변경',
  USER_SUSPEND: '정지',
  USER_ACTIVATE: '활성화',
  USER_DELETE: '삭제',
  USER_PASSWORD_RESET: '비번 초기화',
  DEVICE_PROVISION: '기기 발급',
  DEVICE_KEY_REISSUE: '키 재발급',
  ADMIN_LOGIN: '관리자 로그인',
}
// 라벨 없으면 원문 action 그대로 표시(폴백).
```

- [ ] **Step 2: 게이트 + 수동확인** `npx tsc --noEmit && npm run lint`. (배포 대상: 감사로그 뜨고 액션 필터·페이지 동작.)
- [ ] **Step 3: 커밋** `git commit -m "feat(admin): 감사로그 조회 화면(표·액션 필터·페이지)"`

---

## MVP 완료 기준

- 관리자 홈(`/neulbom-backoffice`)이 **대시보드**로 열리고 가입자·기기·프로비저닝·최근가입 숫자가 뜬다.
- **감사로그** 화면에서 관리자 활동을 최신순 조회·액션 필터·페이지.
- 전부 ADMIN 전용(서버 강제). api compile+단위테스트 그린, web tsc+lint 0.

## Self-Review

- 스펙 커버리지: 통계=Task1·4 / 감사조회=Task2·5 / 타입·API=Task3 / 네비·라우팅=Task4. 관리자 전용=기존 게이트.
- 타입 정합성: api `AdminStatsResponse`(8필드) ↔ web `AdminStats` 동일. `AdminAuditLogResponse` ↔ `AdminAuditLog` 동일(createdAt api OffsetDateTime→web string ISO).
- 리스크: count 파생쿼리·audit 필터는 배포 후 첫 검증(로컬 Docker 없음). 서비스 로직은 Mockito 단위테스트로 커버. `any()` matcher는 프로젝트 기존 테스트 스타일에 맞출 것.
