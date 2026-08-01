# 관리자 기기 관리 목록 + device_key 재발급 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 관리자가 발급한 기기들을 상태·소유 계정과 함께 조회하고(관리자 전용), device_key 분실·유출 시 재발급할 수 있게 한다.

**Architecture:** api에 `GET /admin/provisionings`(provisioning⇄device⇄user 조인, 상태 서버 파생, device_key 마스킹) + `POST /admin/provisionings/{id}/reissue`(새 key 발급·옛 key 무효, reveal-once)를 추가하고, web `AdminDevicesPage`에 "발급/목록" 탭 + 표 + 재발급(재인증 모달)을 얹는다.

**Tech Stack:** Kotlin/Spring Boot + JPA(native query) + JUnit/Mockito (api) · React 19 + TS + CSS Modules (web).

**정본 스펙:** [`docs/superpowers/specs/2026-07-26-admin-device-management-design.md`](../specs/2026-07-26-admin-device-management-design.md)

## Global Constraints

- **로컬 게이트(api):** `./gradlew compileKotlin` + **관련 단위테스트 실행**(`./gradlew test --tests "..."`). 통합/마이그레이션은 Docker 없어 미실행(보고에 명시). 이 프로젝트 테스트는 **Mockito**(MockK 아님), `Device`/`User`는 final이라 목킹 대신 실제 인스턴스+`injectId` 패턴.
- **게이트(web):** `npx tsc --noEmit` + `npm run lint` 0에러. **`npm run format` 금지**(손정렬). 인라인 `style={{}}` 금지(CSS Modules), `any` 금지, 이모지 UI 금지(`<Icon>`만), 11px 미만 금지.
- **커밋만, push 금지.** 브랜치 api=`dev`, web=`dev`. `git add`는 명시 파일만. 이모지(코드/커밋) 금지.
- **보안:** 전 엔드포인트 `hasRole(ADMIN)`(서버 강제, 기존 `/api/v1/admin/**` 규칙이 이미 커버). **device_key raw는 목록/조회 응답 어디에도 넣지 않는다(마스킹만).** 재발급은 web에서 `VerifyPasswordModal`로 재인증 후 호출(role 변경과 동일 패턴).
- **감사:** 재발급은 `AdminAuditService.record(...)`로 기록. 새 action `DEVICE_KEY_REISSUE`. detail에 device_key raw 금지.

---

## 파일 구조

**api (`/d/workspace/neulbom-api/neulbom-nook-api`)**

- Modify: `.../domain/admin/AuditAction.kt` — `DEVICE_KEY_REISSUE` 추가
- Modify: `.../domain/device/Device.kt` — `deviceKey`를 `var`로(재발급 위해)
- Modify: `.../domain/device/DeviceProvisioning.kt` — `deviceKey`를 `var`로
- Modify: `.../domain/device/DeviceProvisioningRepository.kt` — 조인 목록 native 쿼리 + 카운트
- Create: `.../domain/device/dto/AdminProvisioningListItem.kt` — 목록 응답 DTO + 상태 파생
- Create: `.../domain/device/dto/ReissueResponse.kt` — 재발급 응답(새 key 1회)
- Create: `.../domain/device/ProvisioningQueryService.kt` — 목록 조회 + 상태 파생
- Modify: `.../domain/device/ProvisioningService.kt` — `reissue(...)` 추가
- Create: `.../domain/device/AdminProvisioningController.kt` — GET 목록 + POST 재발급
- Test: `.../domain/device/ProvisioningStatusTest.kt`(상태 파생) + `.../domain/device/ProvisioningReissueTest.kt`

**web (`/d/workspace/neulbom-web/neulbom-nook-web`)**

- Modify: `src/types/index.ts` — `ProvisioningStatus`, `AdminProvisioningListItem`, `ReissueResult`
- Modify: `src/api/admin.ts` — `listProvisionings`, `reissueDeviceKey`
- Modify: `src/pages/admin/AdminDevicesPage.tsx` + `.module.css` — 탭 + 목록 + 재발급

---

# Phase A — api

> `cd /d/workspace/neulbom-api/neulbom-nook-api`, 브랜치 `dev`.

### Task 1: 기기 관리 목록 `GET /admin/provisionings`

**Files:**

- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/DeviceProvisioningRepository.kt`
- Create: `src/main/kotlin/com/neulbom/nook/api/domain/device/dto/AdminProvisioningListItem.kt`
- Create: `src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningQueryService.kt`
- Create: `src/main/kotlin/com/neulbom/nook/api/domain/device/AdminProvisioningController.kt`
- Test: `src/test/kotlin/com/neulbom/nook/api/domain/device/ProvisioningStatusTest.kt`

**Interfaces (Produces):**

- `GET /api/v1/admin/provisionings?query=&status=&page=&size=` → `ApiResponse<Page<AdminProvisioningListItem>>`
- `AdminProvisioningListItem(provisioningId, deviceId?, claimCode, deviceKeyMasked, batchLabel?, status, ownerEmail?, ownerNickname?, lastSeenAt?, createdAt)`
- `status ∈ {"UNCLAIMED","WAITING","ONLINE","INACTIVE"}`

- [ ] **Step 1: 상태 파생 단위테스트 작성** (`ProvisioningStatusTest.kt`) — 순수 함수, Docker 불필요

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.domain.device.dto.deriveProvisioningStatus
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import java.time.OffsetDateTime

class ProvisioningStatusTest {
    private val now = OffsetDateTime.parse("2026-07-26T00:00:00Z")

    @Test fun `claimed_at 없으면 UNCLAIMED`() =
        assertEquals("UNCLAIMED", deriveProvisioningStatus(null, null, null))

    @Test fun `claim됐고 device 비활성이면 INACTIVE`() =
        assertEquals("INACTIVE", deriveProvisioningStatus(now, false, "ONLINE"))

    @Test fun `claim됐고 활성 온라인이면 ONLINE`() =
        assertEquals("ONLINE", deriveProvisioningStatus(now, true, "ONLINE"))

    @Test fun `claim됐고 활성 오프라인이면 WAITING`() =
        assertEquals("WAITING", deriveProvisioningStatus(now, true, "OFFLINE"))

    @Test fun `claim됐지만 device 행이 없으면 WAITING`() =
        assertEquals("WAITING", deriveProvisioningStatus(now, null, null))
}
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `./gradlew compileTestKotlin`
Expected: FAIL — `deriveProvisioningStatus`, `AdminProvisioningListItem` 미정의.

- [ ] **Step 3: DTO + 상태 파생 함수** (`AdminProvisioningListItem.kt`)

```kotlin
package com.neulbom.nook.api.domain.device.dto

import java.time.OffsetDateTime
import java.util.UUID

/** 관리자 기기 관리 목록 1행. device_key는 마스킹만(raw 금지). */
data class AdminProvisioningListItem(
    val provisioningId: UUID,
    val deviceId: UUID?,
    val claimCode: String,
    val deviceKeyMasked: String,
    val batchLabel: String?,
    val status: String,
    val ownerEmail: String?,
    val ownerNickname: String?,
    val lastSeenAt: OffsetDateTime?,
    val createdAt: OffsetDateTime,
)

/** device_key 마스킹 — 뒤 4자만 노출(최소 노출). */
fun maskDeviceKeyShort(key: String): String =
    if (key.length <= 4) "****" else "••••" + key.takeLast(4)

/**
 * 상태 파생. claimedAt/deviceActive/deviceStatus로 4상태를 계산한다.
 * @param claimedAt    provisioning.claimed_at (null=미claim)
 * @param deviceActive 연결 device.is_active (device 없으면 null)
 * @param deviceStatus 연결 device.status (device 없으면 null)
 */
fun deriveProvisioningStatus(
    claimedAt: OffsetDateTime?,
    deviceActive: Boolean?,
    deviceStatus: String?,
): String = when {
    claimedAt == null -> "UNCLAIMED"
    deviceActive == false -> "INACTIVE"
    deviceStatus == "ONLINE" -> "ONLINE"
    else -> "WAITING"
}
```

- [ ] **Step 4: 리포지토리 조인 쿼리** (`DeviceProvisioningRepository.kt`에 추가)

```kotlin
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.time.OffsetDateTime
import java.util.UUID

