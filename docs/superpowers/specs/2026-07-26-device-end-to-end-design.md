# 기기 End-to-End 설계 — 제조 → claim → 인증된 센서 수신

- 작성일: 2026-07-26
- 대상 저장소: **firmware**(`nook-firmware/nook-node`) / **api**(`neulbom-nook-api`) / **EMQX**(EC2 브로커 ops) / **web**(`neulbom-nook-web`)
- 선행 정본: [`neulbom-nook-web/docs/provisioning-claim.md`](../../provisioning-claim.md) — claim 모델(§9-1 기기 인증, §9-2 WiFi 프로비저닝의 미설계분을 이 문서가 채운다)
- 관련: `neulbom-nook-api/docs/운영-사용-매뉴얼.md` §3-2(발급 페이지와 펌웨어가 따로 노는 갭)

## 1. 배경 — 왜 지금 안 되는가

최종 비전은 **"사용자가 기기를 받아 박스 QR을 찍고 회원가입/로그인하면, 기기가 집 WiFi에 붙고, 그 사용자 계정으로 방금 그 기기의 센서 데이터가 흘러들어오고 제어까지 된다"** 이다.

지금 실제 데이터 경로에는 **인증이 0**이고, **신원 타이밍이 어긋나** 있다.

```
펌웨어 --(secrets.h 하드코딩 WiFi)--> 집 WiFi
       --(MQTT 익명 접속, clientId=DEVICE_ID)--> EMQX (익명 허용)
       --publish nook/<DEVICE_ID>/sensor-->
백엔드 MqttSubscriber: 토픽에서 UUID를 뽑아 그대로 신뢰 → 저장  (검증 없음)
```

핵심 문제 두 가지:

1. **인증 없음.** EMQX가 익명 접속을 허용하고, 백엔드는 토픽에 박힌 UUID를 그대로 신뢰한다. `device_key`는 REST용 필터([`DeviceKeyAuthenticationFilter`](../../../../../neulbom-api/neulbom-nook-api/src/main/kotlin/com/neulbom/nook/api/global/filter/DeviceKeyAuthenticationFilter.kt))에만 존재하고 **펌웨어는 REST를 안 쓰므로 device_key는 놀고 있다.** UUID만 알면 누구나 그 토픽에 개입할 수 있다.
2. **신원 타이밍 불일치.** `Device`(그래서 `device.id`)는 사용자가 **claim하는 순간** 생성된다([`ProvisioningService.claim`](../../../../../neulbom-api/neulbom-nook-api/src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt)). 그런데 파이프라인 전체(토픽·라우팅·프론트 URL)가 `device.id`를 신원으로 쓴다. **펌웨어를 굽는 제조 시점엔 그 신원이 아직 없다.** 그래서 구방식은 "claim 먼저 → 나온 UUID를 secrets.h에 넣어 플래시"로 거꾸로 돌아갔고, 대량 제조에선 성립하지 않는다.

## 2. 목표 / 비목표

### 목표 (이번 스펙 MVP)

손수 제작한 테스트기 몇 대를 **신방식으로 실제 end-to-end 동작**시킨다:

1. **신원 재설계** — 제조 시점에 `device.id`·`device_key`가 확정되도록 배치 발급이 `Device`를 미리 만든다.
2. **MQTT 기기 인증** — `device_key`를 MQTT 자격증명으로 쓰고, EMQX가 백엔드에 인증을 위임한다.
3. **WiFi 프로비저닝** — SoftAP 캡티브 포털로 사용자가 집 WiFi를 기기에 전달한다.

이 3개가 되면: 관리자 발급 → device.id+device_key 플래시 → 배송 → 사용자 claim(코드 입력) + SoftAP로 WiFi → device_key로 인증된 센서 수신 → 계정 화면 표시 + 제어.

### 비목표 (이후 로드맵 — §8)

- QR **스캔** UI / 딥링크 자동 claim (이번엔 claim 코드 **수동 입력**으로 검증).
- 제조 **플래시 지그**(NVS 대량 주입). 이번엔 유닛별 `secrets.h` 손 플래시.
- device_key **rotate**, `GET /devices` 응답에서 key 완전 제거(provisioning-claim §6).
- MQTT **TLS**(8883). 이번엔 1883 평문 유지 + 인증/ACL만.
- BLE 프로비저닝(Phase 7 네이티브 앱).

## 3. 핵심 결정

### 결정 1. 신원 = `device.id`, **제조 때 Device를 미리 만든다**

`device.id`가 인바운드(sensor/status)·아웃바운드(command)·프론트 URL의 단일 신원축이다. 이걸 **유지**하는 게 변경 폭이 압도적으로 작다. 대신 그 신원이 제조 시점에 존재하도록 생성 시점을 앞당긴다.

