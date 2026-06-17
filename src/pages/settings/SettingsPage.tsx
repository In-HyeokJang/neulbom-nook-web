import { useState, type FormEvent } from 'react'
import { useAuth } from '../../stores/authStore'
import { authApi } from '../../api/auth'
import { Card, CardTitle } from '../../components/ui/Card'

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await authApi.updateMe(nickname)
      await refreshUser()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('저장에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-xl font-black text-white">설정</h2>

      {/* 계정 정보 */}
      <Card>
        <CardTitle>계정 정보</CardTitle>
        <div className="text-sm text-[#8BA895] space-y-1">
          <p>이메일: <span className="text-[#E2EBE4]">{user?.email}</span></p>
          <p>권한: <span className="text-[#E2EBE4]">{user?.role}</span></p>
          <p>가입일: <span className="text-[#E2EBE4]">{user ? new Date(user.createdAt).toLocaleDateString('ko-KR') : ''}</span></p>
        </div>
      </Card>

      {/* 프로필 수정 */}
      <Card>
        <CardTitle>프로필 수정</CardTitle>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">닉네임</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              minLength={2}
              maxLength={20}
              className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
            />
          </div>
          {error && (
            <p className="text-xs text-[#F87171]">{error}</p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#4ADE80] hover:bg-[#22C55E] text-[#0B1510] font-bold rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
          >
            {saved ? '✅ 저장됨' : saving ? '저장 중...' : '저장'}
          </button>
        </form>
      </Card>
    </div>
  )
}
