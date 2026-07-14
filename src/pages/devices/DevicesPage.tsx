import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { Device } from '@/types'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import { formatDateTime } from '@/utils/date'
import { useBreakpoint } from '@/hooks/useBreakpoint'

const GRID_COLUMNS = { mobile: '1fr', tablet: '1fr 1fr', desktop: '1fr 1fr 1fr' } as const

export default function DevicesPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { bp, isTabletUp } = useBreakpoint()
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
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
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
            style={{ fontSize: '20px', fontWeight: 800, color: '#111', letterSpacing: '-0.3px' }}
          >
            디바이스
          </div>
          <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
            {devices.length}개 등록됨 · {devices.filter((d) => d.status === 'ONLINE').length} 온라인
          </div>
        </div>
        <button
          onClick={() => navigate('/devices/register')}
          style={{
            background: '#22C55E',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            padding: '9px 16px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <Icon name="plus" size={16} strokeWidth={2.4} />
          추가
        </button>
      </div>

      {/* 목록 */}
      <div style={{ padding: '4px 16px 24px' }}>
        {loading ? (
          <CardSkeleton />
        ) : devices.length === 0 ? (
          <EmptyState
            icon="device"
            title="등록된 기기가 없습니다"
            description="기기 추가 버튼을 눌러 첫 번째 식물 기기를 등록하세요"
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: GRID_COLUMNS[bp], gap: '10px' }}>
            {devices.map((device) => {
              const isOffline = device.status === 'OFFLINE'
              return (
                <div
                  key={device.id}
                  style={{
                    background: '#fff',
                    borderRadius: '16px',
                    border: `1.5px solid ${isOffline ? '#FEE2E2' : '#E5E7EB'}`,
                    padding: '16px',
                  }}
                >
                  {/* 기기 이름 + 상태 */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '10px',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '15px',
                          fontWeight: 700,
                          color: '#111',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {device.name}
                      </div>
                      {device.zone && (
                        <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
                          {device.zone}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 8px',
                        background: isOffline ? '#FEE2E2' : '#DCFCE7',
                        borderRadius: '10px',
                        flexShrink: 0,
                        marginLeft: '8px',
                      }}
                    >
                      <span
                        style={{
                          width: '5px',
                          height: '5px',
                          borderRadius: '50%',
                          background: isOffline ? '#EF4444' : '#22C55E',
                          display: 'inline-block',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 600,
                          color: isOffline ? '#DC2626' : '#16A34A',
                        }}
                      >
                        {isOffline ? '오프라인' : '온라인'}
                      </span>
                    </div>
                  </div>

                  {/* Device Key + 마지막 접속 */}
                  <div style={{ marginBottom: '12px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#bbb',
                        fontFamily: 'monospace',
                        marginBottom: '2px',
                      }}
                    >
                      {device.deviceKey.slice(0, 12)}•••
                    </div>
                    {device.lastSeenAt && (
                      <div style={{ fontSize: '11px', color: '#999' }}>
                        마지막 접속: {formatDateTime(device.lastSeenAt)}
                      </div>
                    )}
                  </div>

                  {/* 액션 버튼 */}
                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      borderTop: '1px solid #F3F4F6',
                      paddingTop: '12px',
                    }}
                  >
                    <button
                      onClick={() => navigate(`/devices/${device.id}/settings`)}
                      style={{
                        flex: 1,
                        background: '#F3F4F6',
                        color: '#444',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '9px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                      }}
                    >
                      <Icon name="gear" size={14} />
                      설정
                    </button>
                    <button
                      onClick={() => handleDelete(device.id, device.name)}
                      style={{
                        flex: 1,
                        background: '#FEF2F2',
                        color: '#DC2626',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '9px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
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
