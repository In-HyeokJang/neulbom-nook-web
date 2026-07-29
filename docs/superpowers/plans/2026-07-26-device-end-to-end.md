# 기기 End-to-End 구현 계획 (제조→claim→인증 센서수신)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 손수 제작한 ESP32 테스트기가 "관리자 발급 → device.id+device_key 플래시 → 배송 → 사용자 claim + SoftAP로 WiFi → device_key로 인증된 MQTT 센서 수신 → 계정 화면 표시·제어"까지 신방식으로 실제 동작하게 만든다.

**Architecture:** 신원축은 `device.id`로 유지하되, 제조 시점에 존재하도록 배치 발급이 미claim `Device`(user=null)를 미리 만든다. `device_key`를 MQTT 자격증명으로 쓰고 EMQX가 백엔드(`POST /internal/mqtt/auth`)에 인증을 위임한다. WiFi는 SoftAP 캡티브 포털(WiFiManager)로 사용자가 전달한다. 저장소 3개(api/firmware/web) + EMQX 브로커 ops.

**Tech Stack:** Kotlin/Spring Boot 4.1 + Flyway + JPA (api) · Arduino/PubSubClient/WiFiManager (ESP32) · EMQX 5.x (브로커) · React 19 + TS + CSS Modules (web).

**정본 스펙:** [`docs/superpowers/specs/2026-07-26-device-end-to-end-design.md`](../specs/2026-07-26-device-end-to-end-design.md)

## Global Constraints

- **배포 순서 의존:** Phase A(api) 배포 → Phase B(EMQX) → Phase C(firmware). C의 인증은 A의 엔드포인트가 배포돼 있어야 동작한다.
- **로컬 게이트 약함(Docker 없음):** api는 `./gradlew compileKotlin` + Docker 불필요 단위테스트(MockK/JUnit5)만 로컬 통과. 통합/마이그레이션은 작성만 하고 EC2 배포 시 첫 검증. 각 보고에 "통합테스트 미실행(로컬 Docker 없음)" 명시.
- **배포는 타스님이:** 커밋은 태스크별로 하되 **push/배포는 타스님이 결정.** main 직접 push 금지(운영 자동배포). 작업 브랜치: api=`dev`, web=`dev`, firmware=기본.
- **이모지 금지**(코드/커밋/UI). web 아이콘은 `<Icon>` 컴포넌트만.
- **web 규칙:** 인라인 `style={{}}` 금지(CSS Modules), `any` 금지, 텍스트 11px 미만 금지, **`npm run format` 실행 금지**(repo 전체 재포맷 — 손정렬), 검증 게이트 `npx tsc --noEmit` + `npm run lint` 0 에러.
- **EMQX 버전 확인:** authn/authz 규약은 EMQX 5.x 기준. Phase B 착수 시 실제 브로커 버전(`:18083` 대시보드) 확인 후 규약 확정.
- **firmware 원칙:** 네트워크(WiFi/MQTT)가 끊기거나 SoftAP 설정 대기 중에도 로컬 자동급수는 멈추지 않는다(non-blocking).
- **비밀 취급:** device_key는 사용자·포털·목록응답에 raw 노출 금지. 관리자 발급 응답과 펌웨어 각인에만.

---

## 파일 구조 (변경/생성 맵)

**api (`D:\workspace\neulbom-api\neulbom-nook-api`)**

- Create: `src/main/resources/db/migration/V20__devices_user_nullable.sql` — user_id NOT NULL 해제
- Modify: `src/main/kotlin/.../domain/device/Device.kt` — `user`를 nullable var로
- Modify: `.../domain/device/dto/AdminProvisioningResponse.kt` — `deviceId` 추가
- Modify: `.../domain/device/ProvisioningService.kt` — 배치가 Device 선생성 / claim은 user 부착
- Create: `.../domain/device/InternalMqttAuthController.kt` — EMQX 인증 위임 + DTO
- Create: `src/test/kotlin/.../domain/device/InternalMqttAuthControllerTest.kt` — 인증 로직 단위테스트
- Modify: `.../global/config/SecurityConfig.kt` — `/internal/**` permitAll
- Modify: `src/main/resources/application.yaml`, `application-prod.yaml` — `internal.mqtt-token`

**EMQX ops (EC2 브로커 — 코드 아님)**

- Create: `D:\workspace\neulbom-api\neulbom-nook-api\docs\emqx-auth-setup.md` — 익명금지+HTTP authn+ACL 런북

**firmware (`D:\workspace\nook-firmware\nook-node`)**

