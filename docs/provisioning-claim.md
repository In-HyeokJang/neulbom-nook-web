# 기기 프로비저닝 (claim) 설계

> 최초 작성: 2026-07-20. **이 문서가 프로비저닝의 정본이다.**
> `docs/TODO.md`(🔐 보안/제품화)·`docs/BACKLOG.md`(🔴 QR 클레임)에 흩어져 있던 스펙을 여기로 수렴한다.
> 세 저장소에 걸친다: **web**(claim 화면) / **api**(admin·claim API) / **firmware**(선(先)플래시).

## 구현 현황 (2026-07-20)

**타스님 결정 확정:** A=분리 / B=수동 코드 입력부터 / E=이 웹앱 role 게이트 / 빌드순서=api 먼저 /
스키마=**별도 `device_provisioning` 테이블**.

- **[완료·커밋+push(dev)] api (neulbom-nook-api):** `device_provisioning` 테이블(V17) +
  `POST /api/v1/admin/devices`(ADMIN 배치 발급) + `POST /api/v1/devices/claim`(수동 코드, 404/409).
  claim code(8자, 혼동문자 제외, XXXX-XXXX)와 deviceKey 분리. `DeviceService`/`DeviceController` 무수정 —
  `ProvisioningService`+`AdminDeviceController`+`ClaimController` 신설, `SecurityConfig`만 수정. 유닛 6개 그린.
  **⚠️ 배포는 main push에서만 트리거 → dev→main 머지 필요. 통합/마이그레이션은 EC2 부팅 시 첫 검증(테스트 CI 없음).**
- **[완료·미커밋] web:** `ClaimDevicePage`(수동 코드 입력, 어르신용 큰 코드칸) + `AdminDevicesPage`(role 게이트,
  배치 생성·복사) 신설. `/devices/claim`·`/admin/devices` 라우트, `AdminRoute` 가드, 설정에 ADMIN 진입점.
  **"기기 추가" 버튼을 register→claim으로 전환**(RegisterDevicePage는 라우트만 남기고 네비에서 제거).
  typecheck/lint/build 통과. **실동작 검증은 api가 EC2 배포된 뒤 배포 API로 확인 필요.**
- **[미착수] firmware/QR + 기기인증 하드닝(§9-1) + WiFi 프로비저닝(§9-2).**

---

## 1. 문제 — 지금은 개발자용 흐름이다

현재 등록 흐름:

```
사용자가 앱에서 이름 입력 → 서버가 deviceKey 발급 → 사용자가 그 키를 직접 ESP32 펌웨어에 붙여넣음
```

- `deviceKey`는 **기기 인증 비밀**(펌웨어↔서버 자격증명)인데 사용자 손을 탄다.
- 페르소나 이서연(초보)·김순자(어르신)은 "펌웨어에 키 붙여넣기"를 **수행할 수 없다.** (`CLAUDE.md` 1-1)
- 목록 응답(`GET /devices`)이 키를 그대로 내려주고 등록 화면은 평문 노출 → 노출면이 넓다.

### 오늘(2026-07-20) 적용한 잠정 완화책 — 근본 해결 아님

프론트에서 노출만 줄였다(`src/utils/deviceKey.ts`):

- 목록: 앞 12자 노출 → **뒤 4자만** 마스킹(`maskDeviceKey`).
- 등록 완료 화면: 기본 마스킹 + **'표시' 토글로만 1회 노출**(reveal-once).

이건 여전히 사용자가 raw 키를 다루는 구조다. **아래 claim 모델이 근본 해결**이며, 그게 들어오면
소비자 흐름에서 raw deviceKey는 화면에서 완전히 사라진다. 백엔드의 "목록 응답에서 키 제거 / rotate"는
별도 하드닝(§6)으로 남는다.

---

## 2. 목표 흐름 — 선(先)프로비저닝 + claim

```
[공장/관리자] 기기 정체성 사전 발급(deviceKey + claim code) → deviceKey를 제조 시 펌웨어에 각인
             → 포장에 claim code(+ QR 스티커) 동봉
[사용자]      로그인 → 박스의 claim code를 입력하거나 QR 스캔 → 내 계정에 기기 연결(claim)
```

★ **사용자는 raw deviceKey를 아예 안 본다.** 사용자가 만지는 건 claim code 하나뿐이다.

---

## 3. 핵심 설계 결정 — claim code ≠ deviceKey (분리)

가장 중요한 결정. **claim code와 deviceKey를 분리한다.**

