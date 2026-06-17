import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { SensorDataPoint } from '../../types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

interface Props {
  data: SensorDataPoint[]
  metric: 'temperature' | 'humidity' | 'soilMoisture' | 'light'
}

const metaMap = {
  temperature:  { label: '온도 (°C)',   color: '#F87171' },
  humidity:     { label: '습도 (%)',    color: '#60A5FA' },
  soilMoisture: { label: '토양 수분 (%)', color: '#4ADE80' },
  light:        { label: '조도 (lux)',  color: '#FBBF24' },
}

export default function SensorChart({ data, metric }: Props) {
  const meta = metaMap[metric]
  const labels = data.map((d) =>
    new Date(d.time).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
  )
  const values = data.map((d) => d[metric])

  return (
    <Line
      data={{
        labels,
        datasets: [{
          label: meta.label,
          data: values,
          borderColor: meta.color,
          backgroundColor: `${meta.color}20`,
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        }],
      }}
      options={{
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { color: '#8BA895', maxTicksLimit: 6 },
            grid: { color: '#243B2E' },
          },
          y: {
            ticks: { color: '#8BA895' },
            grid: { color: '#243B2E' },
          },
        },
      }}
    />
  )
}
