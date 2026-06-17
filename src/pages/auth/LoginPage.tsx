import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

/**
 * 로그인 페이지 — 봄 초록 테마, 화면 중앙 단일 카드.
 * 농부 사용자를 위해 입력창/버튼 크기를 충분히 크게 유지한다.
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
    /* 전체 화면: 연초록 배경, 수직/수평 중앙 */
    <div className="min-h-[100dvh] bg-[#f0fdf4] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        {/* 로고 + 서비스 소개 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white border-2 border-green-200 rounded-2xl mb-5 text-3xl shadow-sm">
            🌱
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Nook</h1>
          <p className="text-base text-gray-500 mt-1">스마트팜 모니터링 · 제어</p>
        </div>

        {/* 로그인 카드 */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-[0_2px_12px_rgba(0,0,0,0.06)] px-8 py-8">
          <h2 className="text-lg font-bold text-gray-900 mb-6">로그인</h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Input
              id="email"
              label="이메일"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="farm@example.com"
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

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              로그인
            </Button>
          </form>
        </div>

        {/* 회원가입 링크 */}
        <p className="text-center text-base text-gray-500 mt-6">
          계정이 없으신가요?{' '}
          <Link to="/signup" className="text-green-700 hover:text-green-800 font-semibold">
            회원가입
          </Link>
        </p>

        <p className="text-center text-sm text-gray-400 mt-6">© 2025 Neulbom Inc.</p>
      </div>
    </div>
  )
}