- `devices.user_id`를 **nullable**로 바꾼다. (제조됐지만 아직 안 팔린/미claim 기기는 주인이 없음 — 의미상으로도 옳다.)
- **배치 발급**([`ProvisioningService.createBatch`](../../../../../neulbom-api/neulbom-nook-api/src/main/kotlin/com/neulbom/nook/api/domain/device/ProvisioningService.kt))이 provisioning 행 + **미claim `Device`(user=null)**를 함께 만든다. → `device.id`·`device_key`가 제조 시점 확정.
- **claim**은 그 Device에 `user`만 붙인다(provisioning은 claimed 처리). Device를 새로 만들지 않는다. provisioning↔device 연결은 이미 unique한 `device_key`로 찾는다(`deviceRepository.findByDeviceKey`).
- 결과: 펌웨어 토픽·백엔드 인/아웃 라우팅·프론트 URL **전부 그대로.** 추가되는 건 "인증"과 "선생성"뿐.

**대안(기각):** 토픽을 `device_key`나 provisioning.id로 키잉 → 펌웨어+백엔드 인/아웃 토픽을 전부 바꾸고 변환 계층이 생김. `user_id` nullable 하나를 피하려고 훨씬 큰 변경을 감수하게 되어 기각.

### 결정 2. MQTT 인증 = `device_key`를 비밀번호로, **EMQX가 백엔드에 인증 위임**

- **펌웨어**: `mqtt.connect(clientId=DEVICE_ID, username=DEVICE_ID, password=DEVICE_KEY, ...)`. (지금 익명 → 인증. connect 시그니처는 이미 user/pass를 받음.)
- **EMQX (EC2 ops)**: 익명 금지. **HTTP 인증(authn)**을 백엔드로 위임 → 신규 `POST /internal/mqtt/auth`가 `username`(=device.id)·`password`(=device_key)가 **활성 기기와 일치**하는지 검증해 allow/deny. + **ACL(authz)**: 각 클라이언트는 `nook/${username}/#`만 pub/sub(자기 토픽만).
- **효과**: `device.id`는 "비밀 아닌 식별자"가 되어 **URL 노출이 무해**(provisioning-claim §9-1 근본 해결). device_key 유출 시 기기 비활성/rotate로 즉시 차단(**DB가 단일 진실**).

**대안(기각):** ① EMQX 내장 DB에 배치 때 자격증명 주입 → 진실이 두 곳(DB+브로커), 폐기 동기화 필요. ② TLS 클라이언트 인증서 → 보안 최상이나 ESP32 인증서 각인·관리가 테스트베드에 과함. 둘 다 이후 옵션.

### 결정 3. WiFi 프로비저닝 = **SoftAP 캡티브 포털**

- 펌웨어 부팅 시 NVS에 저장된 WiFi 자격증명 확인. 없으면 SoftAP `Nook-Setup-XXXX`로 뜨고 캡티브 포털을 연다.
- 사용자: 폰을 `Nook-Setup` 핫스팟에 접속 → 기기가 띄운 페이지에서 **주변 WiFi 목록 중 집 WiFi 선택 + 비번 1회 입력** → 기기가 NVS 저장 → 재부팅 후 STA 모드로 집 WiFi 접속.
- 라이브러리: **WiFiManager(tzapu)** 권장 — SoftAP+캡티브 포털+NVS 저장을 표준 제공(직접 구현 금지). WiFi **재설정**용 리셋 경로(부팅 시 특정 조건/버튼 롱프레스 또는 저장 초기화) 하나 둔다.
- **device.id/device_key는 WiFi와 분리** — 이 둘은 `secrets.h`(제조 각인), WiFi만 포털로 받는다. 포털에 device_key를 입력받지 않는다(비밀 노출 금지).
- 네트워크가 끊겨도 로컬 자동급수가 계속되는 현재 설계 원칙 유지(SoftAP/STA 전환이 로컬 로직을 막지 않게).

## 4. 저장소별 변경

### 4-1. api (`neulbom-nook-api`)