- Modify: `secrets.example.h`, `secrets.h` — `DEVICE_KEY` 추가, WiFi 매크로 제거
- Modify: `nook-node.ino` — MQTT 인증 접속 + WiFiManager SoftAP

**web (`D:\workspace\neulbom-web\neulbom-nook-web`)**

- Modify: `src/types/index.ts` — `AdminProvisioning.deviceId`
- Modify: `src/pages/admin/AdminDevicesPage.tsx` — device id 표시/복사

---

# Phase A — api (neulbom-nook-api)

> 모든 명령은 `cd /d/workspace/neulbom-api/neulbom-nook-api` 에서. 브랜치 `dev`.

### Task A1: devices.user_id nullable (제조 시 Device 선생성 준비)

**Files:**

- Create: `src/main/resources/db/migration/V20__devices_user_nullable.sql`
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/Device.kt:21-24`

**Interfaces:**

- Produces: `Device(user: User?, ...)` — user가 null 허용 var. claim(A3)·batch(A2)가 소비.

- [ ] **Step 1: 마이그레이션 작성** (`V20__devices_user_nullable.sql`)

```sql
-- 제조 시점에 Device를 미리 생성(주인 미정)하기 위해 user_id NOT NULL 제약을 해제한다.
-- 미claim 기기는 주인이 없고, claim 시 user_id가 채워진다.
ALTER TABLE devices ALTER COLUMN user_id DROP NOT NULL;
```

- [ ] **Step 2: 엔티티 수정** (`Device.kt`) — `user`를 nullable var로

```kotlin
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = true)
    var user: User?,
```

(기존 `@JoinColumn(nullable = false) val user: User` 3줄을 위로 교체. 나머지 필드·`@Id` 그대로.)

- [ ] **Step 3: user 역참조 지점 점검**

Run: `grep -rn "\.user" src/main/kotlin/com/neulbom/nook/api/domain/device`
Expected: `DeviceResponse.from`은 user를 안 씀(확인됨). `DeviceRepository`의 JPQL `d.user.id`는 null이면 매칭 안 됨(자연 격리 — 정상). 새로 깨지는 non-null 가정 없어야 함. 있으면 그 지점을 이 태스크에서 함께 수정.

- [ ] **Step 4: 컴파일 게이트**

Run: `./gradlew compileKotlin`
Expected: BUILD SUCCESSFUL. (엔티티 생성자 시그니처 변경 → `register()`의 `Device(user = user, ...)`는 non-null User를 넘기므로 그대로 통과.)

- [ ] **Step 5: 커밋**

```bash
git add src/main/resources/db/migration/V20__devices_user_nullable.sql src/main/kotlin/com/neulbom/nook/api/domain/device/Device.kt
git commit -m "feat(device): devices.user_id nullable — 제조 시 미claim Device 허용"
```

---

### Task A2: 배치 발급이 Device를 선생성 + deviceId 반환

**Files:**

- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/dto/AdminProvisioningResponse.kt`
- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt:52-66`

**Interfaces:**

- Consumes: `Device(user: User?, ...)`(A1), `deviceRepository.save`, `provisioningRepository.save`.
- Produces: `AdminProvisioningResponse(provisioningId, deviceId, deviceKey, claimCode)` — deviceId는 펌웨어 플래시용. web(D1)이 소비.

- [ ] **Step 1: 응답 DTO에 deviceId 추가** (`AdminProvisioningResponse.kt`)

```kotlin
data class AdminProvisioningResponse(
    val provisioningId: UUID,
    val deviceId: UUID,
    val deviceKey: String,
    val claimCode: String,
)
```

(KDoc의 `@property`에 `deviceId 미claim Device의 id(펌웨어 각인용)` 한 줄 추가.)

- [ ] **Step 2: createBatch가 Device를 먼저 만들게 수정** (`ProvisioningService.createBatch`)

```kotlin
    @Transactional
    fun createBatch(count: Int, batchLabel: String?): List<AdminProvisioningResponse> =
        (1..count).map {
            val deviceKey = generateUniqueDeviceKey()
            // 제조 시점에 신원(device.id) 확정 — 주인 없는(user=null) Device를 먼저 만든다.
            val device = deviceRepository.save(
                Device(user = null, name = DEFAULT_DEVICE_NAME, deviceKey = deviceKey),
            )
            val saved = provisioningRepository.save(
                DeviceProvisioning(
                    deviceKey = deviceKey,
                    claimCode = generateUniqueClaimCode(),
                    batchLabel = batchLabel,
                ),
            )
            AdminProvisioningResponse(
                provisioningId = saved.id!!,
                deviceId = device.id!!,
                deviceKey = saved.deviceKey,
                claimCode = formatClaimCode(saved.claimCode),
            )
        }
