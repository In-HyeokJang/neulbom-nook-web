import { useState, type FormEvent } from 'react'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import { PlanBadge } from '@/components/ui/StatusBadge'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import PageHeader from '@/components/ui/PageHeader'
import { formatDate } from '@/utils/date'

/**
 * 설정 페이지.
 * 계정 정보 조회와 닉네임 수정 기능을 제공.
 * 구독 플랜은 추후 결제 연동 후 구현 예정.
 */
export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()
  // 입력 필드는 현재 user.nickname으로 초기화
  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [saving, setSaving] = useState(false)

  /** 닉네임 저장 — API 호출 후 AuthContext도 갱신 */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await authApi.updateMe(nickname)
      // Context의 user 정보를 서버에서 다시 불러와 동기화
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
      <PageHeader title="설정" />

      {/* 계정 정보 (읽기 전용) */}
      <Card>
        <CardHeader>
          <CardTitle>계정 정보</CardTitle>
        </CardHeader>
        <CardBody>
          {/* dl/dt/dd — 라벨/값 쌍에 시맨틱하게 맞는 태그 */}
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

      {/* 닉네임 수정 폼 */}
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
