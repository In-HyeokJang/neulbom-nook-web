import { useState, type FormEvent } from 'react'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { formatDate } from '@/utils/date'

/**
 * 설정 페이지 — 클린/심플 레이아웃.
 * Databricks 스타일: 섹션 타이틀 + 행 목록, 이모티콘 없음.
 */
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
    <div className="flex flex-col gap-10">
      {/* 페이지 타이틀 */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">설정</h1>
        <p className="text-base text-gray-500 mt-2">계정 및 프로필을 관리하세요</p>
      </div>

      {/* 계정 정보 섹션 */}
      <Card>
        <CardHeader>
          <CardTitle>계정 정보</CardTitle>
        </CardHeader>
        <CardBody>
          <dl>
            <div className="flex items-center justify-between py-5 border-b border-gray-100">
              <dt className="text-base font-semibold text-gray-500">이메일</dt>
              <dd className="text-base font-semibold text-gray-900">{user?.email}</dd>
            </div>
            <div className="flex items-center justify-between py-5 border-b border-gray-100">
              <dt className="text-base font-semibold text-gray-500">닉네임</dt>
              <dd className="text-base font-bold text-gray-900">{user?.nickname}</dd>
            </div>
            <div className="flex items-center justify-between py-5">
              <dt className="text-base font-semibold text-gray-500">가입일</dt>
              <dd className="text-base text-gray-700">{user ? formatDate(user.createdAt) : ''}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      {/* 프로필 수정 섹션 */}
      <Card>
        <CardHeader>
          <CardTitle>프로필 수정</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <label htmlFor="nickname" className="text-base font-semibold text-gray-700">
                닉네임 <span className="text-green-600">*</span>
              </label>
              <input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                minLength={2}
                maxLength={20}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3.5 text-base text-gray-900 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all"
              />
            </div>

            {/* hint + 저장 버튼 한 줄 */}
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-gray-400">앱에서 표시되는 이름입니다 (2~20자)</p>
              <Button type="submit" loading={saving} size="sm" className="flex-shrink-0">
                저장
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  )
}