| 항목                                | 변경                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 마이그레이션                        | **`V20__devices_user_nullable.sql`** — `devices.user_id`를 `DROP NOT NULL`. (다음 자유 번호 V20 확인)                                                                                                                                                                  |
| `Device.kt`                         | `user: User` → `user: User?` (`@JoinColumn(nullable = true)`). user 비어있는 기기 허용.                                                                                                                                                                                |
| `ProvisioningService.createBatch`   | provisioning 저장 **전에** `Device(user=null, name=기본, deviceKey)` 저장 → 응답에 **`deviceId` 추가**.                                                                                                                                                                |
| `AdminProvisioningResponse`         | `deviceId: UUID` 필드 추가(펌웨어 플래시용 — 관리자 화면에 노출).                                                                                                                                                                                                      |
| `ProvisioningService.claim`         | Device를 새로 만들지 않고 `deviceRepository.findByDeviceKey(provisioning.deviceKey)`로 미claim Device를 찾아 `user` 부착. 이미 user 있으면 409(이중 claim 방어, provisioning.isClaimed와 이중 가드).                                                                   |
| `DeviceService.findAllByUserId` 등  | user=null 기기는 어차피 userId 조회에 안 걸림(자연 격리). `register`(수동 등록)는 user 필수 유지. null 역참조 지점 점검.                                                                                                                                               |
| **신규** `POST /internal/mqtt/auth` | EMQX authn 위임 엔드포인트. body(EMQX가 보냄): `{clientid, username, password}`. 검증: `deviceRepository.findByDeviceKey(password)`가 존재 & `isActive` & `id.toString() == username` → allow. EMQX 5.x HTTP authn 규약에 맞춰 200 `{"result":"allow"}` / 아니면 deny. |
| `SecurityConfig`                    | `/internal/**`는 JWT 밖(EMQX는 유저 아님) permitAll + **공유 시크릿 헤더 `X-Internal-Token`** 검사(EMQX만 호출 가능하게). 값은 env.                                                                                                                                    |
| MQTT 인/아웃 라우팅                 | **변경 없음**(device.id 유지). `MqttSubscriber`가 미claim(user=null) 기기의 센서를 받으면 저장은 되고 노출은 claim으로 게이트됨(정상).                                                                                                                                 |

미claim 기기가 online될 일은 드물지만(집 WiFi 전이라), 인증만 통과하면 저장은 허용한다 — 데이터는 device.id로 항상 쌓이고, 화면 노출은 claim된 주인에게만.

### 4-2. firmware (`nook-firmware/nook-node`)

| 항목                              | 변경                                                                                                                                                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `secrets.h` / `secrets.example.h` | `WIFI_SSID`·`WIFI_PASSWORD` **제거**(이제 포털로 받음). `DEVICE_ID` 유지 + **`DEVICE_KEY` 추가**. `MQTT_BROKER`/`MQTT_PORT` 유지.                                                                                                                            |
| MQTT 접속(`mqttEnsure`)           | 항상 `mqtt.connect(DEVICE_ID, DEVICE_ID, DEVICE_KEY, TOPIC_STATUS, 1, true, "offline")` — username=device.id, password=device_key.                                                                                                                           |
| WiFi(`wifiConnect`)               | 하드코딩 `WiFi.begin(SSID, PW)` → **WiFiManager `autoConnect("Nook-Setup-XXXX")`**. 저장 없으면 SoftAP 포털, 있으면 바로 STA. non-blocking 원칙 유지(포털 대기 중에도 로컬 급수 살아있게 — WiFiManager `setConfigPortalBlocking(false)` 또는 별도 상태머신). |
| WiFi 재설정                       | 저장된 WiFi 초기화 경로 1개(예: 부팅 시 특정 GPIO 조건 → `wm.resetSettings()`).                                                                                                                                                                              |
| 토픽 상수                         | **변경 없음**(`nook/<DEVICE_ID>/*`).                                                                                                                                                                                                                         |

ESP32 하드웨어 교체 불필요 — SoftAP/NVS/MQTT auth 모두 기존 칩 기본 기능. 라이브러리(WiFiManager) 추가 + 펌웨어 재플래시만.

### 4-3. EMQX (EC2 브로커 — ops 설정, 코드 아님)

- **익명 접속 금지** (현재 허용 → 차단).
- **HTTP authn 소스 추가**: `POST https://<api>/internal/mqtt/auth`, 헤더 `X-Internal-Token`, body에 `clientid/username/password` 매핑.
- **ACL(authz) 규칙**: 클라이언트는 `nook/${username}/#` 토픽만 publish/subscribe 허용. 백엔드(nook-api) 커넥션은 전체 `nook/#` 구독 허용(별도 계정).
- 백엔드 자신의 MQTT 계정(현 `MQTT_USERNAME`/`PASSWORD` env)은 관리자급으로 유지.
- 운영 매뉴얼에 EMQX 설정 절차 추가.

### 4-4. web (`neulbom-nook-web`)

- **AdminDevicesPage(발급 화면)**: 배치 응답에 추가된 **`deviceId`를 함께 노출**(펌웨어에 device.id+device_key 둘 다 넣어야 하므로). 복사 UX 확장. — 이번 MVP 포함(이거 없으면 플래시할 값을 못 얻음).
- claim 화면(수동 입력)은 **그대로 사용**. QR 스캔·딥링크·온보딩 안내 화면은 §8 이후.

## 5. End-to-End 시퀀스

### 소비자 목표 흐름 (이 설계의 도달점)

