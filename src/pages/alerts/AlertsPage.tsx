import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { DeviceAlert } from '@/types'
import { ALERT_ICON, ALERT_COLOR, fetchDeviceAlerts } from '@/utils/alerts'
import Icon from '@/components/ui/Icon'
import { useBreakpoint } from '@/hooks/useBreakpoint'

export default function AlertsPage() {
  const navigate = useNavigate()
  const { isTabletUp } = useBreakpoint()
  const [alerts, setAlerts] = useState<DeviceAlert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const devices = (await devicesApi.list()).data.data ?? []
        const result = await fetchDeviceAlerts(
          devices,
          (id) => devicesApi.getLatestSensor(id).then((r) => r.data.data ?? null),
          (id) => devicesApi.getSettings(id).then((r) => r.data.data ?? null),
        )
        setAlerts(result)
      } finally {
        setLoading(false)
      }
    }

    fetchAlerts()
  }, [])

  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
      <div style={{ padding: isTabletUp ? '28px 24px 12px' : '56px 24px 12px' }}>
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
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                background: '#F0FDF4',
                color: '#22C55E',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <Icon name="checkCircle" size={30} strokeWidth={1.8} />
            </div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: '#111', marginBottom: '6px' }}>
              모든 기기 정상
            </div>
            <div style={{ fontSize: '13px', color: '#999' }}>현재 감지된 이상 사항이 없습니다</div>
          </div>
        ) : (
          <div
            style={
              isTabletUp
                ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }
                : { display: 'flex', flexDirection: 'column', gap: '8px' }
            }
          >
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
                  <div
                    style={{
                      flexShrink: 0,
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      background: colors.bg === '#FEF2F2' ? '#FEE2E2' : '#fff',
                      color: colors.text,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name={ALERT_ICON[alert.type]} size={19} />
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
                  <span style={{ flexShrink: 0, marginTop: '2px', color: '#999' }}>
                    <Icon name="chevronRight" size={14} strokeWidth={2} />
                  </span>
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
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#111',
                marginBottom: '6px',
              }}
            >
              <span style={{ color: '#22C55E', display: 'flex' }}>
                <Icon name="info" size={15} />
              </span>
              알림 설정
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
