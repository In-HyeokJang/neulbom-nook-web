import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { devicesApi } from '@/api/devices'
import type { Device, DeviceSettings, SensorDataPoint } from '@/types'
import { Card, CardBody } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SensorCardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import SensorChart from '@/components/charts/SensorChart'
import { hoursAgo, formatDateTime } from '@/utils/date'
import { parseApiError } from '@/utils/apiError'

/** 센서 카드 메타 정의. warn은 현재 하드코딩 임계값 사용 */
const SENSOR_CARDS = [
  {
    key: 'temperature' as const,
    label: '온도',
    unit: '°C',
    emoji: '🌡️',
    valueColor: 'text-red-600',
    activeBg: 'bg-red-50',
    activeBorder: 'border-red-300',
    // 상한 또는 하한 초과 시 경고
    warn: (v: number, s?: DeviceSettings | null) =>
      (s?.temperatureMax != null && v > s.temperatureMax) ||
      (s?.temperatureMin != null && v < s.temperatureMin),
  },
  {
    key: 'humidity' as const,
    label: '습도',
    unit: '%',
    emoji: '💧',
    valueColor: 'text-blue-600',
    activeBg: 'bg-blue-50',
    activeBorder: 'border-blue-300',
    warn: (v: number, s?: DeviceSettings | null) => s?.humidityMin != null && v < s.humidityMin,
  },
  {
    key: 'soilMoisture' as const,
    label: '토양 수분',
    unit: '%',
    emoji: '🌱',
    valueColor: 'text-green-700',
    activeBg: 'bg-green-50',
    activeBorder: 'border-green-400',
    warn: (v: number, s?: DeviceSettings | null) =>
      s?.soilMoistureMin != null ? v < s.soilMoistureMin : v < 30, // 기본값 30%
  },
  {
    key: 'light' as const,
    label: '조도',
    unit: 'lux',
    emoji: '☀️',
    valueColor: 'text-amber-600',
    activeBg: 'bg-amber-50',
    activeBorder: 'border-amber-300',
    warn: () => false,
  },
]