|           | deviceKey                     | claim code                        |
| --------- | ----------------------------- | --------------------------------- |
| 역할      | 기기↔서버 인증 비밀(영구)     | 기기↔사용자 **1회성 페어링 토큰** |
| 노출      | 펌웨어에만 각인, 사용자 안 봄 | 포장/QR로 사용자에게 노출됨       |
| 수명      | 영구(유출 시 rotate)          | 클레임되면 **소멸**(단발성)       |
| 유출 영향 | 치명(기기 위장 가능)          | 경미(선점 위험뿐, 아래 완화)      |

분리하는 이유: QR/포장은 물리적으로 노출될 수밖에 없다. 거기에 deviceKey를 담으면 **포장 사진 한 장으로
기기 인증 비밀이 샌다.** claim code만 담으면, 새더라도 잃는 건 "선점당할 수 있음"뿐이고 그마저
아래로 막는다.

**claim code 선점(누가 내 코드를 먼저 클레임) 완화:**

- 코드는 추측 불가능한 랜덤(엔트로피 충분히). 순차/유추 불가.
- 단발성 — 정상 사용자가 클레임하면 그 코드는 죽는다.
- (선택) 코드에 만료 부여 또는 관리자 배치 단위 활성화.

---

## 4. API 계약 (nook-api 의존 — 프론트는 이 계약 가정하고 화면 완성 가능)

### 4-1. 관리자 사전 생성

```
POST /admin/devices            (role=ADMIN 게이트)
  req : { count?: number, batchLabel?: string }   // 배치 생성
  res : [{ deviceId, deviceKey, claimCode }, ...]  // deviceKey는 펌웨어 플래시·QR 인쇄용, 이후 관리자도 재조회 불가 권장
```

### 4-2. 사용자 클레임

```
POST /devices/claim            (인증 필요 — 현재 로그인 사용자에 연결)
  req : { code: string }        // claim code(수동 입력 또는 QR에서 추출한 값)
  res : Device                  // 성공 시 방금 연결된 기기(기존 Device 타입 그대로)
  err : 404 code 없음 / 409 이미 클레임됨 / 410 만료(만료 도입 시) / 422 형식 오류
```

- 성공 후 기기 이름/구역은 **클레임 직후 별도 편집**(기존 이름 입력 UX를 클레임 뒤로 이동) 또는
  claim req에 `name?`를 함께 받는다 → §7 결정 D.

---

## 5. 프론트 변경 (web)

| 화면                     | 변경                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `ClaimDevicePage` (신규) | claim code **수동 입력** + **QR 스캔**(카메라) 두 경로. 제출 → `POST /devices/claim`. |
| 네비 "기기 추가"         | `RegisterDevicePage`(raw 생성) 대신 `ClaimDevicePage`로 연결.                         |
| `RegisterDevicePage`     | 소비자 네비에서 제거. **관리자/개발 전용**으로 격하하거나 admin 콘솔로 이동.          |
| 성공 후                  | 이름/구역 편집(기존 등록 폼의 이름 UX를 여기로 재사용) → 목록 진입.                   |

- **QR 스캔은 수동 입력의 보조다. 수동 입력은 반드시 남긴다** — 김순자(어르신)는 카메라 스캔이
  어려울 수 있다. 코드 입력은 큰 글씨·큰 터치 타깃(§타이포 토큰 준수)으로.
- QR 스캔 라이브러리 필요(예: `@zxing/browser` / `html5-qrcode`). **카메라는 HTTPS 컨텍스트 필수** —
  Vercel 배포·`localhost`는 OK, 사내 IP 접속은 권한 막힐 수 있음(BACKLOG 기록).
- QR payload는 **claim code**를 담는다(deviceKey 아님). 형태는 순수 코드 문자열 또는
  `https://<app>/claim?code=…` 딥링크(스캔 즉시 앱 진입) → §7 결정 C.

---

## 6. 병행 백엔드 하드닝 (claim과 별개로 필요)

- `GET /devices` 응답에서 **deviceKey 제거**(등록/생성 직후 1회만 반환). claim 모델에선 애초에 사용자에게
  안 주므로 목록에 deviceKey 필드가 불필요해진다.
- deviceKey **rotate**(유출 시 재발급) 엔드포인트.
- 이게 되면 프론트의 §1 잠정 마스킹(`maskDeviceKey`)은 표시할 키 자체가 없어져 **자연 소멸**한다.

---

## 7. 타스님 결정 필요 (착수 전 확정할 것)

