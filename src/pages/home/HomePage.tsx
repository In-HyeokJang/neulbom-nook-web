import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { devicesApi } from '@/api/devices'
import type { Device, DeviceSettings, SensorDataPoint } from '@/types'
import { useToast } from '@/components/ui/Toast'
import { parseApiError } from '@/utils/apiError'
import { HeroCardSkeleton, DeviceListSkeleton } from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import { Link } from 'react-router-dom'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { DEFAULT_THRESHOLDS } from '@/utils/alerts'
import { manualWaterDurationSec, isSoilAlreadyWet } from '@/utils/watering'
import HomeChart from './HomeChart'
import s from './HomePage.module.css'

/** 사용자가 임계값을 아직 설정하지 않았어도 권장 기본값으로 상태를 판단한다 (초보 사용자 대응) */
function envStatus(latest: SensorDataPoint | null, settings: DeviceSettings | null) {
  if (!latest) return null
  const temperatureMax = settings?.temperatureMax ?? DEFAULT_THRESHOLDS.temperatureMax
  const temperatureMin = settings?.temperatureMin ?? DEFAULT_THRESHOLDS.temperatureMin
  const humidityMin = settings?.humidityMin ?? DEFAULT_THRESHOLDS.humidityMin
  const soilMoistureMin = settings?.soilMoistureMin ?? DEFAULT_THRESHOLDS.soilMoistureMin

  const warns: string[] = []
  if ((latest.temperature ?? 0) > temperatureMax) warns.push('온도 높음')
  if ((latest.temperature ?? 99) < temperatureMin) warns.push('온도 낮음')
  if ((latest.humidity ?? 99) < humidityMin) warns.push('습도 낮음')
  if ((latest.soilMoisture ?? 99) < soilMoistureMin) warns.push('토양수분 낮음')
  return warns.length > 0 ? warns[0] : '최적 환경'
}

function StatusDot({ status, warn = false }: { status: 'ONLINE' | 'OFFLINE'; warn?: boolean }) {
  const variant = status === 'OFFLINE' ? s.offline : warn ? s.warn : ''
  return <span className={`${s.statusDot} ${variant}`} />
}

