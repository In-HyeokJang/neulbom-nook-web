import type { Device, DeviceSettings, SensorDataPoint, DeviceAlert, AlertType } from '@/types'
import type { IconName } from '@/components/ui/Icon'

/** 임계값을 아직 설정하지 않은 사용자를 위한 권장 기본값 (실내 관엽식물 기준) */
export const DEFAULT_THRESHOLDS = {
  temperatureMax: 32,
  temperatureMin: 10,
  humidityMin: 35,
  soilMoistureMin: 25,
}

export function deriveAlerts(
  devices: Device[],
  latestMap: Map<string, SensorDataPoint>,
  settingsMap: Map<string, DeviceSettings>,
): DeviceAlert[] {
  const alerts: DeviceAlert[] = []

  for (const device of devices) {
    if (device.status === 'OFFLINE') {
      alerts.push({
        deviceId: device.id,
        deviceName: device.name,
        type: 'OFFLINE',
        message: '기기가 오프라인 상태입니다',
      })
      continue
    }
    const latest = latestMap.get(device.id)
    const settings = settingsMap.get(device.id)
    if (!latest) continue

    const temperatureMax = settings?.temperatureMax ?? DEFAULT_THRESHOLDS.temperatureMax
    const temperatureMin = settings?.temperatureMin ?? DEFAULT_THRESHOLDS.temperatureMin
    const humidityMin = settings?.humidityMin ?? DEFAULT_THRESHOLDS.humidityMin
    const soilMoistureMin = settings?.soilMoistureMin ?? DEFAULT_THRESHOLDS.soilMoistureMin

    const checks: {
      condition: boolean
      type: AlertType
      message: string
      value?: number
      threshold?: number
    }[] = [
      {
        condition: (latest.temperature ?? 0) > temperatureMax,
        type: 'TEMP_HIGH',
        message: `온도가 너무 높습니다 (${latest.temperature?.toFixed(1)}°C)`,
        value: latest.temperature ?? undefined,
        threshold: temperatureMax,
      },
      {
        condition: (latest.temperature ?? 99) < temperatureMin,
        type: 'TEMP_LOW',
        message: `온도가 너무 낮습니다 (${latest.temperature?.toFixed(1)}°C)`,
        value: latest.temperature ?? undefined,
        threshold: temperatureMin,
      },
      {
        condition: (latest.humidity ?? 100) < humidityMin,
        type: 'HUMIDITY_LOW',
        message: `습도가 낮습니다 (${latest.humidity?.toFixed(1)}%)`,
        value: latest.humidity ?? undefined,
        threshold: humidityMin,
      },
      {
        condition: (latest.soilMoisture ?? 100) < soilMoistureMin,
        type: 'SOIL_LOW',
        message: `토양 수분이 낮습니다 (${latest.soilMoisture?.toFixed(1)}%)`,
        value: latest.soilMoisture ?? undefined,
        threshold: soilMoistureMin,
      },
    ]

    for (const { condition, type, message, value, threshold } of checks) {
      if (condition) {
        alerts.push({
          deviceId: device.id,
          deviceName: device.name,
          type,
          message,
          value,
          threshold,
        })
      }
    }
  }

  return alerts
}

export const ALERT_ICON: Record<AlertType, IconName> = {
  OFFLINE: 'wifiOff',
  TEMP_HIGH: 'thermometer',
  TEMP_LOW: 'snowflake',
  HUMIDITY_LOW: 'droplet',
  SOIL_LOW: 'leaf',
}

