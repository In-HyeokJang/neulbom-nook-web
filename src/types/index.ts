export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface UserProfile {
  id: string
  email: string
  nickname: string
  role: string
  createdAt: string
}

/**
 * 기기 조회 응답 (GET /devices, GET /devices/{id}, POST /devices/claim).
 *
 * `deviceKey`가 없다. 서버가 조회 응답에서 아예 뺐다(API-4) — 마스킹된 값도 오지 않는다.
 * 이 값은 MQTT 인증 자격증명이라 알고 있는 쪽이 그 기기 행세를 할 수 있고, 화면은 기기를
 * `id`로 다루므로 알 필요가 없다. raw key 는 등록 직후([DeviceRegistered])와 관리자
 * 재발급 응답에만 온다.
 */
export interface Device {
  id: string
  name: string
  zone: string | null
  status: 'ONLINE' | 'OFFLINE'
  lastSeenAt: string | null
  createdAt: string
}

/** 기기 등록 응답 (POST /devices). deviceKey 원본이 오는 유일한 사용자 경로다. */
export interface DeviceRegistered {
  id: string
  name: string
  zone: string | null
  deviceKey: string
  status: 'ONLINE' | 'OFFLINE'
  createdAt: string
}

/** 관리자 기기 사전 발급 응답 항목 (POST /admin/devices). */
export interface AdminProvisioning {
  provisioningId: string
  deviceId: string
  deviceKey: string
  claimCode: string
}

export interface SensorDataPoint {
  time: string
  temperature: number | null
  humidity: number | null
  soilMoisture: number | null
  light: number | null
  co2: number | null
}

export interface DeviceSettings {
  id: string
  deviceId: string
  cropType: string
  waterIntervalMin: number
  waterDurationSec: number
  isActive: boolean
  temperatureMax: number | null
  temperatureMin: number | null
  soilMoistureMin: number | null
  humidityMin: number | null
  updatedAt: string
}

export interface Subscription {
  planType: 'FREE' | 'BASIC' | 'PRO'
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED'
  startedAt: string | null
  expiredAt: string | null
}

export interface SensorHistoryResponse {
  resolution: 'raw' | 'hourly'
  data: SensorDataPoint[]
}

export interface CropCycle {
  id: string
  deviceId: string
  cropType: string
  startedAt: string
  harvestedAt: string | null
  waterIntervalMin: number
  waterDurationSec: number
  isActive: boolean
  notes: string | null
  isCurrentlyCultivating: boolean
}

export type AlertType =
  | 'OFFLINE'
  | 'TEMP_HIGH'
  | 'TEMP_LOW'
  | 'HUMIDITY_LOW'
  | 'SOIL_LOW'
  | 'WATER_STALLED'

export interface DeviceAlert {
  deviceId: string
  deviceName: string
  type: AlertType
  message: string
  value?: number
  threshold?: number
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

/** 관리자용 사용자 표현 (GET /admin/users). 소비자 UserProfile보다 필드가 많다. */
export interface AdminUser {
  id: string
  email: string
  nickname: string
  role: string
  isActive: boolean
  isDeleted: boolean
  name: string | null
  phone: string | null
  createdAt: string
}

/** Spring Data Page 응답의 필요한 필드만. */
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

/**
 * 비밀번호 강제 초기화 결과 (POST /admin/users/{id}/password-reset).
 *
 * 서버는 재설정 **메일만 보내고** 비밀번호나 토큰은 응답에 담지 않는다.
 * 관리자가 새 로그인 수단을 알게 되는 경로를 만들지 않기 위해서다.
 */
export interface PasswordResetTrigger {
  /** 재설정 메일을 보낸 주소 */
  email: string
  /** 링크 유효 시간(분) */
  expiresInMinutes: number
}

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
