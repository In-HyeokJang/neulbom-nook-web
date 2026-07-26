import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { adminPath } from '@/config/adminRoutes'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/utils/date'
import Icon from '@/components/ui/Icon'
import s from './SettingsPage.module.css'

export default function SettingsPage() {
  const { user, refreshUser, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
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

  return (
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <div className={s.title}>설정</div>
        <div className={s.subtitle}>계정 및 프로필 관리</div>
      </div>

      <div className={s.content}>
        {/* 프로필 카드 */}
        <div className={s.card}>
          <div className={s.profileRow}>
            <div className={s.avatar}>{user?.nickname?.charAt(0).toUpperCase() ?? 'N'}</div>
            <div>
              <div className={s.profileName}>{user?.nickname}</div>
              <div className={s.profileEmail}>{user?.email}</div>
            </div>
          </div>
        </div>

        {/* 계정 정보 */}
        <div className={s.infoGroup}>
          {[
            { label: '이메일', value: user?.email ?? '' },
            { label: '가입일', value: user ? formatDate(user.createdAt) : '' },
          ].map(({ label, value }) => (
            <div key={label} className={s.row}>
              <span className={s.rowLabel}>{label}</span>
              <span className={s.rowValue}>{value}</span>
            </div>
          ))}
        </div>

        {/* 프로필 수정 */}
        <div className={s.card}>
          <div className={s.editTitle}>프로필 수정</div>
          <form onSubmit={handleSubmit} className={s.form}>
            <div className={s.field}>
              <label className={s.label}>닉네임</label>
              <input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                minLength={2}
                maxLength={20}
                className={s.input}
              />
            </div>
            <div className={s.formFoot}>
              <span className={s.hint}>앱에서 표시되는 이름 (2~20자)</span>
              <button type="submit" disabled={saving} className={s.saveBtn}>
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </form>
        </div>

        {/* 앱 정보 */}
        <div className={s.infoGroup}>
          {[
            { label: '버전', value: '1.0.0' },
            { label: '서비스', value: 'Nook by 늘봄' },
          ].map(({ label, value }) => (
            <div key={label} className={s.row}>
              <span className={s.rowLabel}>{label}</span>
              <span className={s.rowValue}>{value}</span>
            </div>
          ))}
        </div>

        {/* 관리자 전용 — 기기 사전 발급 진입점 (role=ADMIN에게만 노출) */}
        {user?.role === 'ADMIN' && (
          <button onClick={() => navigate(adminPath('devices'))} className={s.adminBtn}>
            <Icon name="device" size={17} />
            기기 사전 발급 (관리자)
          </button>
        )}

        {/* 로그아웃 — 모바일은 전체 폭, 데스크톱은 내용 크기(CSS) */}
        <button onClick={() => logout()} className={s.logoutBtn}>
          <Icon name="logout" size={17} />
          로그아웃
        </button>
      </div>
    </div>
  )
}