// interface DeviceProvisioningRepository 안에 추가:

    /**
     * 관리자 목록용 조인 조회. provisioning ⇄ devices(device_key) ⇄ users.
     * status 필터: null=전체 / UNCLAIMED / WAITING / ONLINE / INACTIVE.
     */
    @Query(
        value = """
            SELECT p.id AS provisioningId, d.id AS deviceId, p.claim_code AS claimCode,
                   p.device_key AS deviceKey, p.batch_label AS batchLabel, p.claimed_at AS claimedAt,
                   p.created_at AS createdAt, d.is_active AS deviceActive, d.status AS deviceStatus,
                   d.last_seen_at AS lastSeenAt, u.email AS ownerEmail, u.nickname AS ownerNickname
            FROM device_provisioning p
            LEFT JOIN devices d ON d.device_key = p.device_key
            LEFT JOIN users u ON u.id = d.user_id
            WHERE (:q IS NULL OR p.claim_code ILIKE ('%' || :q || '%')
                   OR u.email ILIKE ('%' || :q || '%') OR u.nickname ILIKE ('%' || :q || '%'))
              AND (:status IS NULL
                   OR (:status = 'UNCLAIMED' AND p.claimed_at IS NULL)
                   OR (:status = 'INACTIVE'  AND p.claimed_at IS NOT NULL AND d.is_active = false)
                   OR (:status = 'ONLINE'    AND p.claimed_at IS NOT NULL AND d.is_active = true AND d.status = 'ONLINE')
                   OR (:status = 'WAITING'   AND p.claimed_at IS NOT NULL AND d.is_active = true AND (d.status IS NULL OR d.status <> 'ONLINE')))
            ORDER BY p.created_at DESC
        """,
        countQuery = """
            SELECT COUNT(*) FROM device_provisioning p
            LEFT JOIN devices d ON d.device_key = p.device_key
            LEFT JOIN users u ON u.id = d.user_id
            WHERE (:q IS NULL OR p.claim_code ILIKE ('%' || :q || '%')
                   OR u.email ILIKE ('%' || :q || '%') OR u.nickname ILIKE ('%' || :q || '%'))
              AND (:status IS NULL
                   OR (:status = 'UNCLAIMED' AND p.claimed_at IS NULL)
                   OR (:status = 'INACTIVE'  AND p.claimed_at IS NOT NULL AND d.is_active = false)
                   OR (:status = 'ONLINE'    AND p.claimed_at IS NOT NULL AND d.is_active = true AND d.status = 'ONLINE')
                   OR (:status = 'WAITING'   AND p.claimed_at IS NOT NULL AND d.is_active = true AND (d.status IS NULL OR d.status <> 'ONLINE')))
        """,
        nativeQuery = true,
    )
    fun searchForAdmin(
        @Param("q") q: String?,
        @Param("status") status: String?,
        pageable: Pageable,
    ): Page<ProvisioningRow>

// 파일 하단(인터페이스 밖)에 projection 인터페이스 추가:
interface ProvisioningRow {
    val provisioningId: UUID
    val deviceId: UUID?
    val claimCode: String
    val deviceKey: String
    val batchLabel: String?
    val claimedAt: OffsetDateTime?
    val createdAt: OffsetDateTime
    val deviceActive: Boolean?
    val deviceStatus: String?
    val lastSeenAt: OffsetDateTime?
    val ownerEmail: String?
    val ownerNickname: String?
}
```

- [ ] **Step 5: 조회 서비스** (`ProvisioningQueryService.kt`)

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.domain.device.dto.AdminProvisioningListItem
import com.neulbom.nook.api.domain.device.dto.deriveProvisioningStatus
import com.neulbom.nook.api.domain.device.dto.maskDeviceKeyShort
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/** 관리자 기기 관리 목록 조회. 상태는 서버에서 파생하고 device_key는 마스킹한다. */
@Service
@Transactional(readOnly = true)
class ProvisioningQueryService(
    private val provisioningRepository: DeviceProvisioningRepository,
) {
    fun list(query: String?, status: String?, pageable: Pageable): Page<AdminProvisioningListItem> =
        provisioningRepository.searchForAdmin(query?.takeIf { it.isNotBlank() }, status?.takeIf { it.isNotBlank() }, pageable)
            .map { r ->
                AdminProvisioningListItem(
                    provisioningId = r.provisioningId,
                    deviceId = r.deviceId,
                    claimCode = r.claimCode,
                    deviceKeyMasked = maskDeviceKeyShort(r.deviceKey),
                    batchLabel = r.batchLabel,
                    status = deriveProvisioningStatus(r.claimedAt, r.deviceActive, r.deviceStatus),
                    ownerEmail = r.ownerEmail,
                    ownerNickname = r.ownerNickname,
                    lastSeenAt = r.lastSeenAt,
                    createdAt = r.createdAt,
                )
            }
}
```