```

(provisioning↔device 연결은 unique한 `device_key`로 한다 — claimedDeviceId는 claim 시점에만 세팅. `DEFAULT_DEVICE_NAME`은 기존 companion 상수 "새 화분" 재사용.)

- [ ] **Step 3: 컴파일 게이트**

Run: `./gradlew compileKotlin`
Expected: BUILD SUCCESSFUL.

- [ ] **Step 4: 커밋**

```bash
git add src/main/kotlin/com/neulbom/nook/api/domain/device/dto/AdminProvisioningResponse.kt src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt
git commit -m "feat(provisioning): 배치 발급 시 미claim Device 선생성 + deviceId 반환"
```

---

### Task A3: claim이 선생성 Device에 주인만 붙임

**Files:**

- Modify: `src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt:78-102`

**Interfaces:**

- Consumes: `deviceRepository.findByDeviceKey(String): Device?`(기존), `Device.user`(A1 var).
- Produces: 동작 변경만 — 계약(`POST /devices/claim`) 시그니처 불변. 반환 `DeviceResponse`(key 마스킹).

- [ ] **Step 1: claim 수정 — Device 신규생성 대신 선생성분에 user 부착**

```kotlin
    @Transactional
    fun claim(userId: UUID, rawCode: String, name: String?): DeviceResponse {
        val code = normalizeClaimCode(rawCode)
        val provisioning = provisioningRepository.findByClaimCode(code)
            ?: throw BusinessException("CLAIM_CODE_NOT_FOUND", "등록 코드를 찾을 수 없습니다.", HttpStatus.NOT_FOUND)
        if (provisioning.isClaimed) {
            throw BusinessException("CLAIM_CODE_ALREADY_USED", "이미 등록에 사용된 코드입니다.", HttpStatus.CONFLICT)
        }
        val user = userRepository.findById(userId).orElseThrow {
            BusinessException("USER_NOT_FOUND", "사용자를 찾을 수 없습니다.", HttpStatus.NOT_FOUND)
        }
        // 제조 시 미리 만든 미claim Device를 device_key로 찾아 주인만 붙인다.
        val device = deviceRepository.findByDeviceKey(provisioning.deviceKey)
            ?: throw BusinessException("DEVICE_NOT_FOUND", "기기를 찾을 수 없습니다.", HttpStatus.NOT_FOUND)
        if (device.user != null) {
            throw BusinessException("CLAIM_CODE_ALREADY_USED", "이미 등록에 사용된 코드입니다.", HttpStatus.CONFLICT)
        }
        device.user = user
        if (!name.isNullOrBlank()) device.name = name
        provisioning.claimedAt = OffsetDateTime.now()
        provisioning.claimedDeviceId = device.id
        return DeviceResponse.from(device, maskKey = true)
    }
```

- [ ] **Step 2: 컴파일 게이트**

Run: `./gradlew compileKotlin`
Expected: BUILD SUCCESSFUL.

- [ ] **Step 3: 커밋**

```bash
git add src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt
git commit -m "feat(provisioning): claim은 선생성 Device에 주인만 부착(신규 생성 안 함)"
```

---

### Task A4: EMQX 인증 위임 엔드포인트 `POST /internal/mqtt/auth`

**Files:**

- Create: `src/main/kotlin/com/neulbom/nook/api/domain/device/InternalMqttAuthController.kt`
- Create: `src/test/kotlin/com/neulbom/nook/api/domain/device/InternalMqttAuthControllerTest.kt`
- Modify: `src/main/kotlin/com/neulbom/nook/api/global/config/SecurityConfig.kt:62-63`
- Modify: `src/main/resources/application.yaml`, `src/main/resources/application-prod.yaml`

**Interfaces:**

- Consumes: `deviceRepository.findByDeviceKey(String): Device?`, `Device.isActive`, `Device.id`.
- Produces: `POST /internal/mqtt/auth` (헤더 `X-Internal-Token`, body `{clientid,username,password}`) → `{"result":"allow"|"deny"}`. EMQX(Phase B)가 소비.

- [ ] **Step 1: 실패 테스트 작성** (`InternalMqttAuthControllerTest.kt`, MockK/JUnit5)

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.global.exception.BusinessException
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.Test
import java.util.UUID

class InternalMqttAuthControllerTest {
    private val deviceRepository = mockk<DeviceRepository>()
    private val controller = InternalMqttAuthController(deviceRepository, "secret-token")

    @Test
    fun `유효한 device_key와 일치하는 username이면 allow`() {
        val id = UUID.randomUUID()
        val device = mockk<Device>()
        every { device.isActive } returns true
        every { device.id } returns id
        every { deviceRepository.findByDeviceKey("key123") } returns device

        val res = controller.auth("secret-token", MqttAuthRequest("c1", id.toString(), "key123"))
        assertEquals("allow", res.result)
    }

    @Test
    fun `없는 key면 deny`() {
        every { deviceRepository.findByDeviceKey(any()) } returns null
        val res = controller.auth("secret-token", MqttAuthRequest("c1", "u", "bad"))
        assertEquals("deny", res.result)
    }

    @Test
    fun `비활성 기기면 deny`() {
        val id = UUID.randomUUID()
        val device = mockk<Device>()
        every { device.isActive } returns false
        every { device.id } returns id
        every { deviceRepository.findByDeviceKey("key123") } returns device
        val res = controller.auth("secret-token", MqttAuthRequest("c1", id.toString(), "key123"))
        assertEquals("deny", res.result)
    }

    @Test
    fun `내부 토큰 불일치면 401`() {
        assertThrows<BusinessException> {
            controller.auth("wrong", MqttAuthRequest("c1", "u", "k"))
        }
    }
}
```

