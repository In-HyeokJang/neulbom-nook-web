import type { Device, DeviceSettings, SensorDataPoint, DeviceAlert, AlertType } from '@/types'
import type { IconName } from '@/components/ui/Icon'

/** 임계값을 아직 설정하지 않은 사용자를 위한 권장 기본값 (실내 관엽식물 기준) */
export const DEFAULT_THRESHOLDS = {
  temperatureMax: 32,
  temperatureMin: 10,
  humidityMin: 35,
  soilMoistureMin: 25,
}

// ────────────────────────────────────────────────────────────────────────
//  급수 지연(soft-sensor) 판정
//
//  물통 마름·호스 막힘·펌프 고장 등으로 물이 흙에 안 들어오는 상황을, 추가 부품 없이
//  토양센서로 역추론한다. 고정 lookback 구간에서 토양이 계속 min 미만이고 회복(상승)이
//  없으면 지연으로 본다. 데이터가 구간을 충분히 덮지 못하면(신규 기기 등) 성급히 판정하지 않는다.
//  ★ DeviceDetailPage 요약 카드와 이 알림 파이프라인이 이 한 정의를 공유한다(판정 드리프트 방지).
// ────────────────────────────────────────────────────────────────────────

const STALL_MIN_POINTS = 4
const STALL_RECOVERY_DELTA = 5 // % 이상 상승했으면 급수가 먹힌 것으로 본다

/** 급수 지연 판정용 lookback(시간) — 급수간격×2를 3~24h로 클램프. 설정 없으면 3h. */
export function stallLookbackHours(settings: DeviceSettings | null): number {
  return settings ? Math.min(Math.max((settings.waterIntervalMin * 2) / 60, 3), 24) : 3
}

export function detectStall(
  points: SensorDataPoint[],
  lookbackHours: number,
  soilMin: number,
): boolean {
  const soils = points
    .map((p) => ({ t: new Date(p.time).getTime(), v: p.soilMoisture }))
    .filter((p): p is { t: number; v: number } => p.v != null)
  if (soils.length < STALL_MIN_POINTS) return false
  // 구간의 60% 이상을 데이터가 덮어야 판정 — 최근 몇 분치만으로 지연을 단정하지 않는다.
  const times = soils.map((p) => p.t)
  const span = Math.max(...times) - Math.min(...times)
  if (span < lookbackHours * 3600_000 * 0.6) return false
  const values = soils.map((p) => p.v)
  const allDry = values.every((v) => v < soilMin)
  const recovered = Math.max(...values) - Math.min(...values) >= STALL_RECOVERY_DELTA
  return allDry && !recovered
}

export function deriveAlerts(
  devices: Device[],
  latestMap: Map<string, SensorDataPoint>,
  settingsMap: Map<string, DeviceSettings>,
  historyMap: Map<string, SensorDataPoint[]> = new Map(),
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

    // 토양 수분: 낮으면 SOIL_LOW. 단, 이력상 급수 지연(회복 없는 지속 저하)이면 WATER_STALLED로
    // 승격한다 — 둘 중 하나만(중복 방지). 지연은 SOIL_LOW의 상위 경보다.
    if ((latest.soilMoisture ?? 100) < soilMoistureMin) {
      const history = historyMap.get(device.id)
      const stalled = history
        ? detectStall(history, stallLookbackHours(settings ?? null), soilMoistureMin)
        : false
      alerts.push(
        stalled
          ? {
              deviceId: device.id,
              deviceName: device.name,
              type: 'WATER_STALLED',
              message: `급수가 안 되고 있어요 (토양 ${Math.round(latest.soilMoisture!)}%)`,
              value: latest.soilMoisture ?? undefined,
              threshold: soilMoistureMin,
            }
          : {
              deviceId: device.id,
              deviceName: device.name,
              type: 'SOIL_LOW',
              message: `토양 수분이 낮습니다 (${latest.soilMoisture?.toFixed(1)}%)`,
              value: latest.soilMoisture ?? undefined,
              threshold: soilMoistureMin,
            },
      )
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
  WATER_STALLED: 'alertTriangle',
}

export const ALERT_COLOR: Record<AlertType, { bg: string; text: string; border: string }> = {
  OFFLINE: { bg: '#FEF2F2', text: '#DC2626', border: '#FEE2E2' },
  TEMP_HIGH: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  TEMP_LOW: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  HUMIDITY_LOW: { bg: '#EFF6FF', text: '#0369A1', border: '#BAE6FD' },
  SOIL_LOW: { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
  // 급수 지연은 SOIL_LOW보다 위 — 빨강(위험)으로 구분
  WATER_STALLED: { bg: '#FEF2F2', text: '#DC2626', border: '#FEE2E2' },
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
  fetchHistory?: (id: string, lookbackHours: number) => Promise<SensorDataPoint[] | null>,
): Promise<DeviceAlert[]> {
  const latestMap = new Map<string, SensorDataPoint>()
  const settingsMap = new Map<string, DeviceSettings>()
  const historyMap = new Map<string, SensorDataPoint[]>()

  await Promise.allSettled(
    devices.map(async (d) => {
      const [latest, settings] = await Promise.allSettled([fetchLatest(d.id), fetchSettings(d.id)])
      if (latest.status === 'fulfilled' && latest.value) latestMap.set(d.id, latest.value)
      if (settings.status === 'fulfilled' && settings.value) settingsMap.set(d.id, settings.value)
    }),
  )

  // 급수 지연 판정용 이력은 "지금 토양이 낮은"(=지연 가능) 온라인 기기만 가져온다.
  // 정상 기기는 스킵 → 배지 60초 폴링에서 전 기기 이력 조회가 나가는 비용을 막는다.
  if (fetchHistory) {
    const atRisk = devices.filter((d) => {
      if (d.status === 'OFFLINE') return false
      const latest = latestMap.get(d.id)
      const soilMin = settingsMap.get(d.id)?.soilMoistureMin ?? DEFAULT_THRESHOLDS.soilMoistureMin
      return latest?.soilMoisture != null && latest.soilMoisture < soilMin
    })
    await Promise.allSettled(
      atRisk.map(async (d) => {
        const hist = await fetchHistory(d.id, stallLookbackHours(settingsMap.get(d.id) ?? null))
        if (hist) historyMap.set(d.id, hist)
      }),
    )
  }

  return deriveAlerts(devices, latestMap, settingsMap, historyMap)
}
