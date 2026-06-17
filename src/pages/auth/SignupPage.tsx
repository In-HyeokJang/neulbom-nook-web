import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

/**
 * 회원가입 페이지 — LoginPage와 동일한 봄 초록 중앙 카드 레이아웃.
 */
export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await signup(email, password, nickname || undefined)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#f0fdf4] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        {/* 로고 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white border-2 border-green-200 rounded-2xl mb-5 text-3xl shadow-sm">
            🌱
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Nook</h1>
          <p className="text-base text-gray-500 mt-1">스마트팜 모니터링 · 제어</p>
        </div>

        {/* 회원가입 카드 */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-[0_2px_12px_rgba(0,0,0,0.06)] px-8 py-8">
          <h2 className="text-lg font-bold text-gray-900 mb-6">회원가입</h2>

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
              id="nickname"
              label="닉네임"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="표시 이름 (선택)"
              maxLength={20}
            />
            <Input
              id="password"
              label="비밀번호"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8자 이상"
              required
              autoComplete="new-password"
              hint="영문, 숫자 조합 8자 이상"
            />

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              회원가입
            </Button>
          </form>
        </div>

        <p className="text-center text-base text-gray-500 mt-6">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="text-green-700 hover:text-green-800 font-semibold">
            로그인
          </Link>
        </p>

        <p className="text-center text-sm text-gray-400 mt-6">© 2025 Neulbom Inc.</p>
      </div>
    </div>
  )
}