- [ ] **Step 2: 테스트 실패 확인 (컴파일 실패 = 아직 컨트롤러 없음)**

Run: `./gradlew compileTestKotlin`
Expected: FAIL — `InternalMqttAuthController`/`MqttAuthRequest` unresolved.

- [ ] **Step 3: 컨트롤러 + DTO 구현** (`InternalMqttAuthController.kt`)

```kotlin
package com.neulbom.nook.api.domain.device

import com.neulbom.nook.api.global.exception.BusinessException
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/**
 * EMQX 브로커가 MQTT CONNECT 인증을 위임하는 내부 엔드포인트.
 * 유저(JWT) 인증이 아니라 공유 시크릿(X-Internal-Token)으로 EMQX만 호출하게 막는다.
 * 응답은 EMQX HTTP authenticator 규약: {"result":"allow"|"deny"}.
 */
@RestController
@RequestMapping("/internal/mqtt")
class InternalMqttAuthController(
    private val deviceRepository: DeviceRepository,
    @Value("\${internal.mqtt-token:}") private val internalToken: String,
) {
    /**
     * device_key(=password)로 활성 기기를 찾고, username(=device.id)이 일치하면 allow.
     *
     * @throws BusinessException 내부 토큰 불일치(401)
     */
    @PostMapping("/auth")
    fun auth(
        @RequestHeader(value = "X-Internal-Token", required = false) token: String?,
        @RequestBody req: MqttAuthRequest,
    ): MqttAuthResponse {
        if (internalToken.isBlank() || token != internalToken) {
            throw BusinessException("INTERNAL_TOKEN_MISMATCH", "내부 토큰 불일치", HttpStatus.UNAUTHORIZED)
        }
        val device = deviceRepository.findByDeviceKey(req.password.orEmpty())
        val ok = device != null && device.isActive && device.id.toString() == req.username
        return MqttAuthResponse(if (ok) "allow" else "deny")
    }
}

/** EMQX가 보내는 인증 요청. clientid/username/password는 EMQX authn placeholder 매핑. */
data class MqttAuthRequest(val clientid: String?, val username: String?, val password: String?)

/** EMQX HTTP authenticator 규약 응답. */
data class MqttAuthResponse(val result: String)
```

- [ ] **Step 4: SecurityConfig에 `/internal/**` 공개 추가** (`SecurityConfig.kt`, 기존 permitAll 블록 끝 `actuator` 다음 줄에)

```kotlin
                    .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                    .requestMatchers("/internal/**").permitAll()   // EMQX 인증 위임(컨트롤러가 X-Internal-Token으로 방어)
```

- [ ] **Step 5: 설정에 내부 토큰 추가** (`application.yaml` + `application-prod.yaml` 양쪽, 최상위 키로)

```yaml
internal:
  mqtt-token: ${INTERNAL_MQTT_TOKEN:}
```

(prod는 EC2 `.env`/compose에 `INTERNAL_MQTT_TOKEN=<강한 랜덤값>` 주입 — Phase B에서 EMQX에도 같은 값. 빈 값이면 컨트롤러가 전부 401이라 안전하게 닫힘.)

- [ ] **Step 6: 테스트 통과 확인**

