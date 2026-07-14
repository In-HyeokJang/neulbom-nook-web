import { useEffect, useState } from 'react'
import { devicesApi } from '@/api/devices'
import { fetchDeviceAlerts } from '@/utils/alerts'

const POLL_INTERVAL = 60_000

/** 하단 탭바 배지용 — 이상 감지 알림 개수를 주기적으로 조회한다. */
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
        )
        if (!cancelled) setCount(alerts.length)
      } catch {
        // 조용히 무시 — 배지는 부가 정보라 실패해도 탭 자체는 정상 동작해야 함
      }
    }

    check()
    const timer = setInterval(check, POLL_INTERVAL)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return count
}
