import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { devicesApi } from '@/api/devices'
import type { SensorDataPoint } from '@/types'
import { hoursAgo } from '@/utils/date'
import { METRICS, formatTime, type MetricKey, type Resolution } from './sensorMetrics'
import s from './HomeChart.module.css'

interface Props {
  deviceId: string
  /** 상세 페이지 링크용 */
  deviceName: string
}

/**
 * 홈 대시보드의 24시간 추이 차트 — 데스크톱 전용.
 *
 * 데스크톱 홈은 세로 공간이 남는데(Hero 카드만으로는 화면의 1/3도 못 채움), 사용자가 가장
 * 자주 확인하는 것이 "추이"라 여기에 둔다. 모바일은 화면이 이미 꽉 차므로 차트를 두지 않고
 * 기존처럼 기기 상세에서 본다.
 *
 * ★ 모바일에서 API를 호출하지 않는 방법:
 * 이 카드는 `HomeChart.module.css`에서 `display:none`이고 ≥1024에서만 보인다.
 * display:none 요소는 IntersectionObserver가 발화하지 않으므로, "보일 때만 fetch"를
 * IO로 걸어두면 모바일에서는 history 요청이 아예 나가지 않는다.
 * 이렇게 하면 JS로 브레이크포인트를 판별하지 않고도(=useBreakpoint 부활 없이) 목적을 달성한다.
 */
export default function HomeChart({ deviceId, deviceName }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [activeMetric, setActiveMetric] = useState<MetricKey>('temperature')
  /**
   * 조회 결과를 "어떤 기기에 대한 결과인지"와 함께 담는다.
   * 이렇게 두면 기기를 바꿨을 때 로딩 상태를 effect 안에서 setState로 되돌릴 필요가 없다
   * (렌더 중 파생으로 충분 — effect 내 동기 setState는 린트 위반이자 불필요한 재렌더).
   * 응답이 늦게 도착해 순서가 뒤바뀌어도 현재 기기와 일치할 때만 반영된다.
   */
  const [result, setResult] = useState<{
    id: string
    data: SensorDataPoint[]
    resolution: Resolution
    failed: boolean
  } | null>(null)

  const loaded = result?.id === deviceId
  const data = loaded ? result.data : []
  const resolution = loaded ? result.resolution : 'raw'
  const failed = loaded ? result.failed : false

  // 카드가 실제로 화면에 잡히는 순간에만 visible이 된다(모바일에서는 영원히 false).
  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setVisible(true)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || !deviceId) return
    let cancelled = false
    devicesApi
      .getSensorHistory(deviceId, hoursAgo(24), new Date().toISOString())
      .then((r) => {
        if (cancelled) return
        const hist = r.data.data
        setResult({
          id: deviceId,
          data: hist ? hist.data.slice().reverse() : [],
          resolution: hist?.resolution ?? 'raw',
          failed: false,
        })
      })
      .catch(() => {
        if (cancelled) return
        setResult({ id: deviceId, data: [], resolution: 'raw', failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [visible, deviceId])

  const metric = METRICS.find((m) => m.key === activeMetric)!

  return (
    <div className={s.card} ref={cardRef}>
      <div className={s.head}>
        <span className={s.title}>24시간 추이</span>
        <div className={s.tabs}>
          {METRICS.map((m) => {
            const isActive = activeMetric === m.key
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setActiveMetric(m.key)}
                // 활성 배경은 센서별 고정색 — 데이터 기반 동적값이라 인라인 허용 대상
                style={isActive ? { background: m.color } : undefined}
                className={`${s.tab} ${isActive ? s.active : ''}`}
              >
                {m.label}
              </button>
            )
          })}
        </div>
      </div>

      {!loaded ? (
        <div className={s.placeholder}>불러오는 중...</div>
      ) : failed ? (
        <div className={s.placeholder}>추이를 불러오지 못했어요</div>
      ) : data.length === 0 ? (
        <div className={s.placeholder}>아직 기록된 데이터가 없어요</div>
      ) : (
        <div className={s.chartArea}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="homeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={metric.color} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={metric.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="time"
                tickFormatter={(v) => formatTime(String(v), resolution)}
                /* 축 눈금도 11px 미만으로 내리지 말 것 (DESIGN.md 타이포 하한) */
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                /* 라벨이 잘리지 않을 만큼 확보 (조도 4자리까지 들어간다) */
                width={44}
                /* recharts 기본 domain은 [0, auto]라 온도(18~24) 같은 값이 차트 상단에 눌려
                   붙는다. 실제 값 범위에 맞춰야 추이가 읽힌다. */
                domain={['auto', 'auto']}
              />
              <Tooltip
                labelFormatter={(v) => formatTime(String(v), resolution)}
                formatter={(v) => [
                  typeof v === 'number' ? `${v.toFixed(1)}${metric.unit}` : '—',
                  metric.label,
                ]}
                contentStyle={{
                  fontSize: '12px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                }}
              />
              <Area
                type="monotone"
                dataKey={activeMetric}
                stroke={metric.color}
                strokeWidth={2}
                fill="url(#homeAreaGrad)"
                dot={false}
                activeDot={{ r: 4, fill: metric.color }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className={s.foot}>
        <span className={s.resBadge}>{resolution === 'raw' ? '원본' : '1시간 평균'}</span>
        <Link to={`/home/${deviceId}`} className={s.moreLink}>
          {deviceName} 상세 보기
        </Link>
      </div>
    </div>
  )
}
