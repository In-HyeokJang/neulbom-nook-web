import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { Device } from '@/types'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import { formatDateTime } from '@/utils/date'
import s from './DevicesPage.module.css'

export default function DevicesPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    devicesApi
      .list()
      .then((r) => setDevices(r.data.data ?? []))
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
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <div>
          <div className={s.title}>디바이스</div>
          <div className={s.subtitle}>
            {devices.length}개 등록됨 · {devices.filter((d) => d.status === 'ONLINE').length} 온라인
          </div>
        </div>
        <button onClick={() => navigate('/devices/claim')} className={s.addBtn}>
          <Icon name="plus" size={16} strokeWidth={2.4} />
          추가
        </button>
      </div>

      {/* 목록 */}
      <div className={s.listWrap}>
        {loading ? (
          <CardSkeleton />
        ) : devices.length === 0 ? (
          <EmptyState
            icon="device"
            title="등록된 기기가 없습니다"
            description="기기 추가 버튼을 눌러 첫 번째 식물 기기를 등록하세요"
          />
        ) : (
          <div className={s.grid}>
            {devices.map((device) => {
              const isOffline = device.status === 'OFFLINE'
              return (
                <div key={device.id} className={`${s.card} ${isOffline ? s.offline : ''}`}>
                  {/* 기기 이름 + 상태 */}
                  <div className={s.cardHead}>
                    <div className={s.cardInfo}>
                      <div className={s.name}>{device.name}</div>
                      {device.zone && <div className={s.zone}>{device.zone}</div>}
                    </div>
                    <div className={`${s.statusPill} ${isOffline ? s.offline : ''}`}>
                      <span className={s.statusDot} />
                      <span className={s.statusText}>{isOffline ? '오프라인' : '온라인'}</span>
                    </div>
                  </div>

                  {/* 마지막 접속.
                      예전에는 여기 마스킹한 device key 도 같이 찍었는데, 서버가 조회
                      응답에서 그 필드를 뺐다(API-4). 애초에 이 화면에서 쓸 일이 없는
                      값이었다 — 기기 식별은 이름과 구역으로 한다. */}
                  {device.lastSeenAt && (
                    <div className={s.keyBlock}>
                      <div className={s.lastSeen}>
                        마지막 접속: {formatDateTime(device.lastSeenAt)}
                      </div>
                    </div>
                  )}

                  {/* 액션 버튼 */}
                  <div className={s.actions}>
                    <button
                      onClick={() => navigate(`/devices/${device.id}/settings`)}
                      className={s.settingsBtn}
                    >
                      <Icon name="gear" size={14} />
                      설정
                    </button>
                    <button
                      onClick={() => handleDelete(device.id, device.name)}
                      className={s.deleteBtn}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
