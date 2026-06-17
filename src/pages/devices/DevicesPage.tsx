import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { devicesApi } from '../../api/devices'
import type { Device } from '../../types'
import { Card } from '../../components/ui/Card'
import { StatusBadge } from '../../components/ui/StatusBadge'

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    devicesApi.list().then((res) => {
      setDevices(res.data.data ?? [])
    }).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('기기를 삭제하시겠습니까?')) return
    await devicesApi.delete(id)
    setDevices((prev) => prev.filter((d) => d.id !== id))
  }

  if (loading) {
    return <div className="text-center text-[#8BA895] py-12">불러오는 중...</div>
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-white">내 기기</h2>
        <Link
          to="/devices/register"
          className="bg-[#4ADE80] text-[#0B1510] font-bold text-sm px-4 py-2 rounded-lg"
        >
          + 기기 추가
        </Link>
      </div>

      {devices.length === 0 ? (
        <Card>
          <div className="text-center py-8">
            <div className="text-4xl mb-3">📟</div>
            <p className="text-[#8BA895] text-sm">등록된 기기가 없습니다</p>
          </div>
        </Card>
      ) : (
        devices.map((device) => (
          <Card key={device.id}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-white">{device.name}</h3>
                  <StatusBadge status={device.status} />
                </div>
                {device.zone && (
                  <p className="text-xs text-[#8BA895]">📍 {device.zone}</p>
                )}
                <p className="text-xs text-[#8BA895] font-mono mt-1">
                  {device.deviceKey.slice(0, 8)}...
                </p>
                {device.lastSeenAt && (
                  <p className="text-xs text-[#8BA895] mt-0.5">
                    마지막 접속: {new Date(device.lastSeenAt).toLocaleString('ko-KR')}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-2 ml-4">
                <Link
                  to={`/devices/${device.id}/settings`}
                  className="text-xs text-[#8BA895] hover:text-[#E2EBE4] border border-[#243B2E] rounded px-2 py-1 text-center"
                >
                  설정
                </Link>
                <button
                  onClick={() => handleDelete(device.id)}
                  className="text-xs text-[#F87171]/70 hover:text-[#F87171] border border-[#243B2E] rounded px-2 py-1"
                >
                  삭제
                </button>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  )
}
