import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { hoursAgo } from '@/utils/date'
import type { DeviceAlert } from '@/types'
import {
  ALERT_ICON,
  ALERT_COLOR,
  fetchDeviceAlerts,
  reconcileAcknowledged,
  acknowledgeAlert,
  unacknowledgeAlert,
  alertKey,
} from '@/utils/alerts'
import Icon from '@/components/ui/Icon'
import s from './AlertsPage.module.css'

export default function AlertsPage() {
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState<DeviceAlert[]>([])
  /** 확인 처리된 알림 키. 초기값과 정리는 데이터 로드 후 effect에서 채운다. */
  const [ackedKeys, setAckedKeys] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [showAcked, setShowAcked] = useState(false)

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const devices = (await devicesApi.list()).data.data ?? []
        const result = await fetchDeviceAlerts(
          devices,
          (id) => devicesApi.getLatestSensor(id).then((r) => r.data.data ?? null),
          (id) => devicesApi.getSettings(id).then((r) => r.data.data ?? null),
          (id, lookbackHours) =>
            devicesApi
              .getSensorHistory(id, hoursAgo(lookbackHours), new Date().toISOString())
              .then((r) => r.data.data?.data ?? null),
        )
        setAlerts(result)
        // 해소된 확인은 정리하고(재발 시 다시 뜨도록), 남은 확인 키를 상태로 반영
        setAckedKeys(reconcileAcknowledged(result))
      } finally {
        setLoading(false)
      }
    }
    fetchAlerts()
  }, [])

  // 현재 알림을 미확인/확인으로 나눈다 (순수 파생 — 렌더 중 계산해도 안전)
  const active = alerts.filter((a) => !ackedKeys.has(alertKey(a)))
  const acknowledged = alerts.filter((a) => ackedKeys.has(alertKey(a)))

  const handleAck = (a: DeviceAlert) => {
    acknowledgeAlert(a) // localStorage 저장 + 배지 갱신 이벤트
    setAckedKeys((prev) => new Set(prev).add(alertKey(a)))
  }

  const handleUnack = (a: DeviceAlert) => {
    unacknowledgeAlert(a)
    setAckedKeys((prev) => {
      const next = new Set(prev)
      next.delete(alertKey(a))
      return next
    })
  }

  /** 알림 카드 하나. acked=true면 색을 죽이고 확인 버튼 대신 되돌리기를 보여준다. */
  const renderCard = (alert: DeviceAlert, acked: boolean) => {
    const colors = ALERT_COLOR[alert.type]
    return (
      <div
        key={alertKey(alert)}
        // 카드 색은 이상 종류별(데이터 기반)이라 동적값으로 인라인 유지
        style={{ background: colors.bg, border: `1.5px solid ${colors.border}` }}
        className={`${s.alertCard} ${acked ? s.acked : ''}`}
      >
        {/* 본문 클릭 → 기기 상세. 확인 버튼과 형제로 두어 button 중첩을 피한다. */}
        <button className={s.alertMain} onClick={() => navigate(`/home/${alert.deviceId}`)}>
          <div
            className={s.alertIcon}
            style={{ background: colors.bg === '#FEF2F2' ? '#FEE2E2' : '#fff', color: colors.text }}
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
        </button>

        {acked ? (
          <button className={s.undoBtn} onClick={() => handleUnack(alert)}>
            되돌리기
          </button>
        ) : (
          <button className={s.ackBtn} onClick={() => handleAck(alert)}>
            확인
          </button>
        )}
      </div>
    )
  }

  const allClear = !loading && active.length === 0 && acknowledged.length === 0

  return (
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <div className={s.title}>알림</div>
        <div className={s.subtitle}>
          {loading
            ? '확인 중...'
            : active.length > 0
              ? `${active.length}개의 이상 감지`
              : '새로운 이상 없음'}
        </div>
      </div>

      <div className={s.listWrap}>
        {loading ? (
          <div className={s.loadingList}>
            {[1, 2].map((i) => (
              <div key={i} className={s.skeleton} />
            ))}
          </div>
        ) : (
          <>
            {/* 미확인 알림 */}
            {active.length > 0 && (
              <div className={s.list}>{active.map((a) => renderCard(a, false))}</div>
            )}

            {/* 완전 정상(미확인·확인 모두 없음) */}
            {allClear && (
              <div className={s.emptyBox}>
                <div className={s.emptyIcon}>
                  <Icon name="checkCircle" size={30} strokeWidth={1.8} />
                </div>
                <div className={s.emptyTitle}>모든 기기 정상</div>
                <div className={s.emptyDesc}>현재 감지된 이상 사항이 없습니다</div>
              </div>
            )}

            {/* 미확인은 없지만 확인해 둔 게 있을 때 — 화면이 비지 않도록 짧은 안내 */}
            {!allClear && active.length === 0 && (
              <div className={s.calmBox}>
                <Icon name="checkCircle" size={22} strokeWidth={1.8} />
                <span>새로 확인할 알림이 없어요</span>
              </div>
            )}

            {/* 확인한 알림 — 접어두고, 상황이 재발하면 자동으로 위 목록에 다시 뜬다 */}
            {acknowledged.length > 0 && (
              <div className={s.ackedSection}>
                <button className={s.ackedToggle} onClick={() => setShowAcked((v) => !v)}>
                  확인한 알림 {acknowledged.length}개
                  <span className={s.ackedChevron}>
                    <Icon name={showAcked ? 'chevronDown' : 'chevronRight'} size={14} />
                  </span>
                </button>
                {showAcked && (
                  <div className={s.list}>{acknowledged.map((a) => renderCard(a, true))}</div>
                )}
              </div>
            )}
          </>
        )}

        {/* 임계값 설정 안내 — 완전 정상일 때만 */}
        {allClear && (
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
