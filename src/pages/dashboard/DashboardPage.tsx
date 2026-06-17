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
import PageHeader from '@/components/ui/PageHeader'
import EmptyState from '@/components/ui/EmptyState'
import SensorChart from '@/components/charts/SensorChart'
import { hoursAgo, formatDateTime } from '@/utils/date'
import { parseApiError } from '@/utils/apiError'

/**
 * 센서 카드 메타 정보.
 * accent: 중요도에 따른 카드 강조색
 * warn: 경고 조건 함수 (해당 값이 위험 범위면 amber 표시)
 */
const SENSOR_CARDS = [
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
    key: 'soilMoisture' as const,
    label: '토양 수분',
    unit: '%',
    accent: 'success' as const,
    warn: (v: number) => v < 30,
  },
  {
    key: 'light' as const,
    label: '조도',
    unit: 'lux',
    accent: 'warning' as const,
    warn: () => false,
  },
]

/**
 * 대시보드 페이지.
 * 등록된 기기의 실시간 센서 현황과 6시간 트렌드 차트를 제공.
 * 기기가 여러 개면 상단 탭으로 전환 가능.
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState<Device | null>(null)
  const [sensorData, setSensorData] = useState<SensorDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)
  const [activeChart, setActiveChart] = useState<
    'temperature' | 'humidity' | 'soilMoisture' | 'light'
  >('soilMoisture')

  // 마운트 시 기기 목록 조회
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

  // 선택 기기 변경 시 최근 6시간 센서 데이터 조회
  useEffect(() => {
    if (!selected) return
    devicesApi
      .getSensorData(selected.id, hoursAgo(6), new Date().toISOString())
      .then((res) => setSensorData((res.data.data ?? []).reverse()))
  }, [selected])

  const latest = sensorData[sensorData.length - 1]

  /** 즉시 물주기 명령 전송 (5초 쿨다운) */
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
      <div className="flex flex-col gap-6">
        <div className="h-7 bg-slate-100 rounded w-48 animate-pulse" />
        <SensorCardSkeleton />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 페이지 헤더 */}
      <PageHeader
        title={`안녕하세요, ${user?.nickname} 님 👋`}
        subtitle="오늘의 식물 현황을 확인하세요"
      />

      {/* 기기 없을 때 빈 상태 */}
      {devices.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon="📟"
              title="등록된 기기가 없습니다"
              description="ESP32 기기를 등록하면 센서 데이터를 볼 수 있습니다"
              action={
                <Link to="/devices/register">
                  <Button size="sm">첫 기기 등록하기</Button>
                </Link>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <>
          {/* 기기 선택 탭 (2개 이상일 때) */}
          {devices.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {devices.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelected(d)}
                  className={`flex-shrink-0 flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border transition-all ${
                    selected?.id === d.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${d.status === 'ONLINE' ? 'bg-green-400' : 'bg-slate-300'}`}
                  />
                  {d.name}
                </button>
              ))}
            </div>
          )}

          {selected && (
            <>
              {/* 기기 상태 헤더 카드 */}
              <Card accent={selected.status === 'OFFLINE' ? 'danger' : 'success'}>
                <CardBody>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-base font-semibold text-slate-900">{selected.name}</h2>
                        <StatusBadge status={selected.status} />
                      </div>
                      {selected.zone && (
                        <p className="text-sm text-slate-400">📍 {selected.zone}</p>
                      )}
                      {selected.lastSeenAt && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          마지막 접속 {formatDateTime(selected.lastSeenAt)}
                        </p>
                      )}
                    </div>
                    {/* 즉시 물주기 버튼 */}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleWater}
                      loading={watering}
                      disabled={selected.status === 'OFFLINE'}
                    >
                      💧 {watering ? '급수 중...' : '물주기'}
                    </Button>
                  </div>
                </CardBody>
              </Card>

              {/* 센서 카드 그리드
                  모바일: 2열 / 데스크톱(lg): 4열 */}
              {latest ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                  {SENSOR_CARDS.map(({ key, label, unit, accent, warn }) => {
                    const val = latest[key]
                    const isWarn = typeof val === 'number' && warn(val)
                    const accentColor = {
                      danger: 'text-red-600',
                      primary: 'text-blue-600',
                      success: 'text-green-700',
                      warning: 'text-amber-600',
                    }[accent]

                    return (
                      <button
                        key={key}
                        onClick={() => setActiveChart(key)}
                        className={`text-left rounded-xl p-4 border transition-all hover:shadow-sm ${
                          activeChart === key
                            ? 'border-blue-300 bg-blue-50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-blue-200'
                        }`}
                      >
                        {/* 라벨 */}
                        <p
                          className={`text-xs font-medium mb-2 ${isWarn ? 'text-amber-600' : 'text-slate-500'}`}
                        >
                          {label}
                          {isWarn && ' ⚠️'}
                        </p>
                        {/* 값 */}
                        <p className={`text-2xl font-bold ${accentColor}`}>
                          {val?.toFixed?.(1) ?? val ?? '—'}
                        </p>
                        {/* 단위 */}
                        <p className="text-xs text-slate-400 mt-0.5">{unit}</p>
                        {/* 차트 선택 힌트 */}
                        <p className="text-xs text-slate-300 mt-2">
                          {activeChart === key ? '차트 보는 중' : '탭하여 차트 보기'}
                        </p>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <Card>
                  <CardBody>
                    <EmptyState
                      icon="📊"
                      title="센서 데이터 없음"
                      description="기기가 연결되면 데이터가 표시됩니다"
                    />
                  </CardBody>
                </Card>
              )}

              {/* 센서 트렌드 차트 */}
              {sensorData.length > 1 && (
                <Card>
                  <CardBody>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {SENSOR_CARDS.find((c) => c.key === activeChart)?.label} 추이
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">최근 6시간</p>
                      </div>
                      {/* 차트 메트릭 전환 버튼 */}
                      <div className="flex gap-1">
                        {SENSOR_CARDS.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => setActiveChart(c.key)}
                            className={`text-xs px-2 py-1 rounded-md transition-colors ${
                              activeChart === c.key
                                ? 'bg-blue-100 text-blue-700 font-medium'
                                : 'text-slate-400 hover:bg-slate-100'
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ height: 200 }}>
                      <SensorChart data={sensorData} metric={activeChart} height={200} />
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
