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
