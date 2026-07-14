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
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { DEFAULT_THRESHOLDS } from '@/utils/alerts'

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
  const color = status === 'OFFLINE' ? '#EF4444' : warn ? '#F59E0B' : '#22C55E'
  return (
    <span
      style={{
        display: 'inline-block',
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: color,
        flexShrink: 0,
      }}
    />
  )
}

function DeviceInitial({ name, status }: { name: string; status: 'ONLINE' | 'OFFLINE' }) {
  const char = name.charAt(0)
  const bg = status === 'OFFLINE' ? '#FEE2E2' : '#DCFCE7'
  const color = status === 'OFFLINE' ? '#DC2626' : '#16A34A'
  return (
    <div
      style={{
        width: '40px',
        height: '40px',
        borderRadius: '12px',
        background: bg,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '15px',
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {char}
    </div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { isTabletUp } = useBreakpoint()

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

  const statusLabel = envStatus(latest, settings)
  const isOffline = selected?.status === 'OFFLINE'
  const badgeColor =
    statusLabel === '최적 환경' ? 'rgba(255,255,255,0.25)' : 'rgba(251,191,36,0.35)'

  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* ── 헤더 ── */}
      <div
        style={{
          padding: isTabletUp ? '28px 24px 12px' : '56px 24px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div
            style={{ fontSize: '22px', fontWeight: 800, color: '#111', letterSpacing: '-0.3px' }}
          >
            {isTabletUp ? '안녕하세요' : 'Nook'}
          </div>
          {devices.length > 0 && (
            <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
              {devices.length}개 디바이스 · {devices.filter((d) => d.status === 'ONLINE').length}{' '}
              온라인
            </div>
          )}
        </div>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: '#22C55E',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: '14px',
            fontWeight: 700,
          }}
        >
          {user?.nickname?.charAt(0).toUpperCase() ?? 'N'}
        </div>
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
            <Link to="/devices/register">
              <Button size="lg">첫 식물 등록하기</Button>
            </Link>
          }
        />
      ) : (
        <div
          style={
            isTabletUp
              ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '0 16px' }
              : undefined
          }
        >
          {/* ── Hero 카드 ── */}
          {selected && (
            <div style={{ padding: isTabletUp ? 0 : '0 16px 12px' }}>
              <div
                style={{
                  background: isOffline
                    ? 'linear-gradient(135deg, #9CA3AF, #6B7280)'
                    : 'linear-gradient(135deg, #22C55E, #15803D)',
                  borderRadius: '20px',
                  padding: '20px',
                  color: '#fff',
                }}
              >
                {/* 상단: 기기명 + 상태 뱃지 */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '14px',
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 500, opacity: 0.85 }}>
                    {selected.zone ? `${selected.zone} · ` : ''}
                    {selected.name}
                  </div>
                  {statusLabel && (
                    <div
                      style={{
                        fontSize: '11px',
                        background: badgeColor,
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontWeight: 500,
                      }}
                    >
                      {isOffline ? '오프라인' : statusLabel}
                    </div>
                  )}
                </div>

                {/* 큰 온도 */}
                <div
                  style={{
                    fontSize: '52px',
                    fontWeight: 800,
                    letterSpacing: '-2px',
                    lineHeight: 1,
                    marginBottom: '18px',
                    fontFeatureSettings: "'tnum'",
                  }}
                >
                  {latest?.temperature != null ? `${latest.temperature.toFixed(1)}°` : '--°'}
                </div>

                {/* 4개 미니 센서 */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr 1fr',
                    gap: '8px',
                    marginBottom: '16px',
                  }}
                >
                  {[
                    { label: '습도', value: latest?.humidity, unit: '%' },
                    { label: '토양', value: latest?.soilMoisture, unit: '%' },
                    { label: '조도 lx', value: latest?.light, unit: '' },
                    { label: 'CO₂', value: latest?.co2, unit: '' },
                  ].map(({ label, value, unit }) => (
                    <div
                      key={label}
                      style={{
                        background: 'rgba(255,255,255,0.15)',
                        borderRadius: '10px',
                        padding: '8px',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '15px',
                          fontWeight: 700,
                          fontFeatureSettings: "'tnum'",
                        }}
                      >
                        {value != null ? `${Math.round(value)}${unit}` : '--'}
                      </div>
                      <div style={{ fontSize: '9px', opacity: 0.7, marginTop: '2px' }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* 퀵 액션 */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={handleWater}
                    disabled={isOffline || watering}
                    style={{
                      flex: 1,
                      background: isOffline || watering ? 'rgba(255,255,255,0.15)' : '#fff',
                      color: isOffline || watering ? 'rgba(255,255,255,0.5)' : '#16A34A',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '12px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: isOffline || watering ? 'not-allowed' : 'pointer',
                      fontFamily: 'inherit',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    <Icon name="droplet" size={16} strokeWidth={2} />
                    {watering ? '급수 중...' : '급수 시작'}
                  </button>
                  <button
                    onClick={() => navigate(`/home/${selected.id}`)}
                    style={{
                      flex: 1,
                      background: 'rgba(255,255,255,0.15)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '12px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    상세 보기
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── 전체 디바이스 목록 ── */}
          <div style={{ padding: isTabletUp ? '4px 0 0' : '4px 16px 0' }}>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: '#111',
                marginBottom: '10px',
                paddingLeft: '2px',
              }}
            >
              전체 디바이스
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {devices.map((device) => {
                const isSelected = selected?.id === device.id
                const borderColor =
                  device.status === 'OFFLINE' ? '#FEE2E2' : isSelected ? '#BBF7D0' : '#E5E7EB'
                return (
                  <button
                    key={device.id}
                    onClick={() => setSelected(device)}
                    style={{
                      background: '#fff',
                      borderRadius: '14px',
                      border: `1.5px solid ${borderColor}`,
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <DeviceInitial name={device.name} status={device.status} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#111',
                          marginBottom: '2px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {device.name}
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: device.status === 'OFFLINE' ? '#EF4444' : '#999',
                        }}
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
