import { useState, type FormEvent } from 'react'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import PageHeader from '@/components/ui/PageHeader'
import { formatDate } from '@/utils/date'

/**
 * 설정 페이지.
 * 데스크톱: max-w-2xl로 가운데 정렬하여 폼이 너무 넓어지지 않게 제한.
 * role(권한) 값은 사용자에게 노출하지 않음 — 내부 기술 정보이므로.
 */
export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()
  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [saving, setSaving] = useState(false)

  /** 닉네임 저장 후 AuthContext 동기화 */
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
    // max-w-2xl: 설정 폼은 너무 넓으면 사용성이 떨어지므로 너비 제한
    <div className="max-w-2xl flex flex-col gap-6">
      <PageHeader title="설정" />

      {/* 계정 정보 (읽기 전용) */}
      <Card>
        <CardHeader>
          <CardTitle>계정 정보</CardTitle>
        </CardHeader>
        <CardBody>
          <dl className="divide-y divide-slate-100">
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-500">이메일</dt>
              <dd className="text-sm font-medium text-slate-900">{user?.email}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-500">닉네임</dt>
              <dd className="text-sm font-medium text-slate-900">{user?.nickname}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-500">가입일</dt>
              <dd className="text-sm text-slate-900">{user ? formatDate(user.createdAt) : ''}</dd>
            </div>
            {/* role 값은 사용자에게 노출하지 않음 (USER/ADMIN은 내부 기술 정보) */}
          </dl>
        </CardBody>
      </Card>

      {/* 닉네임 수정 */}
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
              hint="앱에서 표시되는 이름입니다"
            />
            <div className="flex justify-end">
              <Button type="submit" loading={saving} variant="primary">
                저장
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* 앱 정보 */}
      <Card>
        <CardHeader>
          <CardTitle>앱 정보</CardTitle>
        </CardHeader>
        <CardBody>
          <dl className="divide-y divide-slate-100">
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-500">버전</dt>
              <dd className="text-sm text-slate-900">v0.1.0</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-500">서비스</dt>
              <dd className="text-sm text-slate-900">Nook by Neulbom</dd>
            </div>
          </dl>
        </CardBody>
      </Card>
    </div>
  )
}
