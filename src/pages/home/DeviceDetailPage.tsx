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
import { useBreakpoint } from '@/hooks/useBreakpoint'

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
  const { isDesktop, isTabletUp } = useBreakpoint()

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
    <div style={{ background: '#fff', minHeight: '100%' }}>
      {/* 헤더 */}
      <div
        style={{
          padding: isTabletUp ? '28px 24px 12px' : '56px 24px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#fff',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => navigate(-1)}
            aria-label="뒤로 가기"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              color: '#666',
              display: 'flex',
            }}
          >
            <Icon name="chevronLeft" size={20} strokeWidth={2} />
          </button>
          <span style={{ fontSize: '17px', fontWeight: 700, color: '#111' }}>
            {loading ? '...' : (device?.name ?? '기기')}
          </span>
        </div>
        {device && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              background: isOffline ? '#FEE2E2' : '#DCFCE7',
              borderRadius: '16px',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: isOffline ? '#EF4444' : '#22C55E',
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: isOffline ? '#DC2626' : '#16A34A',
              }}
            >
              {isOffline ? '오프라인' : '온라인'}
            </span>
          </div>
        )}
      </div>

      {/* 메트릭 스트립 (5개 센서) */}
      <div
        style={{
          padding: '12px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(5,1fr)',
          gap: '4px',
        }}
      >
        {METRICS.map((m) => (
          <button
            key={m.key}
            onClick={() => setActiveMetric(m.key)}
            style={{
              background: activeMetric === m.key ? m.color : '#F8F9FA',
              borderRadius: '8px',
              padding: '8px 4px',
              textAlign: 'center',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <div
              style={{
                fontSize: '14px',
                fontWeight: 700,
                color: activeMetric === m.key ? '#fff' : '#111',
                fontFeatureSettings: "'tnum'",
              }}
            >
              {latest?.[m.key] != null
                ? `${m.key === 'light' || m.key === 'co2' ? Math.round(latest[m.key]!) : latest[m.key]!.toFixed(1)}${m.unit}`
                : '--'}
            </div>
            <div
              style={{
                fontSize: '9px',
                marginTop: '1px',
                color: activeMetric === m.key ? 'rgba(255,255,255,0.8)' : '#999',
              }}
            >
              {m.label}
            </div>
          </button>
        ))}
      </div>

      {/* 차트 + 급수 스케줄/제어 — 데스크톱은 2단, 그 외는 세로 스택 */}
      <div
        style={
          isDesktop
            ? {
                margin: '0 16px 12px',
                display: 'grid',
                gridTemplateColumns: '1.6fr 1fr',
                gap: '12px',
                alignItems: 'start',
              }
            : undefined
        }
      >
      {/* 차트 카드 */}
      <div
        style={{
          margin: isDesktop ? 0 : '0 16px 12px',
          background: '#F8F9FA',
          borderRadius: '14px',
          padding: '16px',
        }}
      >
        {/* 메트릭 탭 */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '14px', flexWrap: 'wrap' }}>
          {METRICS.map((m) => (
            <button
              key={m.key}
              onClick={() => setActiveMetric(m.key)}
              style={{
                padding: '5px 10px',
                background: activeMetric === m.key ? m.color : '#E5E7EB',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: activeMetric === m.key ? 600 : 500,
                color: activeMetric === m.key ? '#fff' : '#666',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {m.label}
            </button>
          ))}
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
              contentStyle={{ fontSize: '12px', borderRadius: '8px', border: '1px solid #E5E7EB' }}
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '4px' }}>
            {TIME_RANGES.map((r) => (
              <button
                key={r.hours}
                onClick={() => setTimeRange(r.hours)}
                style={{
                  padding: '5px 14px',
                  background: timeRange === r.hours ? '#111' : '#E5E7EB',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: timeRange === r.hours ? 600 : 500,
                  color: timeRange === r.hours ? '#fff' : '#666',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
          <span
            style={{
              fontSize: '9px',
              color: '#999',
              padding: '3px 7px',
              background: '#E5E7EB',
              borderRadius: '4px',
            }}
          >
            {resolution === 'raw' ? '원본' : '1시간 평균'}
          </span>
        </div>
      </div>

      {/* 우측 컬럼(데스크톱) — 급수 스케줄 + 즉시 제어 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* 급수 스케줄 카드 */}
      {settings && (
        <div
          style={{
            margin: isDesktop ? 0 : '0 16px 12px',
            background: '#F8F9FA',
            borderRadius: '14px',
            padding: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 700, color: '#111' }}>급수 스케줄</span>
            <button
              onClick={() => navigate(`/devices/${id}/settings`)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '11px',
                color: '#22C55E',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              편집
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            {[
              { label: '간격', value: `${settings.waterIntervalMin}분` },
              { label: '지속시간', value: `${settings.waterDurationSec}초` },
              {
                label: '상태',
                value: settings.isActive ? '활성' : '비활성',
                green: settings.isActive,
              },
            ].map(({ label, value, green }) => (
              <div
                key={label}
                style={{
                  background: '#fff',
                  borderRadius: '8px',
                  padding: '8px',
                  textAlign: 'center',
                  border: '1px solid #E5E7EB',
                }}
              >
                <div
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    color: green ? '#22C55E' : '#111',
                    fontFeatureSettings: "'tnum'",
                  }}
                >
                  {value}
                </div>
                <div style={{ fontSize: '9px', color: '#999', marginTop: '2px' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 즉시 제어 */}
      <div style={{ padding: isDesktop ? 0 : '0 16px 24px' }}>
        <button
          onClick={handleWater}
          disabled={isOffline || watering}
          style={{
            width: '100%',
            background: isOffline || watering ? '#E5E7EB' : '#22C55E',
            color: isOffline || watering ? '#999' : '#fff',
            border: 'none',
            borderRadius: '14px',
            padding: '16px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: isOffline || watering ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Icon name="droplet" size={18} strokeWidth={2} />
          {watering ? '급수 중...' : '즉시 급수'}
        </button>
      </div>
      </div>
      </div>
    </div>
  )
}
