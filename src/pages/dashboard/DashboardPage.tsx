import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../stores/authStore'
import { devicesApi } from '../../api/devices'
import type { Device, SensorDataPoint } from '../../types'
import { Card, CardTitle } from '../../components/ui/Card'
import { StatusBadge } from '../../components/ui/StatusBadge'
import SensorChart from '../../components/charts/SensorChart'

export default function DashboardPage() {
  const { user } = useAuth()
  const [devices, setDevices] = useState<Device[]>([])
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [sensorData, setSensorData] = useState<SensorDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [watering, setWatering] = useState(false)

  useEffect(() => {
    devicesApi.list().then((res) => {
      const list = res.data.data ?? []
      setDevices(list)
      if (list.length > 0) setSelectedDevice(list[0])
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedDevice) return
    const to = new Date().toISOString()
    const from = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
    devicesApi.getSensorData(selectedDevice.id, from, to).then((res) => {
      setSensorData((res.data.data ?? []).reverse())
    })
  }, [selectedDevice])

  const latest = sensorData[sensorData.length - 1]

  const handleWater = async () => {
    if (!selectedDevice || watering) return
    setWatering(true)
    try {
      await devicesApi.sendCommand(selectedDevice.id, 'water', 5)
    } finally {
      setTimeout(() => setWatering(false), 5000)
    }
  }

  if (loading) {
    return <div className="text-center text-[#8BA895] py-12">불러오는 중...</div>
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 인사 */}
      <div>
        <h2 className="text-xl font-black text-white">
          안녕하세요, {user?.nickname} 님 👋
        </h2>
        <p className="text-sm text-[#8BA895] mt-0.5">오늘 식물들은 잘 지내고 있나요?</p>
      </div>

      {devices.length === 0 ? (
        <Card>
          <div className="text-center py-8">
            <div className="text-4xl mb-3">📟</div>
            <p className="text-[#8BA895] text-sm mb-4">등록된 기기가 없습니다</p>
            <Link
              to="/devices/register"
              className="inline-block bg-[#4ADE80] text-[#0B1510] font-bold text-sm px-4 py-2 rounded-lg"
            >
              첫 기기 등록하기
            </Link>
          </div>
        </Card>
      ) : (
        <>
          {/* 기기 선택 탭 */}
          {devices.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {devices.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDevice(d)}
                  className={`flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                    selectedDevice?.id === d.id
                      ? 'bg-[#4ADE80]/10 border-[#4ADE80] text-[#4ADE80]'
                      : 'border-[#243B2E] text-[#8BA895]'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          )}

          {selectedDevice && (
            <>
              {/* 기기 상태 카드 */}
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <CardTitle>{selectedDevice.name}</CardTitle>
                    {selectedDevice.zone && (
                      <p className="text-xs text-[#8BA895]">{selectedDevice.zone}</p>
                    )}
                  </div>
                  <StatusBadge status={selectedDevice.status} />
                </div>

                {/* 현재 센서값 */}
                {latest ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: '온도', value: latest.temperature?.toFixed(1), unit: '°C', color: '#F87171' },
                      { label: '습도', value: latest.humidity?.toFixed(1), unit: '%', color: '#60A5FA' },
                      { label: '토양 수분', value: latest.soilMoisture?.toFixed(1), unit: '%', color: '#4ADE80' },
                      { label: '조도', value: latest.light?.toString(), unit: 'lux', color: '#FBBF24' },
                    ].map((item) => (
                      <div key={item.label} className="bg-[#1A2B21] rounded-lg p-3">
                        <p className="text-xs text-[#8BA895] mb-1">{item.label}</p>
                        <p className="font-bold" style={{ color: item.color }}>
                          {item.value ?? '—'} <span className="text-xs font-normal text-[#8BA895]">{item.unit}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#8BA895] text-center py-4">센서 데이터 없음</p>
                )}

                {/* 물주기 버튼 */}
                <button
                  onClick={handleWater}
                  disabled={watering || selectedDevice.status === 'OFFLINE'}
                  className="w-full mt-3 bg-[#60A5FA]/10 hover:bg-[#60A5FA]/20 border border-[#60A5FA]/30 text-[#60A5FA] font-semibold text-sm rounded-lg py-2.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {watering ? '💧 물 주는 중...' : '💧 지금 물주기'}
                </button>
              </Card>

              {/* 센서 차트 */}
              {sensorData.length > 0 && (
                <Card>
                  <CardTitle>최근 6시간 — 토양 수분</CardTitle>
                  <SensorChart data={sensorData} metric="soilMoisture" />
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