function DeviceInitial({ name, status }: { name: string; status: 'ONLINE' | 'OFFLINE' }) {
  return (
    <div className={`${s.initial} ${status === 'OFFLINE' ? s.offline : ''}`}>{name.charAt(0)}</div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState<Device | null>(null)
  const [latest, setLatest] = useState<SensorDataPoint | null>(null)
  const [settings, setSettings] = useState<DeviceSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)

  const latestTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    devicesApi
      .list()
      .then((res) => {
        const list = res.data.data ?? []
        setDevices(list)
        const online = list.find((d) => d.status === 'ONLINE') ?? list[0] ?? null
        setSelected(online)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (latestTimerRef.current) clearInterval(latestTimerRef.current)
    if (!selected) return

    const fetchLatest = () =>
      devicesApi
        .getLatestSensor(selected.id)
        .then((r) => setLatest(r.data.data ?? null))
        .catch(() => {})

    const fetchSettings = () =>
      devicesApi
        .getSettings(selected.id)
        .then((r) => setSettings(r.data.data ?? null))
        .catch(() => {})

    Promise.allSettled([fetchLatest(), fetchSettings()])
    latestTimerRef.current = setInterval(fetchLatest, 30_000)

    return () => {
      if (latestTimerRef.current) clearInterval(latestTimerRef.current)
    }
  }, [selected])

  // 설정의 급수 지속 시간을 그대로 쓴다(예전엔 5초 고정이라 설정을 바꿔도 반영되지 않았다).
  const waterSec = manualWaterDurationSec(settings?.waterDurationSec)

  const handleWater = async () => {
    if (!selected || watering) return
    // 젖은 흙에 또 주려 할 때만 한 번 되묻는다. 막지는 않는다 — 판단은 사람이 한다.
    if (
      isSoilAlreadyWet(latest?.soilMoisture) &&
      !window.confirm(
        `흙이 이미 충분히 젖어 있어요 (토양 ${Math.round(latest!.soilMoisture!)}%).\n그래도 물을 주시겠어요?`,
      )
    ) {
      return
    }
    setWatering(true)
    try {
      await devicesApi.sendCommand(selected.id, 'water', waterSec)
      // 200은 "MQTT로 보냈다"까지만 뜻한다. 기기가 실행했는지는 아직 알 수 없으므로
      // 확정형("물을 줬습니다")으로 쓰지 않는다.
      showToast('명령을 보냈습니다. 기기가 실행하면 토양 수분이 올라갑니다.', 'success')
    } catch (err) {
      showToast(parseApiError(err, '물주기 명령 전송에 실패했습니다.'), 'error')
    } finally {
      setTimeout(() => setWatering(false), waterSec * 1000)
    }
  }

  const statusLabel = envStatus(latest, settings)
  const isOffline = selected?.status === 'OFFLINE'

  return (
    <div className={s.page}>
      {/* ── 헤더 ── */}
      <div className={s.header}>
        <div>
          <div className={s.greeting}>
            {/* 모바일=Nook / 태블릿+=안녕하세요 (표시 전환은 CSS) */}
            <span className={s.greetMobile}>Nook</span>
            <span className={s.greetDesktop}>안녕하세요</span>
          </div>
          {devices.length > 0 && (
            <div className={s.subtitle}>
              {devices.length}개 디바이스 · {devices.filter((d) => d.status === 'ONLINE').length}{' '}
              온라인
            </div>
          )}
        </div>
        <div className={s.avatar}>{user?.nickname?.charAt(0).toUpperCase() ?? 'N'}</div>
      </div>

      {loading ? (
        <>
          <HeroCardSkeleton />
          <DeviceListSkeleton />
        </>
      ) : devices.length === 0 ? (
        <EmptyState
          icon="leaf"
          title="등록된 식물이 없습니다"
          description="기기를 등록하면 식물 상태를 실시간으로 확인할 수 있습니다"
          action={
            <Link to="/devices/claim">
              <Button size="lg">첫 식물 등록하기</Button>
            </Link>
          }
        />
      ) : (
        <div className={s.body}>
          {/* ── 선택된 기기의 상세 ──
              모바일: 상단 / 데스크톱: 우측 메인 컬럼 (배치 전환은 CSS 그리드) */}
          {selected && (
            <div className={s.detail}>
              <div className={`${s.hero} ${isOffline ? s.offline : ''}`}>
                {/* 상단: 기기명 + 상태 뱃지 */}
                <div className={s.heroTop}>
                  <div className={s.heroName}>
                    {selected.zone ? `${selected.zone} · ` : ''}
                    {selected.name}
                  </div>
                  {statusLabel && (
                    <div className={`${s.heroBadge} ${statusLabel !== '최적 환경' ? s.warn : ''}`}>
                      {isOffline ? '오프라인' : statusLabel}
                    </div>
                  )}
                </div>

                {/* 큰 온도 */}
                <div className={s.heroTemp}>
                  {latest?.temperature != null ? `${latest.temperature.toFixed(1)}°` : '--°'}
                </div>

                {/* 4개 미니 센서 */}
                <div className={s.sensorGrid}>
                  {[
                    { label: '습도', value: latest?.humidity, unit: '%' },
                    { label: '토양', value: latest?.soilMoisture, unit: '%' },
                    { label: '조도 lx', value: latest?.light, unit: '' },
                    { label: 'CO₂', value: latest?.co2, unit: '' },
                  ].map(({ label, value, unit }) => (
                    <div key={label} className={s.sensorCell}>
                      <div className={s.sensorValue}>
                        {value != null ? `${Math.round(value)}${unit}` : '--'}
                      </div>
                      <div className={s.sensorLabel}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* 퀵 액션 */}
                <div className={s.heroActions}>
                  <button
                    onClick={handleWater}
                    disabled={isOffline || watering}
                    className={s.waterBtn}
                  >
                    <Icon name="droplet" size={16} strokeWidth={2} />
                    {watering ? '급수 중...' : `${waterSec}초 급수`}
                  </button>
                  <button onClick={() => navigate(`/home/${selected.id}`)} className={s.detailBtn}>
                    상세 보기
                  </button>
                </div>
              </div>

              {/* 24시간 추이 — 데스크톱에서만 표시된다(CSS). 모바일에서는 렌더는 되지만
                  display:none이라 IntersectionObserver가 안 잡혀 API 호출도 나가지 않는다. */}
              <HomeChart deviceId={selected.id} deviceName={selected.name} />
            </div>
          )}

          {/* ── 전체 디바이스 목록 ── */}
          <div className={s.listWrap}>
            <div className={s.listTitle}>전체 디바이스</div>
            <div className={s.list}>
              {devices.map((device) => {
                const isSelected = selected?.id === device.id
                const variant =
                  device.status === 'OFFLINE' ? s.cardOffline : isSelected ? s.selected : ''
                return (
                  <button
                    key={device.id}
                    onClick={() => setSelected(device)}
                    className={`${s.deviceCard} ${variant}`}
                  >
                    <DeviceInitial name={device.name} status={device.status} />
                    <div className={s.deviceBody}>
                      <div className={s.deviceName}>{device.name}</div>
                      <div
                        className={`${s.deviceMeta} ${device.status === 'OFFLINE' ? s.metaOffline : ''}`}
                      >
                        {device.status === 'OFFLINE' ? '오프라인' : (device.zone ?? '구역 미설정')}
                      </div>
                    </div>
                    <StatusDot status={device.status} />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
