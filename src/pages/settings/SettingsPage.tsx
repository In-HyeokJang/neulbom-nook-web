import { useState, type FormEvent } from 'react'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import { PlanBadge } from '@/components/ui/StatusBadge'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { formatDate } from '@/utils/date'

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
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

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-lg font-semibold text-slate-900">설정</h1>

      {/* 계정 정보 */}
      <Card>
        <CardHeader>
          <CardTitle>계정 정보</CardTitle>
        </CardHeader>
        <CardBody>
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">이메일</dt>
              <dd className="text-slate-900 font-medium">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">권한</dt>
              <dd>
                <PlanBadge plan={user?.role ?? 'USER'} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">가입일</dt>
              <dd className="text-slate-900">{user ? formatDate(user.createdAt) : ''}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      {/* 프로필 수정 */}
      <Card>
        <CardHeader>
          <CardTitle>프로필 수정</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="nickname"
              label="닉네임"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              minLength={2}
              maxLength={20}
            />
            <Button type="submit" loading={saving} variant="secondary" className="w-full">
              저장
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  )
}
