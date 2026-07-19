import { useEffect, useState } from 'react'
import { devicesApi } from '@/api/devices'
import { hoursAgo } from '@/utils/date'
import {
  fetchDeviceAlerts,
  reconcileAcknowledged,
  alertKey,
  ALERTS_CHANGED_EVENT,
} from '@/utils/alerts'

const POLL_INTERVAL = 60_000

/**
 * 하단 탭바 배지용 — 미확인 이상 감지 개수를 주기적으로 조회한다.
 * 확인한 알림은 배지에서 제외하고, 사용자가 알림을 확인/되돌리면(ALERTS_CHANGED_EVENT)
 * 60초 폴링을 기다리지 않고 즉시 다시 센다.
 */
export function useAlertCount() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    const check = async () => {
      try {
        const devices = (await devicesApi.list()).data.data ?? []
        const alerts = await fetchDeviceAlerts(
          devices,
          (id) => devicesApi.getLatestSensor(id).then((r) => r.data.data ?? null),
          (id) => devicesApi.getSettings(id).then((r) => r.data.data ?? null),
          (id, lookbackHours) =>
            devicesApi
              .getSensorHistory(id, hoursAgo(lookbackHours), new Date().toISOString())
              .then((r) => r.data.data?.data ?? null),
        )
        if (cancelled) return
        // 해소된 확인은 정리하고, 남은 미확인 알림만 배지로 센다
        const acked = reconcileAcknowledged(alerts)
        setCount(alerts.filter((a) => !acked.has(alertKey(a))).length)
      } catch {
        // 조용히 무시 — 배지는 부가 정보라 실패해도 탭 자체는 정상 동작해야 함
      }
    }

    check()
    const timer = setInterval(check, POLL_INTERVAL)
    window.addEventListener(ALERTS_CHANGED_EVENT, check)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener(ALERTS_CHANGED_EVENT, check)
    }
  }, [])

  return count
}
