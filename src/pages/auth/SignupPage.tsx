import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

/**
 * 회원가입 페이지.
 * LoginPage와 동일한 2분할 레이아웃 사용 (일관성 유지).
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
    <div className="min-h-screen flex">
      {/* ── 좌측 브랜딩 패널 (데스크톱만) ── */}
      <div className="hidden md:flex md:w-1/2 lg:w-2/5 bg-slate-900 flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🌱</span>
          <span className="text-white text-xl font-semibold">Nook</span>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white leading-tight mb-4">
            스마트팜의 시작,
            <br />
            지금 무료로
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            ESP32 기기 하나로 식물의 모든 환경을
            <br />
            실시간으로 모니터링하고 자동 관리하세요.
          </p>
        </div>
        <p className="text-slate-500 text-sm">© 2025 Neulbom. All rights reserved.</p>
      </div>

      {/* ── 우측 폼 영역 ── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-sm">
          {/* 모바일 전용 로고 */}
          <div className="md:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 rounded-2xl mb-3 text-2xl">
              🌱
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Nook 시작하기</h1>
            <p className="text-sm text-slate-500 mt-1">무료로 시작하세요</p>
          </div>

          {/* 데스크톱 타이틀 */}
          <div className="hidden md:block mb-8">
            <h2 className="text-2xl font-bold text-slate-900">회원가입</h2>
            <p className="text-sm text-slate-500 mt-1">무료로 시작하세요</p>
          </div>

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

              <Button type="submit" loading={loading} className="w-full mt-1" size="lg">
                회원가입
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-slate-500 mt-5">
            이미 계정이 있으신가요?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">
              로그인
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
