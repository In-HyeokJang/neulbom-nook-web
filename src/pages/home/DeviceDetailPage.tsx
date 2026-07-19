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
import { useToast } from '@/components/ui/Toast'
import { parseApiError } from '@/utils/apiError'
import { hoursAgo } from '@/utils/date'
import { DEFAULT_THRESHOLDS } from '@/utils/alerts'
import Icon from '@/components/ui/Icon'
// 센서 표시 정의는 홈 대시보드 차트와 공유한다 (색·라벨이 어긋나면 같은 센서가 화면마다 달라 보인다)
import { METRICS, formatTime, type MetricKey, type Resolution } from './sensorMetrics'
import s from './DeviceDetailPage.module.css'

const TIME_RANGES: { label: string; hours: number }[] = [
  { label: '1시간', hours: 1 },
  { label: '24시간', hours: 24 },
  { label: '7일', hours: 168 },
]

type EnvTone = 'ok' | 'warn' | 'alert' | 'idle'
type EnvItemState = 'ok' | 'warn' | 'stall'
interface EnvItem {
  label: string
  value: string
  state: EnvItemState
}
interface EnvSummary {
  tone: EnvTone
  headline: string
  items: EnvItem[]
}

/**
 * 최신 센서값을 임계값과 대조해 "지금 상태" 한 줄 해석과 조건별 정상/주의를 만든다.
 * 임계값은 사용자가 설정하지 않았으면 권장 기본값(DEFAULT_THRESHOLDS)을 쓴다(초보 사용자 대응).
 * HomePage의 envStatus와 판단 기준이 겹치지만, 이쪽은 조건 리스트까지 필요해 별도로 둔다.
 * 조도·CO₂는 임계값도 실제 센서도 없어(펌웨어가 필드 자체를 생략) 요약 대상에서 제외한다.
 * stalled=급수 지연(detectStall)이면 토양 저하를 단순 '주의'가 아니라 '지연(급수 안 됨)'으로 승격한다.
 */
function buildEnvSummary(
  latest: SensorDataPoint | null,
  settings: DeviceSettings | null,
  stalled: boolean,
): EnvSummary {
  if (!latest) return { tone: 'idle', headline: '센서 데이터를 기다리는 중', items: [] }

  const tMax = settings?.temperatureMax ?? DEFAULT_THRESHOLDS.temperatureMax
  const tMin = settings?.temperatureMin ?? DEFAULT_THRESHOLDS.temperatureMin
  const hMin = settings?.humidityMin ?? DEFAULT_THRESHOLDS.humidityMin
  const sMin = settings?.soilMoistureMin ?? DEFAULT_THRESHOLDS.soilMoistureMin

  const items: EnvItem[] = []
  const warnings: string[] = []

  if (latest.temperature != null) {
    const bad = latest.temperature > tMax || latest.temperature < tMin
    items.push({
      label: '온도',
      value: `${latest.temperature.toFixed(1)}°C`,
      state: bad ? 'warn' : 'ok',
    })
    if (latest.temperature > tMax) warnings.push('온도가 높아요')
    else if (latest.temperature < tMin) warnings.push('온도가 낮아요')
  }
  if (latest.humidity != null) {
    const low = latest.humidity < hMin
    items.push({
      label: '습도',
      value: `${Math.round(latest.humidity)}%`,
      state: low ? 'warn' : 'ok',
    })
    if (low) warnings.push('공기가 건조해요')
  }
  const soilLow = latest.soilMoisture != null && latest.soilMoisture < sMin
  if (latest.soilMoisture != null) {
    const state: EnvItemState = stalled && soilLow ? 'stall' : soilLow ? 'warn' : 'ok'
    items.push({ label: '토양 수분', value: `${Math.round(latest.soilMoisture)}%`, state })
    if (soilLow && !stalled) warnings.push('물 줄 때가 됐어요')
  }

  if (items.length === 0) return { tone: 'idle', headline: '센서 데이터를 기다리는 중', items: [] }
  // 급수 지연이 최우선 — 물이 안 들어오는 상황은 단순 '낮음'보다 위다.
  if (stalled && soilLow) return { tone: 'alert', headline: '급수가 안 되고 있어요', items }
  if (warnings.length > 0) return { tone: 'warn', headline: warnings[0], items }
  return { tone: 'ok', headline: '지금 최적 환경이에요', items }
}

/**
 * 급수 지연(soft-sensor) 판정 — 물이 흙에 안 들어오는 상황을 추가 부품 없이 토양센서로 역추론한다.
 * 고정 lookback 구간에서 토양이 계속 min 미만이고 회복(상승)이 없으면 지연으로 본다.
 * 데이터가 구간을 충분히 덮지 못하면(신규 기기 등) 성급히 지연으로 판정하지 않는다.
 */