Run: `./gradlew compileTestKotlin test --tests "*InternalMqttAuthControllerTest"`
Expected: 4 tests PASS. (Docker 불필요 — MockK 순수 단위테스트.)

- [ ] **Step 7: 커밋**

```bash
git add src/main/kotlin/com/neulbom/nook/api/domain/device/InternalMqttAuthController.kt src/test/kotlin/com/neulbom/nook/api/domain/device/InternalMqttAuthControllerTest.kt src/main/kotlin/com/neulbom/nook/api/global/config/SecurityConfig.kt src/main/resources/application.yaml src/main/resources/application-prod.yaml
git commit -m "feat(mqtt): EMQX 인증 위임 엔드포인트 POST /internal/mqtt/auth + 내부 토큰"
```

---

### ▶ 배포 체크포인트 A (타스님)

api를 배포하고 URL로 검증한다(서버 SSH 없이 curl). `INTERNAL_MQTT_TOKEN` env를 EC2에 먼저 주입.

- [ ] dev → main 병합 → GitHub Actions → EC2 (Flyway가 V20 자동 적용).
- [ ] 부팅 로그: `Started NookApiApplicationKt` + `Schema "public" is up to date`.
- [ ] 발급 API가 deviceId 포함하는지: 관리자 로그인 후
      `curl -X POST https://54.180.153.37.nip.io/api/v1/admin/devices -H "Authorization: Bearer <admin>" -H 'Content-Type: application/json' -d '{"count":1}'`
      → 응답에 `deviceId` 존재.
- [ ] 인증 위임: `curl -X POST https://54.180.153.37.nip.io/internal/mqtt/auth -H "X-Internal-Token: <token>" -H 'Content-Type: application/json' -d '{"clientid":"c","username":"<위 deviceId>","password":"<위 deviceKey>"}'` → `{"result":"allow"}`. 틀린 password → `deny`. 틀린 토큰 → 401.

---

# Phase B — EMQX 브로커 (EC2 ops, 코드 아님)

> 브로커는 EC2에서 도는 EMQX. 코드가 아니라 **브로커 설정**을 바꾼다. 타스님이 EMQX 대시보드(`:18083`)에서 적용. 이 태스크의 산출물은 **런북 문서 + 적용 확인**.

### Task B1: 익명 금지 + HTTP 인증 위임 + ACL 런북

**Files:**

- Create: `D:\workspace\neulbom-api\neulbom-nook-api\docs\emqx-auth-setup.md`

**Interfaces:**

- Consumes: `POST /internal/mqtt/auth`(A4, 배포됨).
- Produces: 인증된 기기만 `nook/<device.id>/#`를 pub/sub. firmware(Phase C)가 이 환경에 접속.

- [ ] **Step 1: 버전 확인** — 대시보드에서 EMQX 버전 확인. 아래는 EMQX 5.x 기준. 4.x면 규약(HTTP auth 응답 포맷·ACL 문법)이 달라 런북에 그 버전 문법으로 조정.

- [ ] **Step 2: 런북 작성** (`docs/emqx-auth-setup.md`) — 아래 절차를 문서화

```markdown
# EMQX 인증/인가 설정 (기기 MQTT 하드닝)

대상: EC2의 EMQX 5.x. 대시보드 http://<ec2>:18083.
목적: 익명 접속 차단 + device_key 기반 인증(백엔드 위임) + 기기별 토픽 격리.

## 1. 익명 접속 차단

Dashboard > Access Control > Authentication 에서 익명 허용(anonymous)을 끈다.
(또는 emqx.conf: `allow_anonymous = false`.)

## 2. HTTP 인증(Authentication) 추가

Access Control > Authentication > Create > HTTP:

- Method: POST
- URL: https://54.180.153.37.nip.io/internal/mqtt/auth
- Headers: `X-Internal-Token: <INTERNAL_MQTT_TOKEN 과 동일 값>`, `Content-Type: application/json`
- Body(JSON):
  {
  "clientid": "${clientid}",
      "username": "${username}",
  "password": "${password}"
  }
- 성공 판정: response body `result` == `allow`.

기기는 username=<device.id>, password=<device_key> 로 접속한다(펌웨어에서 설정).

## 3. 인가(Authorization / ACL) — 기기별 토픽 격리

Access Control > Authorization > Create > Built-in Database(또는 File) 규칙:

- 클라이언트는 `nook/${username}/#` 토픽만 publish/subscribe 허용.
- 그 외 토픽 deny.
  백엔드(nook-api) 접속 계정(MQTT_USERNAME)은 `nook/#` 전체 subscribe/publish 허용(관리자급, 별도 규칙).

