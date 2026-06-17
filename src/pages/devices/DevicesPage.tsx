import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { Device } from '@/types'
import { Card, CardBody } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import Button from '@/components/ui/Button'
import { formatDateTime } from '@/utils/date'

export default function DevicesPage() {
  const { showToast } = useToast()
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    devicesApi
      .list()
      .then((res) => setDevices(res.data.data ?? []))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`'${name}' 기기를 삭제하시겠습니까?`)) return
    try {
      await devicesApi.delete(id)
      setDevices((prev) => prev.filter((d) => d.id !== id))
      showToast('기기가 삭제됐습니다.', 'success')
    } catch {
      showToast('기기 삭제에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">내 기기</h1>
        <Link to="/devices/register">
          <Button size="sm">+ 기기 추가</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : devices.length === 0 ? (
        <Card>
          <CardBody className="text-center py-10">
            <p className="text-3xl mb-3">📟</p>
            <p className="text-slate-500 text-sm">등록된 기기가 없습니다</p>
          </CardBody>
        </Card>
      ) : (
        devices.map((device) => (
          <Card key={device.id} accent={device.status === 'OFFLINE' ? 'danger' : undefined}>
            <CardBody>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-900 truncate">{device.name}</p>
                    <StatusBadge status={device.status} />
                  </div>
                  {device.zone && <p className="text-xs text-slate-400">📍 {device.zone}</p>}
                  <p className="text-xs text-slate-300 font-mono mt-1">
                    {device.deviceKey.slice(0, 12)}...
                  </p>
                  {device.lastSeenAt && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      마지막 접속: {formatDateTime(device.lastSeenAt)}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 ml-4 flex-shrink-0">
                  <Link to={`/devices/${device.id}/settings`}>
                    <Button variant="secondary" size="sm">
                      설정
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(device.id, device.name)}
                    className="text-red-500 hover:bg-red-50"
                  >
                    삭제
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        ))
      )}
    </div>
  )
}
