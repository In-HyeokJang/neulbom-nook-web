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
 * 각 센서 카드의 메타 정보 정의.
 * key: SensorDataPoint 타입의 필드명과 일치해야 함.
 * warn: 경고 조건 함수 — 해당 값이 경고 범위면 amber 색으로 표시.
 */
const SENSOR_CARDS = [
  {
    key: 'soilMoisture' as const,
    label: '토양 수분',
    unit: '%',
    accent: 'success' as const,
    warn: (v: number) => v < 30, // 30% 미만이면 급수 필요
  },
  {
    key: 'temperature' as const,
    label: '온도',
    unit: '°C',
    accent: 'danger' as const,
    warn: (v: number) => v > 35, // 35°C 초과면 과열 경고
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

/**
 * 대시보드 메인 페이지.
 * 등록된 기기 목록을 불러오고, 선택한 기기의 최신 센서값과 6시간 차트를 보여준다.
 * 기기가 여러 개면 상단 탭으로 전환 가능.
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  // 기기 목록과 현재 선택된 기기
  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState<Device | null>(null)

  // 선택된 기기의 최근 6시간 센서 데이터
  const [sensorData, setSensorData] = useState<SensorDataPoint[]>([])

  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false) // 물주기 명령 진행 중 여부

  // 차트에 표시할 센서 종류 — 센서 카드 클릭 시 전환
  const [activeChart, setActiveChart] = useState<
    'soilMoisture' | 'temperature' | 'humidity' | 'light'
  >('soilMoisture')

  // 컴포넌트 마운트 시 기기 목록 불러오기
  useEffect(() => {
    devicesApi
      .list()
      .then((res) => {
        const list = res.data.data ?? []
        setDevices(list)
        // 첫 번째 기기를 기본 선택
        if (list.length > 0) setSelected(list[0])
      })
      .finally(() => setLoading(false))
  }, [])

  // 선택 기기가 바뀌면 센서 데이터 재조회 (최근 6시간)
  useEffect(() => {
    if (!selected) return
    devicesApi
      .getSensorData(selected.id, hoursAgo(6), new Date().toISOString())
      .then((res) => setSensorData((res.data.data ?? []).reverse()))
  }, [selected])

  // 배열의 마지막 항목이 가장 최신 센서값
  const latest = sensorData[sensorData.length - 1]

  /** 즉시 물주기 명령을 기기에 전송 */
  const handleWater = async () => {
    if (!selected || watering) return
    setWatering(true)
    try {
      await devicesApi.sendCommand(selected.id, 'water', 5)
      showToast('물주기 명령을 전송했습니다.', 'success')
    } catch (err) {
      showToast(parseApiError(err, '물주기 명령 전송에 실패했습니다.'), 'error')
    } finally {
      // 5초 후 버튼 재활성화 (중복 전송 방지)
      setTimeout(() => setWatering(false), 5000)
    }
  }

  // 로딩 중 스켈레톤 UI 표시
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
      {/* 인사 헤더 — PageHeader 대신 커스텀 문구 사용 */}
      <PageHeader
        title={`안녕하세요, ${user?.nickname} 님`}
        subtitle="오늘 식물들은 잘 지내고 있나요?"
      />

      {/* 기기가 없을 때 빈 상태 안내 */}
      {devices.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon="📟"
              title="등록된 기기가 없습니다"
              description="ESP32 기기를 먼저 등록해 주세요"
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
          {/* 기기가 2개 이상이면 탭 형태로 선택 */}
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
              {/* 기기 상태 카드 — 오프라인이면 danger(빨강) 테두리 */}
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

                  {/* 센서값 2×2 그리드 — 카드 클릭 시 차트 전환 */}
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
                                ? 'border-blue-300 bg-blue-50' // 선택된 카드 하이라이트
                                : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                            }`}
                          >
                            <p
                              className={`text-xs font-medium mb-1 ${isWarn ? 'text-amber-600' : 'text-slate-500'}`}
                            >
                              {label} {isWarn && '⚠️'}
                            </p>
                            {/* accent 종류에 따라 값 색상 변경 (중요도 시각화) */}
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

                  {/* 즉시 물주기 버튼 — 오프라인이면 비활성 */}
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

              {/* 센서 라인 차트 — 최소 2개 이상 데이터가 있어야 의미 있음 */}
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
