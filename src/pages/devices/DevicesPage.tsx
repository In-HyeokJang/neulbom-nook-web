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
 * 모바일: 단일 열 카드 / 데스크톱(md): 2열 카드 그리드.
 * 오프라인 기기는 danger 좌측 테두리로 시각 구분.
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

  /** 기기 삭제 — confirm 확인 후 API 호출 및 로컬 상태 즉시 반영 */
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title="기기 관리"
        subtitle={`등록된 기기 ${devices.length}개`}
        action={
          <Link to="/devices/register">
            <Button size="sm">+ 기기 추가</Button>
          </Link>
        }
      />

      {loading ? (
        // 로딩: 2열 스켈레톤
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            />
          </CardBody>
        </Card>
      ) : (
        // 기기 카드 — 모바일: 1열, 데스크톱: 2열
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {devices.map((device) => (
            <Card key={device.id} accent={device.status === 'OFFLINE' ? 'danger' : undefined}>
              <CardBody>
                <div className="flex items-start justify-between gap-4">
                  {/* 기기 정보 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <p className="font-semibold text-slate-900 truncate">{device.name}</p>
                      <StatusBadge status={device.status} />
                    </div>
                    {device.zone && <p className="text-sm text-slate-400 mb-1">📍 {device.zone}</p>}
                    {/* 보안: device key 앞 12자만 표시 */}
                    <p className="text-xs text-slate-300 font-mono">
                      {device.deviceKey.slice(0, 12)}•••
                    </p>
                    {device.lastSeenAt && (
                      <p className="text-xs text-slate-400 mt-1">
                        마지막 접속 {formatDateTime(device.lastSeenAt)}
                      </p>
                    )}
                  </div>

                  {/* 액션 버튼 */}
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <Link to={`/devices/${device.id}/settings`}>
                      <Button variant="secondary" size="sm" className="w-full">
                        설정
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(device.id, device.name)}
                      className="text-red-500 hover:bg-red-50 w-full"
                    >
                      삭제
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
