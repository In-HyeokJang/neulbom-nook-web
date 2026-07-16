import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
import type { Device, DeviceSettings, SensorDataPoint } from '@/types'
type Resolution = 'raw' | 'hourly'
import { useToast } from '@/components/ui/Toast'
import { parseApiError } from '@/utils/apiError'
import { hoursAgo } from '@/utils/date'
import Icon from '@/components/ui/Icon'
import s from './DeviceDetailPage.module.css'

type MetricKey = 'temperature' | 'humidity' | 'soilMoisture' | 'light' | 'co2'

const METRICS: { key: MetricKey; label: string; unit: string; color: string }[] = [
  { key: 'temperature', label: '온도', unit: '°C', color: '#EF4444' },
  { key: 'humidity', label: '습도', unit: '%', color: '#3B82F6' },
  { key: 'soilMoisture', label: '토양', unit: '%', color: '#22C55E' },
  { key: 'light', label: '조도', unit: 'lx', color: '#F59E0B' },
  { key: 'co2', label: 'CO₂', unit: '', color: '#8B5CF6' },
]

const TIME_RANGES: { label: string; hours: number }[] = [
  { label: '1시간', hours: 1 },
  { label: '24시간', hours: 24 },
  { label: '7일', hours: 168 },
]

function formatTime(iso: string, resolution: Resolution = 'raw') {
  const d = new Date(iso)
  if (resolution === 'hourly') {
    const date = d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })
    const time = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    return `${date} ${time}`
  }
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