## 4. 백엔드 자신의 접속

nook-api는 MQTT_USERNAME/PASSWORD(env)로 접속 중. 이 계정은 위 HTTP 인증 대상에서 제외하거나
(username이 device.id 형식이 아니라 deny됨) → 별도 built-in 계정으로 허용. 백엔드가 못 붙으면
센서 수신이 끊기므로 반드시 확인.

## 5. 검증

mosquitto_pub -h <ec2> -p 1883 -u <device.id> -P <device_key> -t "nook/<device.id>/sensor" -m '{"temperature":25}'
→ 성공.
같은 자격증명으로 -t "nook/<다른 id>/sensor" → 거부(ACL).
-u "" -P "" (익명) → 거부.
```

- [ ] **Step 3: 브로커에 적용** (타스님) — 위 1~4를 대시보드에서 적용.

- [ ] **Step 4: 검증** — 런북 §5의 mosquitto 명령으로 allow/deny 확인. + nook-api가 여전히 브로커에 붙어 있는지(대시보드 Clients에 `nook-api-*` 존재).

- [ ] **Step 5: 커밋**

```bash
cd /d/workspace/neulbom-api/neulbom-nook-api
git add docs/emqx-auth-setup.md
git commit -m "docs(mqtt): EMQX 익명금지+HTTP 인증위임+ACL 설정 런북"
```

---

# Phase C — firmware (nook-firmware/nook-node)

> Arduino IDE로 유닛에 플래시. 자동화 테스트 없음 → **시리얼 모니터(115200)로 수동 검증**. 각 유닛의 `secrets.h`에 발급받은 device.id/device_key를 넣는다.

### Task C1: MQTT를 device_key로 인증 접속

**Files:**

- Modify: `secrets.example.h`, `secrets.h`
- Modify: `nook-node.ino:216-236` (mqttEnsure)

**Interfaces:**

- Consumes: EMQX 인증 환경(Phase B). `DEVICE_ID`, 신규 `DEVICE_KEY`.
- Produces: 인증된 MQTT 접속(username=DEVICE_ID, password=DEVICE_KEY).

- [ ] **Step 1: secrets에 DEVICE_KEY 추가** (`secrets.example.h` — MQTT_USERNAME/PASSWORD 제거, DEVICE_KEY 추가)

```cpp
// ---------- 기기 식별자/인증 ----------
// 관리자 발급 페이지에서 나온 값. device_id는 MQTT 토픽/식별자, device_key는 인증 비밀.
#define DEVICE_ID   "00000000-0000-0000-0000-000000000000"   // 발급된 device id(UUID)
#define DEVICE_KEY  "0000000000000000000000000000000000000000"  // 발급된 device key(비밀 — 노출 금지)

// ---------- MQTT 브로커 (EMQX) ----------
#define MQTT_BROKER "54.380.123.77"
#define MQTT_PORT   1883
```

(실제 `secrets.h`에는 발급받은 실값을 넣는다. `secrets.h`는 gitignore.)

- [ ] **Step 2: mqttEnsure를 인증 접속으로 수정** (`nook-node.ino`, 익명 분기 제거)

```cpp
  Serial.print("[MQTT] 접속 시도... ");
  // device_key를 비밀번호로 인증(username=DEVICE_ID). 익명 접속 제거.
  // LWT: 노드가 죽으면 브로커가 status=offline(retain)을 대신 발행한다.
  bool ok = mqtt.connect(DEVICE_ID, DEVICE_ID, DEVICE_KEY, TOPIC_STATUS, 1, true, "offline");
