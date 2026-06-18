import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { Device, DeviceSettings, SensorDataPoint, DeviceAlert, AlertType } from '@/types'

function deriveAlerts(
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
    if (!latest || !settings) continue

    const checks: {
      condition: boolean
      type: AlertType
      message: string
      value?: number
      threshold?: number
    }[] = [
      {
        condition:
          settings.temperatureMax != null && (latest.temperature ?? 0) > settings.temperatureMax,
        type: 'TEMP_HIGH',
        message: `온도가 너무 높습니다 (${latest.temperature?.toFixed(1)}°C)`,
        value: latest.temperature ?? undefined,
        threshold: settings.temperatureMax ?? undefined,
      },
      {
        condition:
          settings.temperatureMin != null && (latest.temperature ?? 99) < settings.temperatureMin,
        type: 'TEMP_LOW',
        message: `온도가 너무 낮습니다 (${latest.temperature?.toFixed(1)}°C)`,
        value: latest.temperature ?? undefined,
        threshold: settings.temperatureMin ?? undefined,
      },
      {
        condition: settings.humidityMin != null && (latest.humidity ?? 100) < settings.humidityMin,
        type: 'HUMIDITY_LOW',
        message: `습도가 낮습니다 (${latest.humidity?.toFixed(1)}%)`,
        value: latest.humidity ?? undefined,
        threshold: settings.humidityMin ?? undefined,
      },
      {
        condition:
          settings.soilMoistureMin != null &&
          (latest.soilMoisture ?? 100) < settings.soilMoistureMin,
        type: 'SOIL_LOW',
        message: `토양 수분이 낮습니다 (${latest.soilMoisture?.toFixed(1)}%)`,
        value: latest.soilMoisture ?? undefined,
        threshold: settings.soilMoistureMin ?? undefined,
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

const ALERT_ICON: Record<AlertType, string> = {
  OFFLINE: '📡',
  TEMP_HIGH: '🌡️',
  TEMP_LOW: '❄️',
  HUMIDITY_LOW: '💧',
  SOIL_LOW: '🌱',
}

const ALERT_COLOR: Record<AlertType, { bg: string; text: string; border: string }> = {
  OFFLINE: { bg: '#FEF2F2', text: '#DC2626', border: '#FEE2E2' },
  TEMP_HIGH: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  TEMP_LOW: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  HUMIDITY_LOW: { bg: '#EFF6FF', text: '#0369A1', border: '#BAE6FD' },
  SOIL_LOW: { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
}

export default function AlertsPage() {
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState<DeviceAlert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const devRes = await devicesApi.list()
        const devices = devRes.data.data ?? []
        const latestMap = new Map<string, SensorDataPoint>()
        const settingsMap = new Map<string, DeviceSettings>()

        await Promise.allSettled(
          devices.map(async (d) => {
            const [latestRes, settingsRes] = await Promise.allSettled([
              devicesApi.getLatestSensor(d.id),
              devicesApi.getSettings(d.id),
            ])
            if (latestRes.status === 'fulfilled' && latestRes.value.data.data) {
              latestMap.set(d.id, latestRes.value.data.data)
            }
            if (settingsRes.status === 'fulfilled' && settingsRes.value.data.data) {
              settingsMap.set(d.id, settingsRes.value.data.data)
            }
          }),
        )

        setAlerts(deriveAlerts(devices, latestMap, settingsMap))
      } finally {
        setLoading(false)
      }
    }

    fetchAlerts()
  }, [])

  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
      <div style={{ padding: '56px 24px 12px' }}>
        <div style={{ fontSize: '20px', fontWeight: 800, color: '#111', letterSpacing: '-0.3px' }}>
          알림
        </div>
        <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
          {loading
            ? '확인 중...'
            : alerts.length > 0
              ? `${alerts.length}개의 이상 감지`
              : '모든 기기 정상'}
        </div>
      </div>

      <div style={{ padding: '4px 16px 24px' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[1, 2].map((i) => (
              <div
                key={i}
                style={{
                  height: '72px',
                  background: '#E5E7EB',
                  borderRadius: '14px',
                  animation: 'pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: '#111', marginBottom: '6px' }}>
              모든 기기 정상
            </div>
            <div style={{ fontSize: '13px', color: '#999' }}>현재 감지된 이상 사항이 없습니다</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {alerts.map((alert, idx) => {
              const colors = ALERT_COLOR[alert.type]
              return (
                <button
                  key={idx}
                  onClick={() => navigate(`/home/${alert.deviceId}`)}
                  style={{
                    background: colors.bg,
                    border: `1.5px solid ${colors.border}`,
                    borderRadius: '14px',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <div style={{ fontSize: '22px', flexShrink: 0, lineHeight: 1.2 }}>
                    {ALERT_ICON[alert.type]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: colors.text,
                        marginBottom: '2px',
                      }}
                    >
                      {alert.deviceName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#555' }}>{alert.message}</div>
                    {alert.threshold != null && (
                      <div style={{ fontSize: '10px', color: '#888', marginTop: '3px' }}>
                        임계값: {alert.threshold}
                        {alert.type === 'TEMP_HIGH' || alert.type === 'TEMP_LOW' ? '°C' : '%'}
                      </div>
                    )}
                  </div>
                  <svg
                    width="14"
                    height="14"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="#999"
                    strokeWidth={2}
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )
            })}
          </div>
        )}

        {/* 임계값 설정 안내 */}
        {!loading && alerts.length === 0 && (
          <div
            style={{
              marginTop: '24px',
              background: '#fff',
              borderRadius: '14px',
              padding: '16px',
              border: '1px solid #E5E7EB',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#111', marginBottom: '6px' }}>
              💡 알림 설정
            </div>
            <div style={{ fontSize: '12px', color: '#999', lineHeight: 1.6 }}>
              기기 설정에서 온도, 습도, 토양수분 임계값을 설정하면 이상 감지 시 알림이 표시됩니다
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