```
[관리자]  발급 페이지에서 개수 입력 → (device.id, device_key, claim_code) 생성
          → device.id + device_key를 펌웨어 secrets.h에 넣어 플래시 → 박스에 claim_code(+QR) 동봉 → 배송

[사용자]  전원 ON → 기기 SoftAP(Nook-Setup) 뜸
          박스 QR → 사이트 회원가입/로그인 → claim_code 입력 → 기기가 내 계정에 연결(claim)
          폰을 Nook-Setup 핫스팟 접속 → 집 WiFi 선택 + 비번 입력 → 기기 저장·재부팅

[기기]    집 WiFi 접속 → MQTT connect(user=device.id, pass=device_key)
          EMQX → POST /internal/mqtt/auth → 백엔드 allow → 접속 → nook/<device.id>/sensor publish

[백엔드]  MqttSubscriber: 인증된 device.id의 센서 저장 → claim된 주인 계정 화면에 표시
          제어: 화면 → POST /devices/{id}/command → nook/<device.id>/command → 기기 수신
```

- **claim과 WiFi 설정은 순서 무관.** 데이터가 계정에 "보이는" 조건은 (기기 online + claim됨) 둘 다. 백엔드는 device.id로 항상 저장하고, 노출만 claim으로 게이트한다.
- 이번 MVP에선 "박스 QR → 회원가입/claim"의 QR **스캔**은 생략, claim_code **수동 입력**으로 동일 결과를 검증한다.

## 6. 데이터 모델 요약

```
device_provisioning (V17, 기존)
  id, device_key(uniq), claim_code(uniq), batch_label, claimed_at, claimed_device_id
devices (V20에서 user_id nullable로)
  id, user_id(NULL 허용 ← 변경), name, device_key, status, last_seen_at, is_active, zone
```

- 배치: `devices` 1행(user=null) + `device_provisioning` 1행(같은 device_key)을 함께 생성.
- claim: device_key로 `devices` 행을 찾아 `user_id` 세팅 + provisioning `claimed_at`/`claimed_device_id` 기록.

## 7. 검증 전략 (로컬 게이트 약함 — Docker 없음)

1. **api 로컬**: `./gradlew compileKotlin` + Docker 불필요 단위테스트. 통합/마이그레이션은 작성만, EC2 배포 시 첫 검증(HANDOFF 4장 전략 동일).
2. **배포 후 URL**: 발급 응답에 device.id 포함 확인 / `POST /internal/mqtt/auth`가 유효 device_key allow·틀린 key deny / 잘못된 X-Internal-Token 거부.
3. **EMQX**: 브로커 콘솔(:18083)에서 익명 거부·authn 소스·ACL 반영 확인. 유효 자격증명으로만 접속되는지.
4. **펌웨어 실기**: 유닛 1대 플래시 → SoftAP 포털로 WiFi 잡기 → 인증 접속 → `nook/<id>/sensor` 수신이 백엔드에 뜨는지 → claim 후 화면 표시·명령 왕복.
5. **회귀**: 기존 수동 등록(`POST /devices`, user 필수)·기존 claim·기존 명령 경로가 안 깨지는지.

## 8. 이후 로드맵 (이번 비목표)

- **QR 스캔 + 딥링크 자동 claim** — `ClaimDevicePage`에 카메라 스캔(@zxing/html5-qrcode), QR payload = `https://<app>/claim?code=…`. HTTPS 컨텍스트 필요.
- **온보딩 안내 화면** — "폰을 Nook-Setup에 연결하세요" 등 SoftAP 유도 UX(이서연·김순자 기준).
- **제조 플래시 지그** — device.id+device_key를 NVS로 대량 주입(유닛별 secrets.h 손 플래시 탈피).
- **device_key rotate** + `GET /devices` 응답 key 완전 제거(provisioning-claim §6).
- **MQTT TLS(8883)**, **BLE 프로비저닝**(Phase 7 앱).

## 9. 열린 항목 / 리스크

- **EMQX 버전별 authn/authz 규약**: HTTP authn 응답 포맷·ACL 플레이스홀더가 EMQX 5.x 기준. 실제 브로커 버전 확인 후 규약 확정.
- **WiFiManager non-blocking**: 포털 대기 중 로컬 급수가 멈추지 않도록 blocking 모드 회피 설계 필요(설계 원칙과 충돌 지점 — 구현 시 주의).
- **미claim 기기 데이터 정책**: 저장하되 비노출로 확정. 장기 미claim 데이터 정리(TTL)는 이후.
- **`/internal/mqtt/auth` 노출면**: 공유 시크릿 헤더로만 보호(1883 평문과 함께 이후 TLS/mTLS로 강화).
- **user_id nullable 파급**: `Device.user`를 non-null로 가정하는 코드(응답 DTO, 소유자 조회) 전수 점검 필요.
