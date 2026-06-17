// ─── Auth ────────────────────────────────────────────────────────────────────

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

// ─── Device ──────────────────────────────────────────────────────────────────

export interface Device {
  id: string
  name: string
  zone: string | null
  deviceKey: string
  status: 'ONLINE' | 'OFFLINE'
  lastSeenAt: string | null
  createdAt: string
}

// ─── Sensor ──────────────────────────────────────────────────────────────────

export interface SensorDataPoint {
  time: string
  temperature: number | null
  humidity: number | null
  soilMoisture: number | null
  light: number | null
  co2: number | null
}

// ─── Device Settings ─────────────────────────────────────────────────────────

export interface DeviceSettings {
  id: string
  deviceId: string
  cropType: string
  waterIntervalMin: number
  waterDurationSec: number
  isActive: boolean
  // 알림 임계값 — null이면 해당 항목 알림 비활성
  temperatureMax: number | null
  temperatureMin: number | null
  soilMoistureMin: number | null
  humidityMin: number | null
  updatedAt: string
}

// ─── Subscription ────────────────────────────────────────────────────────────

export interface Subscription {
  planType: 'FREE' | 'BASIC' | 'PRO'
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED'
  startedAt: string | null
  expiredAt: string | null
}

// ─── API Response ────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
  }
}