export default function DeviceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [device, setDevice] = useState<Device | null>(null)
  const [latest, setLatest] = useState<SensorDataPoint | null>(null)
  const [settings, setSettings] = useState<DeviceSettings | null>(null)
  const [chartData, setChartData] = useState<SensorDataPoint[]>([])
  const [resolution, setResolution] = useState<Resolution>('raw')
  const [activeMetric, setActiveMetric] = useState<MetricKey>('temperature')
  const [timeRange, setTimeRange] = useState(24)
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)

  const latestTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const chartTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!id) return

    const fetchLatest = () =>
      devicesApi
        .getLatestSensor(id)
        .then((r) => setLatest(r.data.data ?? null))
        .catch(() => {})

    const fetchChart = () =>
      devicesApi
        .getSensorHistory(id, hoursAgo(timeRange), new Date().toISOString())
        .then((r) => {
          const hist = r.data.data
          if (hist) {
            setResolution(hist.resolution)
            setChartData(hist.data.slice().reverse())
          }
        })
        .catch(() => {})

    Promise.allSettled([
      devicesApi.list().then((r) => {
        const d = (r.data.data ?? []).find((x) => x.id === id)
        if (d) setDevice(d)
      }),
      fetchLatest(),
      fetchChart(),
      devicesApi
        .getSettings(id)
        .then((r) => setSettings(r.data.data ?? null))
        .catch(() => {}),
    ]).finally(() => setLoading(false))

    latestTimerRef.current = setInterval(fetchLatest, 30_000)
    chartTimerRef.current = setInterval(fetchChart, 5 * 60_000)

    return () => {
      if (latestTimerRef.current) clearInterval(latestTimerRef.current)
      if (chartTimerRef.current) clearInterval(chartTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!id) return
    devicesApi
      .getSensorHistory(id, hoursAgo(timeRange), new Date().toISOString())
      .then((r) => {
        const hist = r.data.data
        if (hist) {
          setResolution(hist.resolution)
          setChartData(hist.data.slice().reverse())
        }
      })
      .catch(() => {})
  }, [id, timeRange])

  const handleWater = async () => {
    if (!device || watering) return
    setWatering(true)
    try {
      await devicesApi.sendCommand(device.id, 'water', 5)
      showToast('물주기 명령을 전송했습니다.', 'success')
    } catch (err) {
      showToast(parseApiError(err, '물주기 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setTimeout(() => setWatering(false), 5000)
    }
  }

  const metric = METRICS.find((m) => m.key === activeMetric)!
  const isOffline = device?.status === 'OFFLINE'

  return (
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <div className={s.headerLeft}>
          <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
            <Icon name="chevronLeft" size={20} strokeWidth={2} />
          </button>
          <span className={s.title}>{loading ? '...' : (device?.name ?? '기기')}</span>
        </div>
        {device && (
          <div className={`${s.statusPill} ${isOffline ? s.offline : ''}`}>
            <span className={s.statusDot} />
            <span className={s.statusText}>{isOffline ? '오프라인' : '온라인'}</span>
          </div>
        )}
      </div>

      {/* 메트릭 스트립 (5개 센서) */}
      <div className={s.metricStrip}>
        {METRICS.map((m) => {
          const isActive = activeMetric === m.key
          return (
            <button
              key={m.key}
              onClick={() => setActiveMetric(m.key)}
              // 활성 배경은 센서별 색이라 동적값으로 인라인 유지
              style={isActive ? { background: m.color } : undefined}
              className={`${s.metricCell} ${isActive ? s.active : ''}`}
            >
              <div className={s.metricValue}>
                {latest?.[m.key] != null
                  ? `${m.key === 'light' || m.key === 'co2' ? Math.round(latest[m.key]!) : latest[m.key]!.toFixed(1)}${m.unit}`
                  : '--'}
              </div>
              <div className={s.metricLabel}>{m.label}</div>
            </button>
          )
        })}
      </div>

      {/* 차트 + 급수 스케줄/제어 — 데스크톱(≥1024)은 2단, 그 외는 세로 스택 (CSS) */}
      <div className={s.main}>
        {/* 차트 카드 */}
        <div className={s.chartCard}>
          {/* 메트릭 탭 */}
          <div className={s.chartTabs}>
            {METRICS.map((m) => {
              const isActive = activeMetric === m.key
              return (
                <button
                  key={m.key}
                  onClick={() => setActiveMetric(m.key)}
                  style={isActive ? { background: m.color } : undefined}
                  className={`${s.chartTab} ${isActive ? s.active : ''}`}
                >
                  {m.label}
                </button>
              )
            })}
          </div>

          {/* recharts AreaChart */}
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={metric.color} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={metric.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="time"
                tickFormatter={(v) => formatTime(String(v), resolution)}
                tick={{ fontSize: 9, fill: '#999' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 9, fill: '#999' }}
                tickLine={false}
                axisLine={false}
                width={32}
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
                fill="url(#areaGrad)"
                dot={false}
                activeDot={{ r: 4, fill: metric.color }}
              />
            </AreaChart>
          </ResponsiveContainer>

          {/* 시간 범위 + resolution 뱃지 */}
          <div className={s.chartFooter}>
            <div className={s.rangeRow}>
              {TIME_RANGES.map((r) => (
                <button
                  key={r.hours}
                  onClick={() => setTimeRange(r.hours)}
                  className={`${s.rangeBtn} ${timeRange === r.hours ? s.active : ''}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <span className={s.resBadge}>{resolution === 'raw' ? '원본' : '1시간 평균'}</span>
          </div>
        </div>

        {/* 우측 컬럼(데스크톱) — 급수 스케줄 + 즉시 제어 */}
        <div className={s.rightCol}>
          {/* 급수 스케줄 카드 */}
          {settings && (
            <div className={s.scheduleCard}>
              <div className={s.scheduleHead}>
                <span className={s.scheduleTitle}>급수 스케줄</span>
                <button onClick={() => navigate(`/devices/${id}/settings`)} className={s.editBtn}>
                  편집
                </button>
              </div>
              <div className={s.scheduleGrid}>
                {[
                  { label: '간격', value: `${settings.waterIntervalMin}분` },
                  { label: '지속시간', value: `${settings.waterDurationSec}초` },
                  {
                    label: '상태',
                    value: settings.isActive ? '활성' : '비활성',
                    green: settings.isActive,
                  },
                ].map(({ label, value, green }) => (
                  <div key={label} className={s.scheduleCell}>
                    <div className={`${s.scheduleValue} ${green ? s.green : ''}`}>{value}</div>
                    <div className={s.scheduleLabel}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 즉시 제어 */}
          <div className={s.controlWrap}>
            <button onClick={handleWater} disabled={isOffline || watering} className={s.waterBtn}>
              <Icon name="droplet" size={18} strokeWidth={2} />
              {watering ? '급수 중...' : '즉시 급수'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
