import { useState, type FormEvent } from 'react'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/utils/date'
import Icon from '@/components/ui/Icon'
import { useBreakpoint } from '@/hooks/useBreakpoint'

export default function SettingsPage() {
  const { isTabletUp } = useBreakpoint()
  const { user, refreshUser, logout } = useAuth()
  const { showToast } = useToast()
  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await authApi.updateMe(nickname)
      await refreshUser()
      showToast('프로필이 저장됐습니다.', 'success')
    } catch {
      showToast('저장에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: '100%',
    background: '#F8F9FA',
    border: '1.5px solid #E5E7EB',
    borderRadius: '10px',
    padding: '12px 14px',
    fontSize: '14px',
    color: '#111',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box' as const,
  }

  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
      <div style={{ padding: isTabletUp ? '28px 24px 12px' : '56px 24px 12px' }}>
        <div style={{ fontSize: '20px', fontWeight: 800, color: '#111', letterSpacing: '-0.3px' }}>
          설정
        </div>
        <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>계정 및 프로필 관리</div>
      </div>

      <div
        style={{
          padding: '4px 16px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          maxWidth: isTabletUp ? '480px' : undefined,
        }}
      >
        {/* 프로필 카드 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #22C55E, #15803D)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: '20px',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {user?.nickname?.charAt(0).toUpperCase() ?? 'N'}
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#111' }}>
                {user?.nickname}
              </div>
              <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>{user?.email}</div>
            </div>
          </div>
        </div>

        {/* 계정 정보 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '4px 0' }}>
          {[
            { label: '이메일', value: user?.email ?? '' },
            { label: '가입일', value: user ? formatDate(user.createdAt) : '' },
          ].map(({ label, value }, idx, arr) => (
            <div
              key={label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: idx < arr.length - 1 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <span style={{ fontSize: '13px', color: '#999' }}>{label}</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#111' }}>{value}</span>
            </div>
          ))}
        </div>

        {/* 프로필 수정 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#111', marginBottom: '14px' }}>
            프로필 수정
          </div>
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#555' }}>닉네임</label>
              <input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                minLength={2}
                maxLength={20}
                style={inputStyle}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#bbb' }}>앱에서 표시되는 이름 (2~20자)</span>
              <button
                type="submit"
                disabled={saving}
                style={{
                  background: saving ? '#E5E7EB' : '#22C55E',
                  color: saving ? '#999' : '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '9px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </form>
        </div>

        {/* 앱 정보 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '4px 0' }}>
          {[
            { label: '버전', value: '1.0.0' },
            { label: '서비스', value: 'Nook by 늘봄' },
          ].map(({ label, value }, idx) => (
            <div
              key={label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: idx === 0 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <span style={{ fontSize: '13px', color: '#999' }}>{label}</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#111' }}>{value}</span>
            </div>
          ))}
        </div>

        {/* 로그아웃 */}
        <button
          onClick={() => logout()}
          style={{
            width: '100%',
            background: '#FEF2F2',
            color: '#DC2626',
            border: 'none',
            borderRadius: '14px',
            padding: '16px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
          }}
        >
          <Icon name="logout" size={17} />
          로그아웃
        </button>
      </div>
    </div>
  )
}
