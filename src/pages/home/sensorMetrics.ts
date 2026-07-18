/**
 * 센서 5종의 표시 정의 — 홈 대시보드 차트와 기기 상세 페이지가 공유한다.
 *
 * 색은 DESIGN.md의 "센서 5종 고정색"이다. 데이터에서 나오는 값이라 CSS 클래스로 고정할 수 없어
 * 인라인 style이 허용되는 예외 대상이다.
 */
export type MetricKey = 'temperature' | 'humidity' | 'soilMoisture' | 'light' | 'co2'

export type Resolution = 'raw' | 'hourly'

export const METRICS: { key: MetricKey; label: string; unit: string; color: string }[] = [
  { key: 'temperature', label: '온도', unit: '°C', color: '#EF4444' },
  { key: 'humidity', label: '습도', unit: '%', color: '#3B82F6' },
  { key: 'soilMoisture', label: '토양', unit: '%', color: '#22C55E' },
  { key: 'light', label: '조도', unit: 'lx', color: '#F59E0B' },
  { key: 'co2', label: 'CO₂', unit: '', color: '#8B5CF6' },
]

/** 차트 축·툴팁용 시각 표기. 1시간 집계는 날짜까지 보여야 구간이 구분된다. */
export function formatTime(iso: string, resolution: Resolution = 'raw') {
  const d = new Date(iso)
  if (resolution === 'hourly') {
    const date = d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })
    const time = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    return `${date} ${time}`
  }
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}
