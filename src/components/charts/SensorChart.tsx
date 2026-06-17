import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { SensorDataPoint } from '@/types'

// 필요한 모듈만 등록 (tree-shaking)
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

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

export default function SensorChart({ data, metric, height = 180 }: Props) {
  const meta = METRIC_META[metric]

  const labels = data.map((d) =>
    new Date(d.time).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
  )

  const values = data.map((d) => d[metric])

  return (
    <Line
      height={height}
      data={{
        labels,
        datasets: [
          {
            label: `${meta.label} (${meta.unit})`,
            data: values,
            borderColor: meta.color,
            backgroundColor: `${meta.color}15`,
            fill: true,
            tension: 0.35,
            pointRadius: data.length > 60 ? 0 : 2, // 데이터 많으면 점 제거
            pointHoverRadius: 4,
            borderWidth: 1.5,
          },
        ],
      }}
      options={{
        animation: data.length > 100 ? false : { duration: 300 }, // 대용량 시 애니메이션 OFF
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F172A',
            titleColor: '#94A3B8',
            bodyColor: '#F8FAFC',
            padding: 8,
            displayColors: false,
            callbacks: {
              label: (ctx) => `${meta.label}: ${ctx.parsed.y ?? '—'} ${meta.unit}`,
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: '#94A3B8',
              font: { size: 11 },
              maxTicksLimit: 6,
              maxRotation: 0,
            },
            grid: { color: '#F1F5F9' },
          },
          y: {
            ticks: { color: '#94A3B8', font: { size: 11 } },
            grid: { color: '#F1F5F9' },
          },
        },
      }}
    />
  )
}