- [ ] **Step 6: 컨트롤러** (`AdminProvisioningController.kt`) — AdminUserController 패턴 그대로

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.domain.device.dto.AdminProvisioningListItem
import com.neulbom.nook.api.global.response.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.web.PageableDefault
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/** 관리자 기기 관리(프로비저닝 현황). ADMIN 전용(SecurityConfig가 /admin/** 게이트). */
@Tag(name = "Admin Provisioning", description = "관리자 기기 관리 목록/재발급")
@RestController
@RequestMapping("/api/v1/admin/provisionings")
class AdminProvisioningController(
    private val provisioningQueryService: ProvisioningQueryService,
) {
    @GetMapping
    fun list(
        @RequestParam(required = false) query: String?,
        @RequestParam(required = false) status: String?,
        @PageableDefault(size = 20) pageable: Pageable,
    ): ApiResponse<Page<AdminProvisioningListItem>> =
        ApiResponse.ok(provisioningQueryService.list(query, status, pageable))
}
```

- [ ] **Step 7: 게이트 (컴파일 + 단위테스트)**

Run: `./gradlew compileKotlin compileTestKotlin && ./gradlew test --tests "*ProvisioningStatusTest"`
Expected: 컴파일 성공 + 5 테스트 통과. (native 쿼리 실검증은 배포 후 URL — 로컬 Docker 없음, 보고에 명시.)

- [ ] **Step 8: 커밋**

```bash
git add src/main/kotlin/com/neulbom/nook/api/domain/device/DeviceProvisioningRepository.kt src/main/kotlin/com/neulbom/nook/api/domain/device/dto/AdminProvisioningListItem.kt src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningQueryService.kt src/main/kotlin/com/neulbom/nook/api/domain/device/AdminProvisioningController.kt src/test/kotlin/com/neulbom/nook/api/domain/device/ProvisioningStatusTest.kt
git commit -m "feat(admin): 기기 관리 목록 GET /admin/provisionings (상태 파생 + device_key 마스킹)"
```

---

### Task 2: device_key 재발급 `POST /admin/provisionings/{id}/reissue`

**Files:**

- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/admin/AuditAction.kt`
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/Device.kt` (deviceKey → var)
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/DeviceProvisioning.kt` (deviceKey → var)
- Create: `src/main/kotlin/com/neulbom/nook/api/domain/device/dto/ReissueResponse.kt`
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt` (reissue 추가)
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/AdminProvisioningController.kt` (POST 추가)
- Test: `src/test/kotlin/com/neulbom/nook/api/domain/device/ProvisioningReissueTest.kt`

**Interfaces:**

- Consumes: `AdminAuditService.record(adminId, adminEmail, action, targetType, targetId, detail, ip)`(기존), `deviceRepository.findByDeviceKey`, `ProvisioningService.generateUniqueDeviceKey`(private, 같은 클래스).
- Produces: `POST /api/v1/admin/provisionings/{id}/reissue` → `ApiResponse<ReissueResponse>`; `ReissueResponse(deviceId?, deviceKey, claimCode)`(deviceKey raw 1회).

- [ ] **Step 1: 재발급 단위테스트 작성** (`ProvisioningReissueTest.kt`, Mockito, 실제 엔티티+injectId)

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.domain.admin.AdminAuditService
import com.neulbom.nook.api.domain.admin.AuditAction
import com.neulbom.nook.api.domain.user.UserRepository
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.lang.reflect.Field
import java.util.Optional
import java.util.UUID

class ProvisioningReissueTest {
    private val provisioningRepository = mock<DeviceProvisioningRepository>()
    private val deviceRepository = mock<DeviceRepository>()
    private val userRepository = mock<UserRepository>()
    private val auditService = mock<AdminAuditService>()
    private val service = ProvisioningService(provisioningRepository, deviceRepository, userRepository, auditService)

    private fun inject(target: Any, field: String, value: Any) {
        val f: Field = target.javaClass.getDeclaredField(field); f.isAccessible = true; f.set(target, value)
    }