```

(기존 `bool ok = (strlen(MQTT_USERNAME) > 0) ? ... : ...;` 3줄을 위 한 줄로 교체.)

- [ ] **Step 3: 플래시 + 시리얼 검증** (WiFi는 아직 하드코딩 상태 — C2 전이라 임시로 secrets.h에 WIFI_SSID/PASSWORD 남겨두고 이 태스크만 검증. C2에서 제거)

Run: Arduino IDE 업로드 → 시리얼 모니터.
Expected: `[MQTT] 접속 시도... 연결됨` + 백엔드/대시보드에 `nook/<device.id>/sensor` 수신. 잘못된 DEVICE_KEY로 바꾸면 `실패(rc=...)`(EMQX가 거부).

- [ ] **Step 4: 커밋**

```bash
cd /d/workspace/nook-firmware
git add nook-node/nook-node.ino nook-node/secrets.example.h
git commit -m "feat(firmware): MQTT를 device_key로 인증 접속(익명 제거)"
```

(`secrets.h`는 gitignore라 커밋 안 됨 — 정상.)

---

### Task C2: WiFiManager SoftAP 프로비저닝

**Files:**

- Modify: `nook-node.ino` (include 추가, `wifiConnect`→WiFiManager, `loop` 앞부분, `secrets.example.h` WiFi 매크로 제거)

**Interfaces:**

- Consumes: WiFiManager 라이브러리(tzapu, Library Manager 설치).
- Produces: WiFi 미설정 시 SoftAP `Nook-Setup` 포털, 설정되면 STA 자동접속. 로컬 급수 non-blocking 유지.

- [ ] **Step 1: 라이브러리 설치** — Arduino IDE Library Manager에서 **"WiFiManager" by tzapu** 설치.

- [ ] **Step 2: include + 전역 객체 추가** (`nook-node.ino` 상단 include 블록 + 전역)

```cpp
#include <WiFiManager.h>    // Library Manager: "WiFiManager" by tzapu (SoftAP 캡티브 포털)
```

전역 선언부(`WiFiClient net;` 근처)에:

```cpp
WiFiManager  wm;
```

- [ ] **Step 3: wifiConnect를 WiFiManager로 교체** (`nook-node.ino:170-185`)

```cpp
// ================= 네트워크: WiFi (SoftAP 프로비저닝) =================
// 저장된 WiFi 자격증명이 있으면 STA로 자동접속, 없으면 SoftAP(Nook-Setup) 캡티브 포털을 연다.
// non-blocking: 포털 대기 중에도 loop()의 로컬 급수 로직이 멈추지 않는다.
void wifiSetup() {
  WiFi.mode(WIFI_STA);
  wm.setConfigPortalBlocking(false);   // 포털을 백그라운드로 — 로컬 급수 방해 금지
  wm.setConfigPortalTimeout(0);        // 설정 완료 전까지 포털 유지

  if (wm.autoConnect("Nook-Setup")) {
    Serial.printf("[WiFi] 연결됨. IP=%s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("[WiFi] 설정 포털 열림(SSID: Nook-Setup). 폰으로 접속해 집 WiFi를 입력하세요.");
    Serial.println("       (설정 전까지 오프라인 로컬 급수로 계속 동작합니다.)");
  }
}
```

- [ ] **Step 4: setup()에서 호출 교체 + loop()에 process 추가**

`setup()`의 `wifiConnect();` → `wifiSetup();` 로 변경.
`loop()` 최상단(`if (CALIBRATION_MODE)` 다음)에 포털 서비스 + 시리얼 재설정 추가:

```cpp
  wm.process();   // 비블로킹 SoftAP 포털 처리 (열려있을 때만 동작)

  // WiFi 재설정: 시리얼에 'r' 입력 시 저장된 자격증명 초기화 후 재부팅(테스트/재배포용)
  if (Serial.available() && Serial.read() == 'r') {
    Serial.println("[WiFi] 설정 초기화 후 재부팅");
    wm.resetSettings();
    ESP.restart();
  }
```

- [ ] **Step 5: secrets에서 WiFi 매크로 제거** (`secrets.example.h`, `secrets.h`) — `WIFI_SSID`/`WIFI_PASSWORD` 줄 삭제(이제 포털이 관리). C1에서 임시로 남겼던 것 제거.

- [ ] **Step 6: 플래시 + 검증**

Run: 업로드 → 시리얼 모니터 + 폰 WiFi 목록.
Expected:

1. 첫 부팅(저장 없음): 시리얼에 "설정 포털 열림" + 폰 WiFi 목록에 `Nook-Setup` 나타남.
2. 폰으로 `Nook-Setup` 접속 → 캡티브 포털(자동 팝업) → 집 WiFi 선택 + 비번 입력 → 저장.
3. 기기 재접속 → 시리얼 `[WiFi] 연결됨. IP=...` → `[MQTT] ... 연결됨` → 센서 수신.
4. 포털 대기 중에도 시리얼에 `[대기]`/`[토양]` 측정·급수 로그가 계속 찍힘(로컬 로직 생존).
5. 시리얼에 `r` 입력 → 초기화·재부팅 → 다시 포털.

- [ ] **Step 7: 커밋**

```bash
cd /d/workspace/nook-firmware
git add nook-node/nook-node.ino nook-node/secrets.example.h
git commit -m "feat(firmware): SoftAP 캡티브 포털 WiFi 프로비저닝(WiFiManager, non-blocking)"
```

---

# Phase D — web (neulbom-nook-web)

> `cd /d/workspace/neulbom-web/neulbom-nook-web`. 브랜치 `dev`.

### Task D1: 발급 화면에 device id 노출(플래시용)

**Files:**

- Modify: `src/types/index.ts:25-29`
- Modify: `src/pages/admin/AdminDevicesPage.tsx`

**Interfaces:**

- Consumes: `adminApi.createDevices` 응답(A2로 `deviceId` 포함).
- Produces: 관리자 화면에 device id + device key + 등록코드 3종 노출·복사.

- [ ] **Step 1: 타입에 deviceId 추가** (`src/types/index.ts`)

```ts
export interface AdminProvisioning {
  provisioningId: string
  deviceId: string
  deviceKey: string
  claimCode: string
}
```

- [ ] **Step 2: 결과 목록에 device id 행 추가** (`AdminDevicesPage.tsx`, 각 item의 device key 행 위에)

```tsx
                  <div className={s.itemRow}>
                    <span className={s.itemLabel}>device id</span>
                    <span className={s.deviceKey}>{r.deviceId}</span>
                  </div>
                  <div className={s.itemRow}>
                    <span className={s.itemLabel}>device key</span>
                    <span className={s.deviceKey}>{r.deviceKey}</span>
                  </div>
```

- [ ] **Step 3: 복사 포맷에 device id 포함 + 안내문 수정** (`AdminDevicesPage.tsx`)

`copyAll`의 text 라인:

```tsx
// claim_code[TAB]device_id[TAB]device_key 한 줄씩 — 스프레드시트/플래시용
const text = result.map((r) => `${r.claimCode}\t${r.deviceId}\t${r.deviceKey}`).join('\n')
```

경고 Alert 문구:

```tsx
              전체 값은 이 화면에서만 볼 수 있어요. device id와 device key를 펌웨어(secrets.h)에 넣고,
              등록 코드는 포장에 인쇄하세요.
```

- [ ] **Step 4: 게이트**

Run: `npx tsc --noEmit && npm run lint`
Expected: 0 에러.

- [ ] **Step 5: 수동 확인** (배포된 백엔드 대상) — tass 로그인 → `/neulbom-backoffice/devices` → 1개 생성 → device id/key/등록코드 3종 노출, 전체복사 3열 확인.

- [ ] **Step 6: 커밋**

```bash
git add src/types/index.ts src/pages/admin/AdminDevicesPage.tsx
git commit -m "feat(admin): 발급 화면에 device id 노출(펌웨어 플래시용)"
```

---

## 최종 검증 — 전체 사슬 E2E (수동, 실기 1대)

- [ ] 관리자 발급(web) → device id/key/등록코드 확보.
- [ ] device id/key를 유닛 `secrets.h`에 넣고 플래시.
- [ ] 새 계정 회원가입/로그인 → claim 화면에 등록코드 입력 → 200(내 기기로 연결).
- [ ] 유닛 전원 ON → `Nook-Setup` 포털 → 집 WiFi 입력 → 접속.
- [ ] EMQX 인증 통과 → `nook/<device.id>/sensor` 수신 → **그 계정 화면에 센서값 표시**.
- [ ] 화면에서 급수/조명 명령 → 유닛 시리얼에 수신 로그 → 동작.
- [ ] (음성) 잘못된 device_key로 접속 시 거부 / 익명 거부 / 다른 토픽 거부.

---

## Self-Review (계획 대 스펙)

- **스펙 커버리지:** 결정1(신원 선생성)=A1·A2·A3 / 결정2(MQTT 인증)=A4·B1·C1 / 결정3(SoftAP)=C2 / 발급값 노출=D1. §7 검증전략=배포 체크포인트 A + 최종 E2E. 전 항목 태스크 존재.
- **플레이스홀더:** 없음(모든 코드/설정/검증 명령 실체 기재). EMQX 문법만 "버전 확인 후 조정" 조건부 — B1 Step1에서 게이트.
- **타입 정합성:** `AdminProvisioningResponse(provisioningId, deviceId, deviceKey, claimCode)`(A2) ↔ web `AdminProvisioning`(D1) 동일. `MqttAuthRequest(clientid,username,password)`/`MqttAuthResponse(result)`(A4)가 테스트·EMQX body와 일치. firmware `DEVICE_ID`/`DEVICE_KEY` ↔ auth의 username/password 일치.
- **알려진 리스크(스펙 §9):** EMQX 버전 규약 / WiFiManager non-blocking(C2 Step4 `wm.process()`로 해소) / user_id nullable 파급(A1 Step3 grep 게이트) / 미claim 데이터 비노출(user=null이라 findByIdAndUserId 자연 격리).
