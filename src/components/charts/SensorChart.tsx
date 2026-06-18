/**
 * 센서 데이터를 에어리어 라인 차트로 렌더링하는 컴포넌트.
 * chart.js 대신 프로젝트 표준 라이브러리인 recharts를 사용한다.
 *
 * @param data - 시계열 센서 데이터 배열
 * @param metric - 표시할 센서 종류 (temperature, humidity 등)
 * @param height - 차트 높이 (px)
 */
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import type { SensorDataPoint } from '@/types'

export type SensorMetric = 'temperature' | 'humidity' | 'soilMoisture' | 'light'

interface Props {
  data: SensorDataPoint[]
  metric: SensorMetric
  height?: number
}

const METRIC_META: Record<SensorMetric, { label: string; color: string; unit: string }> = {
  temperature: { label: '온도', color: '#DC2626', unit: '°C' },
  humidity: { label: '습도', color: '#2563EB', unit: '%' },
  soilMoisture: { label: '토양 수분', color: '#16A34A', unit: '%' },
  light: { label: '조도', color: '#D97706', unit: 'lux' },
}

/** recharts Tooltip에서 내려오는 props 타입 (커스텀 렌더러용) */
interface TooltipEntry {
  value?: number | null
  name?: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string
}

/** recharts Tooltip 커스텀 — 배경/폰트를 디자인 시스템에 맞춤 */
function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  const value = entry?.value
  return (
    <div
      style={{
        background: '#0F172A',
        borderRadius: 8,
        padding: '6px 10px',
        fontSize: 12,
      }}
    >
      <p style={{ color: '#94A3B8', margin: 0 }}>{label}</p>
      <p style={{ color: '#F8FAFC', margin: '2px 0 0' }}>
        {typeof value === 'number' ? value.toFixed(1) : '—'} {entry?.name}
      </p>
    </div>
  )
}

export default function SensorChart({ data, metric, height = 180 }: Props) {
  const meta = METRIC_META[metric]

  /** 시간축 레이블: HH:MM 형식 */
  const formatted = data.map((d) => ({
    ...d,
    _label: new Date(d.time).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={formatted} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id={`grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={meta.color} stopOpacity={0.15} />
            <stop offset="95%" stopColor={meta.color} stopOpacity={0} />
          </linearGradient>
        </defs>

        <XAxis
          dataKey="_label"
          tick={{ fontSize: 11, fill: '#94A3B8' }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#94A3B8' }}
          tickLine={false}
          axisLine={false}
          width={32}
        />

        <Tooltip content={<CustomTooltip />} />

        <Area
          type="monotone"
          dataKey={metric}
          name={`${meta.label} (${meta.unit})`}
          stroke={meta.color}
          strokeWidth={1.5}
          fill={`url(#grad-${metric})`}
          /* 데이터 포인트가 60개 초과면 점(dot)을 숨겨 성능 향상 */
          dot={data.length > 60 ? false : { r: 2, fill: meta.color }}
          activeDot={{ r: 4, fill: meta.color }}
          isAnimationActive={data.length <= 100} /* 대용량 시 애니메이션 OFF */
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