    @Test
    fun `재발급하면 device_key가 새 값으로 바뀌고 device도 갱신되고 감사가 남는다`() {
        val provId = UUID.randomUUID()
        val oldKey = "oldkey0000000000000000000000000000000000"
        val prov = DeviceProvisioning(deviceKey = oldKey, claimCode = "ABCD2345")
        inject(prov, "id", provId)
        val device = Device(user = null, name = "t", deviceKey = oldKey)
        inject(device, "id", UUID.randomUUID())
        val admin = com.neulbom.nook.api.domain.user.User(email = "a@a.com", nickname = "adm", passwordHash = "x")
        inject(admin, "id", UUID.randomUUID())

        whenever(provisioningRepository.findById(provId)).thenReturn(Optional.of(prov))
        whenever(deviceRepository.findByDeviceKey(oldKey)).thenReturn(device)
        whenever(deviceRepository.existsByDeviceKeyAndIsActiveTrue(any())).thenReturn(false)
        whenever(provisioningRepository.existsByDeviceKey(any())).thenReturn(false)
        whenever(userRepository.findById(admin.id!!)).thenReturn(Optional.of(admin))

        val res = service.reissue(admin.id!!, provId, "1.2.3.4")

        assertNotEquals(oldKey, res.deviceKey)
        assertEquals(res.deviceKey, prov.deviceKey)
        assertEquals(res.deviceKey, device.deviceKey)
        verify(auditService).record(
            adminId = eq(admin.id!!), adminEmail = eq("a@a.com"),
            action = eq(AuditAction.DEVICE_KEY_REISSUE), targetType = any(), targetId = any(),
            detail = any(), ip = any(),
        )
    }
}
```

(주의: `ProvisioningService` 생성자에 `AdminAuditService`를 새로 주입한다 — Step 4 참조. `User` 생성자 인자는 실제 시그니처에 맞춰 조정하되 이메일/닉네임/비번해시만 필수로.)

- [ ] **Step 2: 테스트 실패 확인**

Run: `./gradlew compileTestKotlin`
Expected: FAIL — `reissue`, `DEVICE_KEY_REISSUE`, `ReissueResponse` 미정의 / deviceKey val.

- [ ] **Step 3: enum + 엔티티 mutable + 응답 DTO**

`AuditAction.kt`의 enum에 한 줄 추가(`ADMIN_LOGIN` 위/아래 아무 곳):

```kotlin
    DEVICE_KEY_REISSUE,
```

`Device.kt` — `deviceKey`를 var로:

```kotlin
    @Column(name = "device_key", nullable = false)
    var deviceKey: String,
```

`DeviceProvisioning.kt` — `deviceKey`를 var로:

```kotlin
    @Column(name = "device_key", nullable = false, unique = true)
    var deviceKey: String,
```

`ReissueResponse.kt` (신규):

```kotlin
package com.neulbom.nook.api.domain.device.dto

import java.util.UUID

