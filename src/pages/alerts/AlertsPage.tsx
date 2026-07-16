import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { DeviceAlert } from '@/types'
import { ALERT_ICON, ALERT_COLOR, fetchDeviceAlerts } from '@/utils/alerts'
import Icon from '@/components/ui/Icon'
import s from './AlertsPage.module.css'

export default function AlertsPage() {
  const navigate = useNavigate()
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
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <div className={s.title}>알림</div>
        <div className={s.subtitle}>
          {loading
            ? '확인 중...'
            : alerts.length > 0
              ? `${alerts.length}개의 이상 감지`
              : '모든 기기 정상'}
        </div>
      </div>

      <div className={s.listWrap}>
        {loading ? (
          <div className={s.loadingList}>
            {[1, 2].map((i) => (
              <div key={i} className={s.skeleton} />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className={s.emptyBox}>
            <div className={s.emptyIcon}>
              <Icon name="checkCircle" size={30} strokeWidth={1.8} />
            </div>
            <div className={s.emptyTitle}>모든 기기 정상</div>
            <div className={s.emptyDesc}>현재 감지된 이상 사항이 없습니다</div>
          </div>
        ) : (
          <div className={s.list}>
            {alerts.map((alert, idx) => {
              const colors = ALERT_COLOR[alert.type]
              return (
                <button
                  key={idx}
                  onClick={() => navigate(`/home/${alert.deviceId}`)}
                  // 카드 색은 이상 종류별(데이터 기반)이라 동적값으로 인라인 유지
                  style={{ background: colors.bg, border: `1.5px solid ${colors.border}` }}
                  className={s.alertBtn}
                >
                  <div
                    className={s.alertIcon}
                    style={{
                      background: colors.bg === '#FEF2F2' ? '#FEE2E2' : '#fff',
                      color: colors.text,
                    }}
                  >
                    <Icon name={ALERT_ICON[alert.type]} size={19} />
                  </div>
                  <div className={s.alertBody}>
                    <div className={s.alertName} style={{ color: colors.text }}>
                      {alert.deviceName}
                    </div>
                    <div className={s.alertMsg}>{alert.message}</div>
                    {alert.threshold != null && (
                      <div className={s.alertThreshold}>
                        임계값: {alert.threshold}
                        {alert.type === 'TEMP_HIGH' || alert.type === 'TEMP_LOW' ? '°C' : '%'}
                      </div>
                    )}
                  </div>
                  <span className={s.chevron}>
                    <Icon name="chevronRight" size={14} strokeWidth={2} />
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* 임계값 설정 안내 */}
        {!loading && alerts.length === 0 && (
          <div className={s.infoCard}>
            <div className={s.infoHead}>
              <span className={s.infoIcon}>
                <Icon name="info" size={15} />
              </span>
              알림 설정
            </div>
            <div className={s.infoText}>
              기기 설정에서 온도, 습도, 토양수분 임계값을 설정하면 이상 감지 시 알림이 표시됩니다
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