/**
 * 대시보드 페이지.
 * 선택된 기기의 실시간 센서 현황(온도·습도·토양수분·조도) + 6시간 트렌드 차트.
 * 기기가 여러 개면 상단 탭으로 전환 가능.
 *
 * ※ 물주기: ESP32 기기로 즉시 물주기 명령 전송.
 *    자동 급수 스케줄은 [기기 관리 → 설정]에서 설정.
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState<Device | null>(null)
  const [settings, setSettings] = useState<DeviceSettings | null>(null)
  const [sensorData, setSensorData] = useState<SensorDataPoint[]>([])
  // 현재값 카드용 — 30초 폴링으로 갱신. sensorData 배열 끝과 분리
  const [latest, setLatest] = useState<SensorDataPoint | null>(null)
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)
  // LED/팬 제어 상태: null = 최초(알 수 없음), true = ON, false = OFF
  const [ledOn, setLedOn] = useState<boolean | null>(null)
  const [fanOn, setFanOn] = useState<boolean | null>(null)
  const [ledLoading, setLedLoading] = useState(false)
  const [fanLoading, setFanLoading] = useState(false)
  const [activeChart, setActiveChart] = useState<
    'temperature' | 'humidity' | 'soilMoisture' | 'light'
  >('soilMoisture')

  const latestTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const chartTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  /** 마운트 시 기기 목록 조회 */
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

  /**
   * 선택 기기 변경 시:
   * 1) 최신 센서 1건 + 6h 차트 + 설정을 병렬 조회
   * 2) 30초마다 latest 폴링 (현재값 카드)
   * 3) 5분마다 6h 차트 재조회
   */
  useEffect(() => {
    if (latestTimerRef.current) clearInterval(latestTimerRef.current)
    if (chartTimerRef.current) clearInterval(chartTimerRef.current)

    if (!selected) return

    const fetchLatest = () =>
      devicesApi
        .getLatestSensor(selected.id)
        .then((res) => setLatest(res.data.data ?? null))
        .catch(() => {
          /* 폴링 실패 시 조용히 무시 */
        })

    const fetchChart = () =>
      devicesApi
        .getSensorData(selected.id, hoursAgo(6), new Date().toISOString())
        .then((res) => setSensorData((res.data.data ?? []).reverse()))
        .catch(() => {})

    const fetchSettings = () =>
      devicesApi
        .getSettings(selected.id)
        .then((res) => setSettings(res.data.data ?? null))
        .catch(() => {})

    // 기기 선택 즉시 병렬 조회
    Promise.allSettled([fetchLatest(), fetchChart(), fetchSettings()])

    // 30초마다 현재값 갱신
    latestTimerRef.current = setInterval(fetchLatest, 30_000)
    // 5분마다 차트 갱신
    chartTimerRef.current = setInterval(fetchChart, 5 * 60_000)

    return () => {
      if (latestTimerRef.current) clearInterval(latestTimerRef.current)
      if (chartTimerRef.current) clearInterval(chartTimerRef.current)
    }
  }, [selected])

  /**
   * 즉시 물주기 명령 전송.
   * 5초 동안 중복 클릭 방지.
   * 자동 급수 스케줄은 기기 설정 페이지에서 조정 가능.
   */
  const handleWater = async () => {
    if (!selected || watering) return
    setWatering(true)
    try {
      await devicesApi.sendCommand(selected.id, 'water', 5)
      showToast('💧 물주기 명령을 전송했습니다.', 'success')
    } catch (err) {
      showToast(parseApiError(err, '물주기 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setTimeout(() => setWatering(false), 5000)
    }
  }

  /**
   * LED 전원 토글.
   * 현재 상태를 반전하여 led_on / led_off 명령을 ESP32로 전송.
   * 서버 왕복 전에 UI를 낙관적으로 업데이트.
   */
  const handleLed = async () => {
    if (!selected || ledLoading) return
    const nextState = !ledOn // null → true(켜기 시도)
    setLedLoading(true)
    setLedOn(nextState)
    try {
      await devicesApi.sendCommand(selected.id, nextState ? 'led_on' : 'led_off')
      showToast(`💡 LED ${nextState ? '켰습니다' : '껐습니다'}.`, 'success')
    } catch (err) {
      setLedOn(!nextState) // 실패 시 롤백
      showToast(parseApiError(err, 'LED 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setLedLoading(false)
    }
  }

  /**
   * 팬 전원 토글.
   * 현재 상태를 반전하여 fan_on / fan_off 명령을 ESP32로 전송.
   */
  const handleFan = async () => {
    if (!selected || fanLoading) return
    const nextState = !fanOn
    setFanLoading(true)
    setFanOn(nextState)
    try {
      await devicesApi.sendCommand(selected.id, nextState ? 'fan_on' : 'fan_off')
      showToast(`🌀 팬을 ${nextState ? '켰습니다' : '껐습니다'}.`, 'success')
    } catch (err) {
      setFanOn(!nextState)
      showToast(parseApiError(err, '팬 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setFanLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="h-8 bg-green-100 rounded-xl w-56 animate-pulse" />
        <SensorCardSkeleton />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-12">
      {/* ── 인사 헤더 ── */}
      <div className="pb-8 border-b border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
          안녕하세요, {user?.nickname} 님
        </h1>
        <p className="text-base text-gray-500 mt-2">오늘의 식물 현황을 확인하세요</p>
      </div>

      {/* ── 기기 없음 ── */}
      {devices.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon="📟"
              title="등록된 기기가 없습니다"
              description="ESP32 기기를 등록하면 온도·습도·토양수분 데이터를 실시간으로 볼 수 있습니다"
              action={
                <Link to="/devices/register">
                  <Button size="lg">첫 기기 등록하기</Button>
                </Link>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <>
          {/* ── 기기 선택 탭 (2개 이상일 때) ── */}
          {devices.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {devices.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelected(d)}
                  className={`flex-shrink-0 flex items-center gap-2 text-base font-medium px-5 py-2.5 rounded-xl border-2 transition-all min-h-[44px] ${
                    selected?.id === d.id
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-gray-600 border-green-100 hover:border-green-300'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      d.status === 'ONLINE' ? 'bg-green-300' : 'bg-red-300'
                    }`}
                  />
                  {d.name}
                </button>
              ))}
            </div>
          )}

          {selected && (
            <>
              {/* ── 기기 상태 카드
                  온라인: 연초록 배경 / 오프라인: 연빨강 배경
                  (왼쪽 줄 방식 대신 전체 배경색으로 상태 표현) ── */}
              <div
                className={`rounded-2xl border-2 px-6 py-5 ${
                  selected.status === 'OFFLINE'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-green-50 border-green-200'
                }`}
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h2 className="text-xl font-bold text-gray-900">{selected.name}</h2>
                      <StatusBadge status={selected.status} />
                      {selected.status === 'OFFLINE' && (
                        <span className="text-sm text-red-600 font-medium">
                          기기가 오프라인 상태입니다
                        </span>
                      )}
                    </div>
                    {/* 구역/위치 정보 */}
                    {selected.zone && (
                      <p className="text-base text-gray-600 mb-1">
                        <span className="font-medium">위치:</span> {selected.zone}
                      </p>
                    )}
                    {selected.lastSeenAt && (
                      <p className="text-sm text-gray-400">
                        마지막 접속: {formatDateTime(selected.lastSeenAt)}
                      </p>
                    )}
                  </div>
                  {/* 자동급수 설정 링크 */}
                  <p className="text-xs text-gray-400 flex-shrink-0">
                    자동급수 →{' '}
                    <Link
                      to={`/devices/${selected.id}/settings`}
                      className="text-green-700 font-medium underline underline-offset-2"
                    >
                      기기 설정
                    </Link>
                  </p>
                </div>
              </div>

              {/* ── 센서 카드 그리드 (모바일 2열 / 데스크톱 4열) ── */}
              {latest ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                  {SENSOR_CARDS.map(
                    ({ key, label, unit, valueColor, activeBg, activeBorder, warn }) => {
                      const val = latest[key]
                      const isWarn = typeof val === 'number' && warn(val, settings)
                      const isActive = activeChart === key

                      return (
                        <button
                          key={key}
                          onClick={() => setActiveChart(key)}
                          className={`text-left rounded-xl p-4 md:p-5 border-2 transition-all duration-150 ${
                            isActive
                              ? `${activeBg} ${activeBorder} shadow-md`
                              : 'bg-white/80 border-gray-100 hover:border-green-200 hover:shadow-sm'
                          }`}
                        >
                          {/* 라벨 + 경고 */}
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              {label}
                            </p>
                            {isWarn && (
                              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                주의
                              </span>
                            )}
                          </div>
                          {/* 센서 값 */}
                          <p className={`text-3xl font-bold tracking-tight ${valueColor}`}>
                            {val?.toFixed?.(1) ?? val ?? '—'}
                          </p>
                          <p className="text-sm text-gray-400 mt-0.5">{unit}</p>
                          <p
                            className={`text-xs mt-2 font-medium ${isActive ? valueColor : 'text-gray-300'}`}
                          >
                            {isActive ? '차트 보는 중' : '탭하여 차트 보기'}
                          </p>
                        </button>
                      )
                    },
                  )}
                </div>
              ) : (
                <Card className="w-full">
                  <CardBody className="flex items-center justify-center min-h-[180px]">
                    <EmptyState
                      icon="📡"
                      title="센서 데이터 없음"
                      description="기기가 연결되면 센서 데이터가 자동으로 표시됩니다"
                    />
                  </CardBody>
                </Card>
              )}

              {/* ── 제어 패널
                  물주기·LED·팬을 하나의 카드에 묶어 "제어 영역" 으로 구분.
                  오프라인 상태이면 버튼 전체 비활성화.
              ── */}
              <Card>
                <CardBody>
                  <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                    제어 패널
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {/* 물주기 */}
                    <button
                      onClick={handleWater}
                      disabled={selected.status === 'OFFLINE' || watering}
                      className={`flex flex-col items-center gap-2 py-4 px-3 rounded-xl border-2 transition-all ${
                        selected.status === 'OFFLINE'
                          ? 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                          : watering
                            ? 'border-blue-300 bg-blue-50'
                            : 'border-blue-100 bg-white hover:border-blue-300 hover:bg-blue-50 active:scale-95'
                      }`}
                    >
                      <span className="text-2xl">{watering ? '⏳' : '💧'}</span>
                      <span className="text-xs font-medium text-gray-700">
                        {watering ? '급수 중' : '물주기'}
                      </span>
                    </button>

                    {/* LED 전원 */}
                    <button
                      onClick={handleLed}
                      disabled={selected.status === 'OFFLINE' || ledLoading}
                      className={`flex flex-col items-center gap-2 py-4 px-3 rounded-xl border-2 transition-all ${
                        selected.status === 'OFFLINE'
                          ? 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                          : ledOn
                            ? 'border-amber-300 bg-amber-50'
                            : 'border-gray-200 bg-white hover:border-amber-200 hover:bg-amber-50 active:scale-95'
                      }`}
                    >
                      <span className="text-2xl">{ledOn ? '💡' : '🔦'}</span>
                      <span className="text-xs font-medium text-gray-700">
                        {/* null = 상태 불명, 처음 탭하면 켜는 것으로 시도 */}
                        LED {ledOn ? 'ON' : ledOn === false ? 'OFF' : '—'}
                      </span>
                    </button>

                    {/* 팬 전원 */}
                    <button
                      onClick={handleFan}
                      disabled={selected.status === 'OFFLINE' || fanLoading}
                      className={`flex flex-col items-center gap-2 py-4 px-3 rounded-xl border-2 transition-all ${
                        selected.status === 'OFFLINE'
                          ? 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                          : fanOn
                            ? 'border-green-300 bg-green-50'
                            : 'border-gray-200 bg-white hover:border-green-200 hover:bg-green-50 active:scale-95'
                      }`}
                    >
                      <span className="text-2xl">{fanOn ? '🌀' : '💨'}</span>
                      <span className="text-xs font-medium text-gray-700">
                        팬 {fanOn ? 'ON' : fanOn === false ? 'OFF' : '—'}
                      </span>
                    </button>
                  </div>
                  {selected.status === 'OFFLINE' && (
                    <p className="text-xs text-red-500 text-center mt-3">
                      기기가 오프라인 상태입니다. 기기를 켜면 제어가 활성화됩니다.
                    </p>
                  )}
                </CardBody>
              </Card>

              {/* ── 센서 트렌드 차트 ── */}
              {sensorData.length > 1 && (
                <Card>
                  <CardBody>
                    <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                      <div>
                        <p className="text-base font-bold text-gray-900">
                          {SENSOR_CARDS.find((c) => c.key === activeChart)?.label} 변화
                        </p>
                        <p className="text-sm text-gray-400 mt-0.5">최근 6시간</p>
                      </div>
                      {/* 차트 메트릭 전환 탭 */}
                      <div className="flex gap-1.5 flex-wrap">
                        {SENSOR_CARDS.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => setActiveChart(c.key)}
                            className={`text-sm px-3 py-1.5 rounded-lg transition-colors min-h-[36px] font-medium ${
                              activeChart === c.key
                                ? 'bg-green-100 text-green-800 border border-green-300'
                                : 'text-gray-400 hover:bg-gray-100 border border-transparent'
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {/* 차트 영역 */}
                    <div style={{ height: 240 }}>
                      <SensorChart data={sensorData} metric={activeChart} height={240} />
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