/** device_key 재발급 결과. deviceKey raw는 이 응답에서만 1회 노출된다. */
data class ReissueResponse(
    val deviceId: UUID?,
    val deviceKey: String,
    val claimCode: String,
)
```

- [ ] **Step 4: ProvisioningService에 감사 주입 + reissue 추가**

생성자에 `adminAuditService` 추가(기존 파라미터 뒤):

```kotlin
class ProvisioningService(
    private val provisioningRepository: DeviceProvisioningRepository,
    private val deviceRepository: DeviceRepository,
    private val userRepository: UserRepository,
    private val adminAuditService: com.neulbom.nook.api.domain.admin.AdminAuditService,
) {
```

클래스에 메서드 추가:

```kotlin
    /**
     * device_key를 재발급한다(분실·유출 대응). 새 고유 key로 provisioning과 연결 device를 갱신하고
     * 옛 key는 무효화된다. 재발급 후 그 기기는 새 key로 다시 플래시해야 재연결된다.
     *
     * @return 새 device_key(raw, 1회 노출)
     * @throws BusinessException 프로비저닝 없음(404)
     */
    @Transactional
    fun reissue(actorId: UUID, provisioningId: UUID, ip: String?): com.neulbom.nook.api.domain.device.dto.ReissueResponse {
        val provisioning = provisioningRepository.findById(provisioningId).orElseThrow {
            BusinessException("PROVISIONING_NOT_FOUND", "발급 기록을 찾을 수 없습니다.", HttpStatus.NOT_FOUND)
        }
        val actor = userRepository.findById(actorId).orElseThrow {
            BusinessException("USER_NOT_FOUND", "사용자를 찾을 수 없습니다.", HttpStatus.NOT_FOUND)
        }
        val newKey = generateUniqueDeviceKey()
        val device = deviceRepository.findByDeviceKey(provisioning.deviceKey) // 없을 수 있음(옛 미claim)
        provisioning.deviceKey = newKey
        device?.deviceKey = newKey
        adminAuditService.record(
            adminId = actorId, adminEmail = actor.email,
            action = com.neulbom.nook.api.domain.admin.AuditAction.DEVICE_KEY_REISSUE,
            targetType = "DEVICE", targetId = device?.id,
            detail = """{"provisioningId":"$provisioningId"}""", ip = ip, // key raw는 로그 금지
        )
        return com.neulbom.nook.api.domain.device.dto.ReissueResponse(
            deviceId = device?.id,
            deviceKey = newKey,
            claimCode = formatClaimCode(provisioning.claimCode),
        )
    }
```

(`generateUniqueDeviceKey`·`formatClaimCode`는 기존 private 재사용. `HttpStatus`·`BusinessException`·`UUID`는 이미 import됨.)

- [ ] **Step 5: 컨트롤러에 POST 재발급 추가** (`AdminProvisioningController.kt`)

생성자에 `provisioningService: ProvisioningService` 추가 + import:

```kotlin
import com.neulbom.nook.api.domain.device.dto.ReissueResponse
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import jakarta.servlet.http.HttpServletRequest
import org.springframework.security.core.context.SecurityContextHolder
import java.util.UUID
```

```kotlin
    @PostMapping("/{id}/reissue")
    fun reissue(@PathVariable id: UUID, httpRequest: HttpServletRequest): ApiResponse<ReissueResponse> {
        val adminId = UUID.fromString(SecurityContextHolder.getContext().authentication!!.name)
        return ApiResponse.ok(provisioningService.reissue(adminId, id, httpRequest.remoteAddr))
    }
```

- [ ] **Step 6: 게이트**

Run: `./gradlew compileKotlin compileTestKotlin && ./gradlew test --tests "*ProvisioningReissueTest" --tests "*ProvisioningServiceTest"`
Expected: 컴파일 성공 + 재발급 테스트 통과 + 기존 ProvisioningServiceTest 여전히 통과(생성자에 auditService 추가로 기존 테스트가 깨지면 그 테스트의 ProvisioningService 생성부에 `mock<AdminAuditService>()` 인자를 추가해 고친다 — 이 태스크에서 함께).

- [ ] **Step 7: 커밋**

```bash
git add src/main/kotlin/com/neulbom/nook/api/domain/admin/AuditAction.kt src/main/kotlin/com/neulbom/nook/api/domain/device/Device.kt src/main/kotlin/com/neulbom/nook/api/domain/device/DeviceProvisioning.kt src/main/kotlin/com/neulbom/nook/api/domain/device/dto/ReissueResponse.kt src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt src/main/kotlin/com/neulbom/nook/api/domain/device/AdminProvisioningController.kt src/test/kotlin/com/neulbom/nook/api/domain/device/ProvisioningReissueTest.kt src/test/kotlin/com/neulbom/nook/api/domain/device/ProvisioningServiceTest.kt
git commit -m "feat(admin): device_key 재발급 POST /admin/provisionings/{id}/reissue + 감사"
```

---

# Phase B — web

> `cd /d/workspace/neulbom-web/neulbom-nook-web`, 브랜치 `dev`.

### Task 3: 타입 + API 클라이언트

**Files:**

- Modify: `src/types/index.ts`
- Modify: `src/api/admin.ts`

**Interfaces (Produces):**

- `AdminProvisioningListItem`, `ProvisioningStatus`, `ReissueResult`
- `adminApi.listProvisionings(query, status, page, size)`, `adminApi.reissueDeviceKey(provisioningId)`

- [ ] **Step 1: 타입 추가** (`src/types/index.ts` 끝에)

```ts
export type ProvisioningStatus = 'UNCLAIMED' | 'WAITING' | 'ONLINE' | 'INACTIVE'

/** 관리자 기기 관리 목록 1행 (GET /admin/provisionings). device_key는 마스킹만. */
export interface AdminProvisioningListItem {
  provisioningId: string
  deviceId: string | null
  claimCode: string
  deviceKeyMasked: string
  batchLabel: string | null
  status: ProvisioningStatus
  ownerEmail: string | null
  ownerNickname: string | null
  lastSeenAt: string | null
  createdAt: string
}

/** device_key 재발급 결과 (raw key 1회 노출). */
export interface ReissueResult {
  deviceId: string | null
  deviceKey: string
  claimCode: string
}
```

- [ ] **Step 2: API 함수** (`src/api/admin.ts`의 adminApi에 추가)

```ts
import type { AdminProvisioning, AdminProvisioningListItem, AdminUser, Page, ReissueResult, TempPassword } from '@/types'

  /** 기기 관리 목록(상태·소유자 포함, device_key 마스킹). */
  listProvisionings: (query: string, status: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminProvisioningListItem> }>('/admin/provisionings', {
      params: { query: query || undefined, status: status || undefined, page, size },
    }),

  /** device_key 재발급 → 새 key 1회 반환. 민감작업(호출 전 verify-password). */
  reissueDeviceKey: (provisioningId: string) =>
    client.post<{ success: boolean; data: ReissueResult }>(`/admin/provisionings/${provisioningId}/reissue`),
```

- [ ] **Step 3: 게이트**

Run: `npx tsc --noEmit && npm run lint`
Expected: 0 에러.

- [ ] **Step 4: 커밋**

```bash
git add src/types/index.ts src/api/admin.ts
git commit -m "feat(admin): 기기 관리 목록/재발급 API 클라이언트 + 타입"
```

---

### Task 4: 목록 탭 + 표 (검색·상태필터·페이지네이션)

**Files:**

- Modify: `src/pages/admin/AdminDevicesPage.tsx` + `AdminDevicesPage.module.css`

**Interfaces:**

- Consumes: `adminApi.listProvisionings`, `AdminProvisioningListItem`, `ProvisioningStatus`, `formatDate`(`@/utils`), `Icon`, `Input`.
- Produces: "발급/목록" 탭 UI + 목록 표.

- [ ] **Step 1: 탭 상태 + 목록 로직 추가** (`AdminDevicesPage.tsx`)

기존 발급 폼은 그대로 두고, 상단에 탭을 추가한다. 새 상태:

```tsx
const [tab, setTab] = useState<'issue' | 'list'>('issue')
const [items, setItems] = useState<AdminProvisioningListItem[]>([])
const [q, setQ] = useState('')
const [statusFilter, setStatusFilter] = useState('')
const [page, setPage] = useState(0)
const [totalPages, setTotalPages] = useState(0)
const [listLoading, setListLoading] = useState(false)
```

목록 로드 함수(탭이 list이고 마운트/검색/필터/페이지 변경 시 호출):

```tsx
const loadList = async () => {
  setListLoading(true)
  try {
    const res = await adminApi.listProvisionings(q, statusFilter, page)
    setItems(res.data.data!.content)
    setTotalPages(res.data.data!.totalPages)
  } catch (err) {
    showToast(parseApiError(err, '목록을 불러오지 못했어요.'), 'error')
  } finally {
    setListLoading(false)
  }
}
useEffect(() => {
  if (tab === 'list') loadList()
}, [tab, page, statusFilter]) // 검색은 폼 제출로
```

(`useEffect`·`parseApiError` import 추가.)

- [ ] **Step 2: 상태 배지 라벨/색 매핑**

동적 색은 상태별 variant 클래스로(인라인 최소화). 라벨 맵:

```tsx
const STATUS_LABEL: Record<ProvisioningStatus, string> = {
  UNCLAIMED: '미등록(대기)',
  WAITING: '연결 대기',
  ONLINE: '사용 중',
  INACTIVE: '비활성',
}
```

CSS Modules에 `.badgeUNCLAIMED`/`.badgeWAITING`/`.badgeONLINE`/`.badgeINACTIVE` 클래스(브랜드/회색/초록/빨강 계열, `src/index.css` 토큰 사용). 배지: `<span className={s['badge' + status]}>{STATUS_LABEL[status]}</span>` 대신 안전하게 매핑 함수로.

- [ ] **Step 3: 목록 탭 JSX**

탭 버튼 2개(발급/목록) + list 탭일 때: 검색 인풋(`search` 아이콘, 폼 제출로 `setPage(0); loadList()`), 상태 필터(select: 전체/미등록/연결대기/사용중/비활성), 표(device id 짧게·claim code·device_key(마스킹)·상태 배지·소유자(email/nickname 또는 "—")·마지막 통신(`formatDate` 또는 "—")·발급일), 페이지네이션(이전/다음, `page`/`totalPages`). 각 행에 재발급 버튼(Task 5에서 배선 — 지금은 자리만/비활성 또는 Task 5와 함께). **11px 미만 금지, 데스크톱 우선 표.**

- [ ] **Step 4: 게이트 + 수동확인**

Run: `npx tsc --noEmit && npm run lint`
수동(배포 백엔드): tass 로그인 → `/neulbom-backoffice/devices` → "목록" 탭 → 발급했던 기기들이 상태·소유자와 함께 보이는지 / 검색·필터·페이지 동작.

- [ ] **Step 5: 커밋**

```bash
git add src/pages/admin/AdminDevicesPage.tsx src/pages/admin/AdminDevicesPage.module.css
git commit -m "feat(admin): 기기 관리 목록 탭(상태·소유자·검색·필터·페이지)"
```

---

### Task 5: 재발급 액션 (재인증 + reveal-once)

**Files:**

- Modify: `src/pages/admin/AdminDevicesPage.tsx` + `AdminDevicesPage.module.css`

**Interfaces:**

- Consumes: `adminApi.reissueDeviceKey`, `authApi.verifyPassword`(기존), `VerifyPasswordModal`(기존), `ReissueResult`, `useToast`.

- [ ] **Step 1: 재발급 흐름 상태**

```tsx
const [reissueTarget, setReissueTarget] = useState<AdminProvisioningListItem | null>(null) // 재인증 모달 대상
const [reissued, setReissued] = useState<ReissueResult | null>(null) // 성공 후 새 key 1회 노출
```

행의 "재발급" 버튼 → `setReissueTarget(item)` → `VerifyPasswordModal` 표시. 모달 `onConfirm`:

```tsx
const doReissue = async (item: AdminProvisioningListItem) => {
  try {
    const res = await adminApi.reissueDeviceKey(item.provisioningId)
    setReissued(res.data.data!)
    showToast('새 device key를 발급했어요.', 'success')
    loadList()
  } catch (err) {
    showToast(parseApiError(err, '재발급에 실패했어요.'), 'error')
  } finally {
    setReissueTarget(null)
  }
}
```

- [ ] **Step 2: reveal-once 결과 모달**

`reissued`가 있으면 모달/카드로 새 `deviceKey`를 **1회 노출**(복사 버튼 + 경고 "이 값을 펌웨어에 다시 넣어 플래시하세요. 이 화면을 닫으면 다시 볼 수 없어요."). 닫으면 `setReissued(null)`. `VerifyPasswordModal` 오버레이 패턴 재사용.

- [ ] **Step 3: 게이트 + 수동확인**

Run: `npx tsc --noEmit && npm run lint`
수동: 목록에서 재발급 → 비밀번호 재확인 → 새 key 노출·복사 → 목록의 마스킹 값이 바뀜.

- [ ] **Step 4: 커밋**

```bash
git add src/pages/admin/AdminDevicesPage.tsx src/pages/admin/AdminDevicesPage.module.css
git commit -m "feat(admin): device_key 재발급 액션(재인증 + 새 key 1회 노출)"
```

---

## MVP 완료 기준

- 관리자가 "목록" 탭에서 발급 기기를 **상태(미등록/연결대기/사용중/비활성)·소유 계정**과 함께 조회(검색·필터·페이지).
- device_key는 목록에 **마스킹만**. 소유자·관리 정보는 **관리자 전용**(서버 ROLE_ADMIN).
- **재발급**: 재인증 후 새 key 1회 노출, 옛 key 무효, 목록 마스킹 갱신.
- api compile + 단위테스트(상태 파생 5, 재발급 1) 통과. web tsc+lint 0.

## Self-Review

- 스펙 커버리지: 목록=Task1·4 / 재발급=Task2·5 / 타입·API=Task3 / 마스킹=Task1(maskDeviceKeyShort) / 상태 4종=Task1(deriveProvisioningStatus) / 관리자 전용=기존 `/admin/**` 게이트 + 서버 강제 / 감사=Task2. 전 항목 태스크 존재.
- 플레이스홀더: 없음(쿼리·DTO·서비스·컨트롤러·테스트·web 코드 실체 기재).
- 타입 정합성: api `AdminProvisioningListItem(provisioningId,deviceId?,claimCode,deviceKeyMasked,batchLabel?,status,ownerEmail?,ownerNickname?,lastSeenAt?,createdAt)` ↔ web 동일. status 값 `UNCLAIMED|WAITING|ONLINE|INACTIVE` api/web 일치. `ReissueResponse`↔`ReissueResult` 필드 동일.
- 리스크: native 쿼리는 배포 후 첫 검증(로컬 Docker 없음) — 상태 파생만 순수 단위테스트로 커버. `ProvisioningService` 생성자 변경이 기존 테스트를 깨면 Task2에서 함께 수정.