export const ALERT_COLOR: Record<AlertType, { bg: string; text: string; border: string }> = {
  OFFLINE: { bg: '#FEF2F2', text: '#DC2626', border: '#FEE2E2' },
  TEMP_HIGH: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  TEMP_LOW: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  HUMIDITY_LOW: { bg: '#EFF6FF', text: '#0369A1', border: '#BAE6FD' },
  SOIL_LOW: { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
}

// ────────────────────────────────────────────────────────────────────────
//  알림 "확인(acknowledge)" 관리
//
//  알림은 저장된 이벤트가 아니라 현재 센서 상태에서 파생되는 값이다(deriveAlerts).
//  그래서 "읽음" 대신 "확인"을 쓴다: 사용자가 확인하면 그 이상 상황을 숨기되,
//  ★ 그 문제가 일단 해소됐다가 다시 나빠지면 확인이 자동 해제되어 다시 알림으로 뜬다.
//  (= "재발하면 다시 알림". 진짜 상태 변화만 알려주는 게 핵심)
//
//  확인 상태는 브라우저 localStorage에만 둔다(서버 불필요). 기기 삭제/초기화 시 자연 정리됨.
// ────────────────────────────────────────────────────────────────────────

const ACK_STORAGE_KEY = 'nook.acknowledgedAlerts'

/** 확인 상태 변경을 같은 탭의 다른 화면(탭바 배지 등)에 알리는 이벤트 이름. */
export const ALERTS_CHANGED_EVENT = 'nook:alerts-changed'

/** 같은 기기의 같은 유형 이상을 하나로 식별하는 키. */
export function alertKey(a: DeviceAlert): string {
  return `${a.deviceId}:${a.type}`
}

function loadAckKeys(): string[] {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function saveAckKeys(keys: string[]): void {
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(keys))
  } catch {
    // localStorage 불가(시크릿 모드 등) — 확인은 이번 세션에만 유효
  }
}

/** 확인 상태 변경을 탭바 배지 등에 즉시 반영시킨다(60초 폴링을 기다리지 않게). */
function notifyAlertsChanged(): void {
  window.dispatchEvent(new Event(ALERTS_CHANGED_EVENT))
}

/**
 * 현재 알림 목록과 저장된 확인 상태를 대조한다.
 * - 지금 없는(=해소된) 확인 키는 제거한다 → 재발 시 다시 뜨게 하는 핵심 로직.
 * - side effect: 해소분이 있으면 localStorage를 정리한다. 데이터 로드 후(effect/콜백)에서 호출할 것.
 *
 * @returns 현재 유효한 확인 키 집합
 */
export function reconcileAcknowledged(currentAlerts: DeviceAlert[]): Set<string> {
  const present = new Set(currentAlerts.map(alertKey))
  const stored = loadAckKeys()
  const next = stored.filter((k) => present.has(k))
  if (next.length !== stored.length) saveAckKeys(next)
  return new Set(next)
}

/** 알림을 확인 처리한다(숨김). */
export function acknowledgeAlert(a: DeviceAlert): void {
  const keys = new Set(loadAckKeys())
  keys.add(alertKey(a))
  saveAckKeys([...keys])
  notifyAlertsChanged()
}

/** 확인을 되돌린다(실수로 확인한 경우 다시 보이게). */
export function unacknowledgeAlert(a: DeviceAlert): void {
  const keys = new Set(loadAckKeys())
  keys.delete(alertKey(a))
  saveAckKeys([...keys])
  notifyAlertsChanged()
}

/** 기기 목록을 받아 최신 센서값·설정을 조회하고 파생 알림을 계산한다. */
export async function fetchDeviceAlerts(
  devices: Device[],
  fetchLatest: (id: string) => Promise<SensorDataPoint | null>,
  fetchSettings: (id: string) => Promise<DeviceSettings | null>,
): Promise<DeviceAlert[]> {
  const latestMap = new Map<string, SensorDataPoint>()
  const settingsMap = new Map<string, DeviceSettings>()

  await Promise.allSettled(
    devices.map(async (d) => {
      const [latest, settings] = await Promise.allSettled([fetchLatest(d.id), fetchSettings(d.id)])
      if (latest.status === 'fulfilled' && latest.value) latestMap.set(d.id, latest.value)
      if (settings.status === 'fulfilled' && settings.value) settingsMap.set(d.id, settings.value)
    }),
  )

  return deriveAlerts(devices, latestMap, settingsMap)
}
