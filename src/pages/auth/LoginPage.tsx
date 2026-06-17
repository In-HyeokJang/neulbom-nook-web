import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

/**
 * 로그인 페이지.
 * 모바일: 중앙 카드 / 데스크톱: 좌측 브랜딩 + 우측 폼 2분할 레이아웃.
 */
export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    // 전체 화면 — 모바일: 중앙 정렬 / 데스크톱: 2분할 flex
    <div className="min-h-screen flex">
      {/* ── 좌측 브랜딩 패널 (데스크톱만, md 이상) ── */}
      <div className="hidden md:flex md:w-1/2 lg:w-2/5 bg-slate-900 flex-col justify-between p-12">
        {/* 상단 로고 */}
        <div className="flex items-center gap-3">
          <span className="text-3xl">🌱</span>
          <span className="text-white text-xl font-semibold">Nook</span>
        </div>

        {/* 중앙 카피 */}
        <div>
          <h1 className="text-3xl font-bold text-white leading-tight mb-4">
            내 식물이
            <br />더 건강하게 자라도록
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            온도, 습도, 토양 수분을 실시간으로 모니터링하고
            <br />
            자동으로 물을 줍니다.
          </p>
        </div>

        {/* 하단 카피 */}
        <p className="text-slate-500 text-sm">© 2025 Neulbom. All rights reserved.</p>
      </div>

      {/* ── 우측 폼 영역 (항상 표시) ── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-sm">
          {/* 모바일에서만 보이는 로고 */}
          <div className="md:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 rounded-2xl mb-3 text-2xl">
              🌱
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Nook</h1>
            <p className="text-sm text-slate-500 mt-1">스마트팜 관리 서비스</p>
          </div>

          {/* 데스크톱 타이틀 */}
          <div className="hidden md:block mb-8">
            <h2 className="text-2xl font-bold text-slate-900">로그인</h2>
            <p className="text-sm text-slate-500 mt-1">계정에 접속하세요</p>
          </div>

          {/* 로그인 폼 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                id="email"
                label="이메일"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                required
                autoComplete="email"
              />
              <Input
                id="password"
                label="비밀번호"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />

              {/* 에러 메시지 */}
              {error && <Alert variant="error">{error}</Alert>}

              <Button type="submit" loading={loading} className="w-full mt-1" size="lg">
                로그인
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-slate-500 mt-5">
            계정이 없으신가요?{' '}
            <Link to="/signup" className="text-blue-600 hover:underline font-medium">
              회원가입
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
