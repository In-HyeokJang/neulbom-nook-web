import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { devicesApi } from '@/api/devices'
import type { Device, SensorDataPoint } from '@/types'
import { Card, CardBody } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SensorCardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import Button from '@/components/ui/Button'
import SensorChart from '@/components/charts/SensorChart'
import { hoursAgo, formatDateTime } from '@/utils/date'
import { parseApiError } from '@/utils/apiError'

const SENSOR_CARDS = [
  {
    key: 'soilMoisture' as const,
    label: '토양 수분',
    unit: '%',
    accent: 'success' as const,
    warn: (v: number) => v < 30,
  },
  {
    key: 'temperature' as const,
    label: '온도',
    unit: '°C',
    accent: 'danger' as const,
    warn: (v: number) => v > 35,
  },
  {
    key: 'humidity' as const,
    label: '습도',
    unit: '%',
    accent: 'primary' as const,
    warn: () => false,
  },
  {
    key: 'light' as const,
    label: '조도',
    unit: 'lux',
    accent: 'warning' as const,
    warn: () => false,
  },
]

export default function DashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState<Device | null>(null)
  const [sensorData, setSensorData] = useState<SensorDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)
  const [activeChart, setActiveChart] = useState<
    'soilMoisture' | 'temperature' | 'humidity' | 'light'
  >('soilMoisture')

  useEffect(() => {
    devicesApi
      .list()
      .then((res) => {
        const list = res.data.data ?? []
        setDevices(list)
        if (list.length > 0) setSelected(list[0])
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selected) return
    devicesApi
      .getSensorData(selected.id, hoursAgo(6), new Date().toISOString())
      .then((res) => setSensorData((res.data.data ?? []).reverse()))
  }, [selected])

  const latest = sensorData[sensorData.length - 1]

  const handleWater = async () => {
    if (!selected || watering) return
    setWatering(true)
    try {
      await devicesApi.sendCommand(selected.id, 'water', 5)
      showToast('물주기 명령을 전송했습니다.', 'success')
    } catch (err) {
      showToast(parseApiError(err, '물주기 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setTimeout(() => setWatering(false), 5000)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-6 bg-slate-100 rounded w-40 animate-pulse" />
        <SensorCardSkeleton />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 인사 영역 */}
      <div>
        <h1 className="text-lg font-semibold text-slate-900">안녕하세요, {user?.nickname} 님</h1>
        <p className="text-sm text-slate-500 mt-0.5">오늘 식물들은 잘 지내고 있나요?</p>
      </div>

      {devices.length === 0 ? (
        <Card>
          <CardBody className="text-center py-10">
            <p className="text-3xl mb-3">📟</p>
            <p className="text-slate-500 text-sm mb-4">등록된 기기가 없습니다</p>
            <Link to="/devices/register">
              <Button size="sm">첫 기기 등록하기</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <>
          {/* 기기 선택 */}
          {devices.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {devices.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelected(d)}
                  className={`flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                    selected?.id === d.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          )}

          {selected && (
            <>
              {/* 기기 상태 헤더 */}
              <Card accent={selected.status === 'OFFLINE' ? 'danger' : 'success'}>
                <CardBody>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="font-semibold text-slate-900">{selected.name}</p>
                      {selected.zone && (
                        <p className="text-xs text-slate-400 mt-0.5">📍 {selected.zone}</p>
                      )}
                      {selected.lastSeenAt && (
                        <p className="text-xs text-slate-400">
                          마지막 접속 {formatDateTime(selected.lastSeenAt)}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={selected.status} />
                  </div>

                  {/* 센서값 그리드 */}
                  {latest ? (
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      {SENSOR_CARDS.map(({ key, label, unit, accent, warn }) => {
                        const val = latest[key]
                        const isWarn = typeof val === 'number' && warn(val)
                        return (
                          <button
                            key={key}
                            onClick={() => setActiveChart(key)}
                            className={`text-left rounded-xl p-3 border transition-all ${
                              activeChart === key
                                ? 'border-blue-300 bg-blue-50'
                                : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                            }`}
                          >
                            <p
                              className={`text-xs font-medium mb-1 ${isWarn ? 'text-amber-600' : 'text-slate-500'}`}
                            >
                              {label} {isWarn && '⚠️'}
                            </p>
                            <p
                              className={`text-lg font-semibold ${
                                accent === 'success'
                                  ? 'text-green-700'
                                  : accent === 'danger'
                                    ? 'text-red-600'
                                    : accent === 'warning'
                                      ? 'text-amber-600'
                                      : 'text-blue-700'
                              }`}
                            >
                              {val?.toFixed?.(1) ?? val ?? '—'}
                              <span className="text-xs font-normal text-slate-400 ml-1">
                                {unit}
                              </span>
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 text-center py-4 mb-4">
                      아직 센서 데이터가 없습니다
                    </p>
                  )}

                  {/* 물주기 버튼 */}
                  <Button
                    variant="secondary"
                    onClick={handleWater}
                    loading={watering}
                    disabled={selected.status === 'OFFLINE'}
                    className="w-full"
                  >
                    💧 {watering ? '물 주는 중...' : '지금 물주기'}
                  </Button>
                </CardBody>
              </Card>

              {/* 센서 차트 */}
              {sensorData.length > 1 && (
                <Card>
                  <CardBody>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      최근 6시간 — {SENSOR_CARDS.find((c) => c.key === activeChart)?.label}
                    </p>
                    <div style={{ height: 180 }}>
                      <SensorChart data={sensorData} metric={activeChart} height={180} />
                    </div>
                  </CardBody>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