| #   | 결정                    | 선택지                            | 권장                                                      |
| --- | ----------------------- | --------------------------------- | --------------------------------------------------------- |
| A   | claim code vs deviceKey | 분리 / 동일                       | **분리**(§3 — 포장 노출과 인증 비밀 격리)                 |
| B   | 코드 입력 방식          | QR만 / 수동만 / **둘 다**         | **둘 다**(어르신 접근성)                                  |
| C   | QR payload              | 순수 코드 / 딥링크 URL            | 딥링크(스캔 즉시 클레임 진입, 미설치 시 스토어 유도 여지) |
| D   | 이름 입력 시점          | claim req에 포함 / 클레임 후 편집 | 클레임 후 편집(claim은 코드 하나로 단순하게)              |
| E   | 관리자 콘솔 MVP         | 웹 admin 라우트 / 내부 스크립트   | 스크립트로 시작 → 수량 늘면 role 게이트 admin 페이지      |
| F   | claim code 만료         | 없음(단발성만) / 만료 부여        | MVP는 단발성만, 만료는 나중                               |

---

## 8. 단계별 롤아웃

1. **결정 확정**(§7) — 특히 A·D.
2. **api**: `POST /admin/devices` + `POST /devices/claim`(단발성·409/404). EC2 배포(프론트 로컬 개발 전제).
3. **web**: `ClaimDevicePage` 수동 입력 경로부터(QR 없이) — 배포 API로 실클레임 검증.
4. **web**: QR 스캔 추가(라이브러리·HTTPS·권한 확인).
5. **firmware/운영**: 선플래시 + QR 스티커 인쇄 파이프라인.
6. **하드닝(§6)**: 목록 응답 deviceKey 제거 + rotate → 프론트 마스킹 코드 정리.

> 3까지 오면 소비자 흐름에서 raw deviceKey가 사라진다(핵심 목표 달성). 4~6은 완성도.

---

## 9. 아직 설계 안 된 큰 조각 (전체 소비자 비전에 필요)

claim 모델은 "누가 어느 기기를 소유하는가"만 푼다. "사용자가 사서 → 바로 쓴다"까지 가려면
아래 두 가지가 **별도로** 필요하다. 지금 미설계·미구현.

> **2026-07-26: 아래 §9-1·§9-2를 이어받은 end-to-end 설계 정본 →
> [`docs/superpowers/specs/2026-07-26-device-end-to-end-design.md`](superpowers/specs/2026-07-26-device-end-to-end-design.md).**
> (제조 때 Device 선생성으로 신원 타이밍 해결 + device_key를 MQTT 자격증명으로 + SoftAP WiFi 프로비저닝.)

### 9-1. 기기 인증 하드닝 (URL 노출 문제의 진짜 뿌리)

현재 펌웨어(`nook-node.ino`)는 **MQTT에 빈 아이디/비번(익명)으로 접속**하고, `DEVICE_ID`(= 앱 URL에
나오는 `device.id`)를 MQTT 클라이언트 id·토픽 키로 쓴다. **`device_key`는 펌웨어가 아예 안 쓴다**(REST
인증 필터용인데 펌웨어는 REST를 안 씀). 즉 지금은 **URL에 노출되는 device.id가 사실상 유일한 기기 신원**이고,
브로커가 익명 접속을 허용하므로 UUID를 아는 사람이 그 토픽에 개입할 여지가 있다.

→ 진짜 해결: **device_key를 실제 MQTT 자격증명(username/password 또는 TLS 클라이언트 인증서)으로** 써서
기기를 인증한다. 그러면 device.id는 "비밀이 아닌 식별자"가 되어 URL 노출이 무해해진다.
(EMQX 인증/ACL 설정 + 펌웨어 + 백엔드가 함께 바뀌어야 함.)

### 9-2. WiFi 프로비저닝 (기기를 집 WiFi에 붙이기)

지금은 WiFi SSID/비번이 `secrets.h`에 **하드코딩 → 제조 시 플래시**다. 소비자는 자기 집 WiFi를 우리가
미리 알 수 없으므로 이 방식이 안 통한다. 별도 온보딩 메커니즘 필요:

- **SoftAP(캡티브 포털):** 기기가 임시 AP가 되고, 사용자 폰이 붙어 웹폼에 집 WiFi 정보 입력 → 기기 저장.
- **BLE 프로비저닝:** 앱(RN)이 BLE로 WiFi 정보 전달. (웹 PWA는 BLE 제약 있음 — Phase 7 앱과 맞물림.)

claim(계정 연결)과 WiFi 프로비저닝은 **서로 다른 단계**다. 이상적 UX: QR 스캔 → (앱/포털) WiFi 입력 →
동시에 claim까지. 이 통합 흐름은 별도 설계 필요.

---

## 관련

- 잠정 완화책 구현: `src/utils/deviceKey.ts`, `RegisterDevicePage`(reveal-once), `DevicesPage`(마스킹) — 2026-07-20.
- 흩어진 원 스펙: `docs/TODO.md` §🔐, `docs/BACKLOG.md` §🔴 QR 클레임.
- 페르소나 근거: `CLAUDE.md` 1-1(이서연·김순자).
