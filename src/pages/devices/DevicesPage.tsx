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
 * 로그인한 사용자의 등록 기기를 카드 리스트로 표시.
 * 오프라인 기기는 danger(빨강) 좌측 테두리로 시각적으로 구분.
 */
export default function DevicesPage() {
  const { showToast } = useToast()
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)

  // 컴포넌트 마운트 시 기기 목록 불러오기
  useEffect(() => {
    devicesApi
      .list()
      .then((res) => setDevices(res.data.data ?? []))
      .finally(() => setLoading(false))
  }, [])

  /**
   * 기기 삭제 처리.
   * confirm 확인 후 API 호출하고, 성공 시 로컬 state에서도 제거 (화면 즉시 반영).
   */
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`'${name}' 기기를 삭제하시겠습니까?`)) return
    try {
      await devicesApi.delete(id)
      // 성공 시 화면에서 즉시 제거 (목록 재조회 없이)
      setDevices((prev) => prev.filter((d) => d.id !== id))
      showToast('기기가 삭제됐습니다.', 'success')
    } catch {
      showToast('기기 삭제에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 페이지 헤더 — 제목과 우측 추가 버튼 */}
      <PageHeader
        title="내 기기"
        action={
          <Link to="/devices/register">
            <Button size="sm">+ 기기 추가</Button>
          </Link>
        }
      />

      {/* 로딩 중: 스켈레톤 2개 */}
      {loading ? (
        <div className="flex flex-col gap-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : devices.length === 0 ? (
        /* 기기 없음: 빈 상태 안내 */
        <Card>
          <CardBody>
            <EmptyState
              icon="📟"
              title="등록된 기기가 없습니다"
              description="기기 추가 버튼을 눌러 첫 번째 기기를 등록해보세요"
            />
          </CardBody>
        </Card>
      ) : (
        /* 기기 카드 목록 */
        devices.map((device) => (
          <Card
            key={device.id}
            // 오프라인 기기는 danger 테두리로 눈에 띄게 표시
            accent={device.status === 'OFFLINE' ? 'danger' : undefined}
          >
            <CardBody>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-900 truncate">{device.name}</p>
                    <StatusBadge status={device.status} />
                  </div>
                  {/* 설치 구역 (선택값, 없으면 숨김) */}
                  {device.zone && <p className="text-xs text-slate-400">📍 {device.zone}</p>}
                  {/* 보안을 위해 device key는 앞 12자만 표시 */}
                  <p className="text-xs text-slate-300 font-mono mt-1">
                    {device.deviceKey.slice(0, 12)}...
                  </p>
                  {device.lastSeenAt && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      마지막 접속: {formatDateTime(device.lastSeenAt)}
                    </p>
                  )}
                </div>

                {/* 설정 / 삭제 버튼 */}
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