const STALL_MIN_POINTS = 4
const STALL_RECOVERY_DELTA = 5 // % 이상 상승했으면 급수가 먹힌 것으로 본다
function detectStall(points: SensorDataPoint[], lookbackHours: number, soilMin: number): boolean {
  const soils = points
    .map((p) => ({ t: new Date(p.time).getTime(), v: p.soilMoisture }))
    .filter((p): p is { t: number; v: number } => p.v != null)
  if (soils.length < STALL_MIN_POINTS) return false
  // 구간의 60% 이상을 데이터가 덮어야 판정 — 최근 몇 분치만으로 지연을 단정하지 않는다.
  const times = soils.map((p) => p.t)
  const span = Math.max(...times) - Math.min(...times)
  if (span < lookbackHours * 3600_000 * 0.6) return false
  const values = soils.map((p) => p.v)
  const allDry = values.every((v) => v < soilMin)
  const recovered = Math.max(...values) - Math.min(...values) >= STALL_RECOVERY_DELTA
  return allDry && !recovered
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
  const [stalled, setStalled] = useState(false)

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

  // 급수 지연 판정 — 차트 range와 분리해 고정 lookback으로 별도 조회한다(차트를 바꿔도 판정이 안 흔들리게).
  // lookback = 급수간격×2(최소 3h, 최대 24h). 5분마다 재평가. 판정 로직은 detectStall 참고.
  useEffect(() => {
    if (!id) return
    const soilMin = settings?.soilMoistureMin ?? DEFAULT_THRESHOLDS.soilMoistureMin
    const lookbackHours = settings
      ? Math.min(Math.max((settings.waterIntervalMin * 2) / 60, 3), 24)
      : 3

    const evalStall = () =>
      devicesApi
        .getSensorHistory(id, hoursAgo(lookbackHours), new Date().toISOString())
        .then((r) => {
          const hist = r.data.data
          if (hist) setStalled(detectStall(hist.data, lookbackHours, soilMin))
        })
        .catch(() => {})

    evalStall()
    const t = setInterval(evalStall, 5 * 60_000)
    return () => clearInterval(t)
    // settings는 이 화면에서 1회만 로드된다(재조회 폭주 없음) — 로드되면 lookback/임계 재계산.
  }, [id, settings])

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

  const isOffline = device?.status === 'OFFLINE'

  // 실제로 값이 들어오는 센서만 노출한다. 이 노드는 조도·CO₂ 센서가 없어 해당 필드를 아예
  // 보내지 않으므로(nook-firmware/nook-node.ino) 늘 --로 뜨는 죽은 칸이 생기지 않게 한다.
  const shownMetrics = METRICS.filter(
    (m) => latest?.[m.key] != null || chartData.some((d) => d[m.key] != null),
  )
  // 선택된 센서가 사라졌으면(데이터 없음) 남은 첫 센서로 폴백 — state를 렌더 중 바꾸지 않게 파생값으로.
  const effectiveKey = shownMetrics.some((m) => m.key === activeMetric)
    ? activeMetric
    : (shownMetrics[0]?.key ?? activeMetric)
  const metric = METRICS.find((m) => m.key === effectiveKey)!

  // 환경 요약 — 오프라인이면 최신값이 오래된 것이라 해석하지 않는다.
  const env: EnvSummary = isOffline
    ? { tone: 'idle', headline: '기기가 오프라인이에요', items: [] }
    : buildEnvSummary(latest, settings, stalled)
  const toneClass =
    env.tone === 'ok'
      ? s.ok
      : env.tone === 'alert'
        ? s.alert
        : env.tone === 'warn'
          ? s.warn
          : s.idle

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

      {/* 메트릭 스트립 — 값이 실제로 들어오는 센서만 (조도·CO₂ 센서 없으면 자동 제외) */}
      <div className={s.metricStrip}>
        {shownMetrics.length > 0 ? (
          shownMetrics.map((m) => {
            const isActive = effectiveKey === m.key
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
          })
        ) : (
          <div className={s.metricEmpty}>측정 데이터를 기다리는 중</div>
        )}
      </div>

      {/* 차트 + 급수 스케줄/제어 — 데스크톱(≥1024)은 2단, 그 외는 세로 스택 (CSS) */}
      <div className={s.main}>
        {/* 차트 카드 */}
        <div className={s.chartCard}>
          {/* 메트릭 탭 */}
          <div className={s.chartTabs}>
            {shownMetrics.map((m) => {
              const isActive = effectiveKey === m.key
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

          {/* recharts AreaChart — 높이는 카드가 받은 세로 공간을 채운다(고정 px 아님) */}
          <div className={s.chartArea}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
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
                  tick={{ fontSize: 11, fill: '#9CA3AF' }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9CA3AF' }}
                  tickLine={false}
                  axisLine={false}
                  /* width는 눈금 라벨이 잘리지 않을 만큼 확보해야 한다.
                     예전엔 width:32 + margin.left:-20 이라 "24"가 "4"로 잘려 보였다. */
                  width={44}
                  /* recharts 기본 domain은 [0, auto]라 온도(18~24) 같은 값이 상단에 눌려 붙는다.
                     실제 값 범위에 맞춰야 추이가 읽힌다. */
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
                  dataKey={effectiveKey}
                  stroke={metric.color}
                  strokeWidth={2}
                  fill="url(#areaGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: metric.color }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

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

        {/* 우측 컬럼(데스크톱) — 환경 요약 + 급수 스케줄 + 즉시 제어 */}
        <div className={s.rightCol}>
          {/* 환경 요약 — 위 메트릭 스트립은 원시값, 여기선 "지금 괜찮은가"를 해석한다.
              추가 API 없이 latest + 임계값(미설정 시 권장 기본값)만으로 계산. */}
          <div className={s.summaryCard}>
            <div className={`${s.summaryHeadline} ${toneClass}`}>
              <Icon
                name={
                  env.tone === 'ok' ? 'checkCircle' : env.tone === 'idle' ? 'info' : 'alertTriangle'
                }
                size={20}
                strokeWidth={2}
              />
              <span>{env.headline}</span>
            </div>
            {env.items.length > 0 && (
              <div className={s.summaryList}>
                {env.items.map((it) => (
                  <div key={it.label} className={s.summaryRow}>
                    <span className={s.summaryLabel}>{it.label}</span>
                    <span className={s.summaryValue}>{it.value}</span>
                    <span
                      className={`${s.summaryBadge} ${it.state === 'ok' ? s.badgeOk : it.state === 'warn' ? s.badgeWarn : s.badgeStall}`}
                    >
                      {it.state === 'ok' ? '정상' : it.state === 'warn' ? '주의' : '지연'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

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
