import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { Device } from '@/types'
import { Card, CardBody } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import Button from '@/components/ui/Button'
import PageHeader from '@/components/ui/PageHeader'
import EmptyState from '@/components/ui/EmptyState'
import { formatDateTime } from '@/utils/date'

/**
 * 기기 목록 페이지.
 * 모바일: 1열 카드 / 데스크톱: 2열 카드 그리드.
 * 오프라인 기기는 빨간 왼쪽 테두리로 구분.
 */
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

  /** 기기 삭제 — confirm 후 API 호출, 로컬 상태 즉시 반영 */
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
    <div className="flex flex-col">
      <PageHeader
        title="기기 관리"
        subtitle={`등록된 기기 ${devices.length}개`}
        action={
          <Link to="/devices/register">
            <Button size="md">+ 기기 추가</Button>
          </Link>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : devices.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon="📟"
              title="등록된 기기가 없습니다"
              description="기기 추가 버튼을 눌러 첫 번째 ESP32 기기를 등록하세요"
              action={
                <Link to="/devices/register">
                  <Button size="lg">+ 기기 추가</Button>
                </Link>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {devices.map((device) => (
            <div
              key={device.id}
              className={`rounded-2xl border-2 p-5 flex flex-col gap-4 ${
                device.status === 'OFFLINE'
                  ? 'bg-red-50 border-red-200'
                  : 'bg-white border-green-100 shadow-[0_2px_8px_rgba(22,163,74,0.07)]'
              }`}
            >
              {/* 기기 이름 + 상태 */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap mb-1">
                    <p className="text-xl font-bold text-gray-900 truncate">{device.name}</p>
                    <StatusBadge status={device.status} />
                  </div>
                  {device.zone && (
                    <p className="text-base text-gray-500">
                      <span className="font-medium">위치:</span> {device.zone}
                    </p>
                  )}
                </div>
              </div>

              {/* 기기 키 + 마지막 접속 */}
              <div>
                <p className="text-sm text-gray-300 font-mono mb-1">
                  {device.deviceKey.slice(0, 12)}•••
                </p>
                {device.lastSeenAt && (
                  <p className="text-sm text-gray-400">
                    마지막 접속: {formatDateTime(device.lastSeenAt)}
                  </p>
                )}
                {device.status === 'OFFLINE' && (
                  <p className="text-sm text-red-500 font-medium mt-1">⚠️ 오프라인</p>
                )}
              </div>

              {/* 액션 버튼 */}
              <div className="flex gap-2 pt-1 border-t border-green-50">
                <Link to={`/devices/${device.id}/settings`} className="flex-1">
                  <Button variant="secondary" size="sm" className="w-full">
                    ⚙️ 설정
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(device.id, device.name)}
                  className="text-red-500 hover:bg-red-50 flex-1"
                >
                  삭제
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
