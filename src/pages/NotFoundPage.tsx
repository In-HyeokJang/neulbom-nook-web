import { useNavigate } from 'react-router-dom'
import Icon from '@/components/ui/Icon'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div
      style={{
        minHeight: '100dvh',
        width: '100%',
        maxWidth: '480px',
        margin: '0 auto',
        background: '#F8F9FA',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '22px',
          background: '#F0FDF4',
          color: '#22C55E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="leaf" size={36} strokeWidth={1.7} />
      </div>
      <div>
        <div style={{ fontSize: '20px', fontWeight: 800, color: '#111', marginBottom: '6px' }}>
          페이지를 찾을 수 없어요
        </div>
        <div style={{ fontSize: '14px', color: '#999', lineHeight: 1.6 }}>
          주소가 잘못됐거나 삭제된 페이지입니다
        </div>
      </div>
      <button
        onClick={() => navigate('/home', { replace: true })}
        style={{
          marginTop: '8px',
          padding: '14px 32px',
          background: '#22C55E',
          color: '#fff',
          border: 'none',
          borderRadius: '12px',
          fontSize: '14px',
          fontWeight: 700,
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        홈으로 이동
      </button>
    </div>
  )
}
