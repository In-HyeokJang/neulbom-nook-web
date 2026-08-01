# 관리자 기기 관리 목록 + device_key 재발급 설계

- 작성일: 2026-07-26
- 대상 저장소: **api**(`neulbom-nook-api`) + **web**(`neulbom-nook-web`)
- 선행: [2026-07-25-admin-panel-design.md](2026-07-25-admin-panel-design.md) §6(Plan 3의 `GET /admin/devices`·`GET /admin/provisionings`) / [2026-07-26-device-end-to-end-design.md](2026-07-26-device-end-to-end-design.md)(제조 시 Device 선생성)

## 1. 배경 — 문제

발급 화면(`AdminDevicesPage`)은 생성 결과(device id/device_key/claim code)를 **1회만** 화면 state로 보여주고, 페이지를 벗어나면 사라진다. **발급한 기기를 다시 조회·관리할 화면과 API가 없다**(`AdminDeviceController`엔 POST 발급 하나뿐, `DeviceProvisioningRepository`엔 목록 쿼리 없음). 그래서 관리자가 "어떤 기기를 누가 쓰는지 / 어떤 것이 아직 미연결인지"를 볼 수 없다.

device_key를 1회만 노출하는 것 자체는 **의도된 보안 설계**(자격증명은 write-once)이지만, 재조회 화면이 없어 실무 관리가 불가능한 게 갭이다.

## 2. 목표 / 비목표

### 목표

1. **관리자 기기 관리 목록** — 발급한 기기들을 상태·소유 계정과 함께 조회(검색·필터·페이지네이션). **관리자 전용.**
2. **device_key 재발급(rotate)** — 분실·유출 시 새 key 발급(옛 key 무효, 새 key 1회 노출, 기기 재플래시 필요). "분실 복구"와 "유출 대응"을 겸한다.

### 비목표 (테스트베드 단계 — 이후)

- device_key **목록 raw 노출**(항상 마스킹) / referer·origin 검사 / IP 허용목록 / 관리자 별도 도메인 / 레이트리밋. (admin 패널 스펙 비목표와 동일 — 도메인 확보 후.)
- 배치 단위 대량 액션, CSV 내보내기.

## 3. 핵심 결정 (팀 회의 결과)

- **device_key는 목록에서 마스킹**(예 `••••1a2b`). 관리엔 상태·소유자면 충분하고, 자격증명을 목록에 상시 노출하지 않는다.
- **claim code·device id·상태·소유자는 목록에 그대로** 보여준다(비밀 아님 → 오늘의 "값 사라짐" 문제 대부분이 이걸로 해결).
- **device_key 분실/유출 → 재발급**(reveal-once). "다시 보여주기"가 아니라 rotate. 로드맵의 유출 대응 rotate와 동일 기능이라 한 번에 해결.
- **전부 관리자 전용**: 서버가 `hasRole(ADMIN)`으로 강제. 소유자(사용자)에겐 절대 안 보인다. 프론트 가드는 UX용.

## 4. 상태 정의 (서버 파생)

| 배지             | 조건                                                        |
| ---------------- | ----------------------------------------------------------- |
| **미등록(대기)** | `provisioning.claimed_at == null` (아직 아무도 claim 안 함) |
| **연결 대기**    | claim됨 + 기기 오프라인(`device.status != ONLINE`)          |
| **사용 중**      | claim됨 + 기기 온라인(`device.status == ONLINE`)            |
| **비활성**       | claim됨 + `device.is_active == false`                       |

- 소유 계정: claim된 경우 `device.user`(이메일·닉네임). 미claim이면 없음.
- 연결 device 해석: claim됨이면 `provisioning.claimed_device_id`로, 미claim 신방식이면 `device_key`로 pre-created device를 찾는다. **옛 데이터(선생성 전 발급)의 미claim 행은 device가 없을 수 있음** → 그 경우도 "미등록"으로 정상 표기(디바이스 필드는 비움).

## 5. 백엔드 (api)

전부 `/api/v1/admin/**`, `hasRole(ADMIN)`. 변경은 감사로그 기록.

```
GET  /admin/provisionings?query=&status=&page=&size=
     - provisioning + 연결 device(상태)·소유자 조인 페이지.
     - query: claim code / 소유자 이메일·닉네임 부분일치. status: 위 4상태 필터(선택).
     - 응답 항목: { provisioningId, deviceId?, claimCode, deviceKeyMasked, batchLabel?,
                    status, ownerEmail?, ownerNickname?, lastSeenAt?, createdAt }
     - deviceKeyMasked: 앞 뒤 일부만(raw 절대 금지).
POST /admin/provisionings/{id}/reissue        (민감 → verify-password)
     - 새 device_key 생성(고유) → provisioning.device_key 갱신 + 연결 device.device_key 갱신(있으면)
       → 옛 key 무효화 → 새 key 1회 반환 { deviceId?, deviceKey(raw, 1회), claimCode }.
     - 주의(응답/화면 경고): 재발급하면 그 기기는 새 key로 다시 플래시해야 재연결됨.
```

- 조인 조회는 N+1 회피 위해 native/projection 쿼리 권장(테스트베드 규모라도 깔끔하게). `DeviceProvisioning`↔`Device`는 엔티티 관계가 없고 `device_key` 문자열로 연결됨에 유의.
- 재발급은 `deviceRepository`의 고유성 검사(`existsByDeviceKeyAndIsActiveTrue`)와 provisioning 고유성 검사를 재사용해 새 key 생성.
- 감사 action: `DEVICE_KEY_REISSUE`(신규) — 기존 `admin_audit_logs` 활용.

## 6. 프론트 (web)

- `AdminDevicesPage`에 **탭 2개**: **"발급"**(기존 폼) / **"목록"**(신규).
- 목록 탭: 표(컬럼 = device id·claim code·device_key(마스킹)·상태 배지·소유자·발급일·마지막 통신) + 검색 인풋 + 상태 필터 + 페이지네이션.
- 행 **재발급** 액션: 기존 `VerifyPasswordModal` 재사용(재인증) → 통과 시 `reissue` 호출 → 새 device_key **reveal-once** 표시(복사 + "이 기기를 새 key로 다시 플래시하세요" 경고).
- 스타일 규칙 준수: CSS Modules, `<Icon>`만(이모지 금지), 11px 미만 금지, `any` 금지, 데스크톱 우선. `npm run format` 금지.
- 타입: `AdminProvisioningListItem`, `Page<T>`(기존 재사용), 재발급 응답 타입 추가.

## 7. 구현 순서 (단계 배포 가능)

1. **api 조회** — `GET /admin/provisionings`(조인·상태 파생·마스킹) + 감사.
2. **web 목록** — 탭 + 표 + 검색/필터/페이지네이션. ← 여기까지로 "관리" 니즈 해결(당장 배포 가능).
3. **api 재발급** — `POST /admin/provisionings/{id}/reissue` + 감사.
4. **web 재발급** — 재인증 모달 + reveal-once.

## 8. 검증 관점

- **보안:** USER 토큰으로 `/admin/provisionings*` → 403. 소유자 화면엔 이 정보 없음. device_key raw가 목록/조회 응답 어디에도 없음(마스킹만). 재발급은 재인증 요구 + 감사 1건.
- **정확성:** 미claim/연결대기/사용중/비활성 상태가 실제 device 상태와 일치. 옛 데이터(미claim·device 없음)도 안 깨짐.
- **회귀:** 기존 발급 POST·claim·기기 명령 경로 무영향. api 로컬 게이트 = compile + Docker-불필요 단위테스트, 배포 후 URL 검증.
