import { useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div
      style={{
        minHeight: '100dvh',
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
      <div style={{ fontSize: '64px' }}>🌿</div>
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
