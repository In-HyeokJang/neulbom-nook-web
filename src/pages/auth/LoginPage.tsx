import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../stores/authStore'
import axios from 'axios'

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
      if (axios.isAxiosError(err)) {
        const code = err.response?.data?.error?.code
        if (code === 'RATE_LIMIT_EXCEEDED') {
          setError('로그인 시도가 너무 많습니다. 15분 후 다시 시도해주세요.')
        } else if (code === 'INVALID_CREDENTIALS') {
          setError('이메일 또는 비밀번호가 올바르지 않습니다.')
        } else {
          setError('로그인 중 오류가 발생했습니다.')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1510] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3 drop-shadow-[0_0_24px_rgba(74,222,128,0.35)]">🌱</div>
          <h1 className="text-2xl font-black text-[#4ADE80]">Nook</h1>
          <p className="text-sm text-[#8BA895] mt-1">스마트팜 관리 서비스</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#121E17] border border-[#243B2E] rounded-2xl p-6 flex flex-col gap-4">
          <div>
            <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
              placeholder="user@example.com"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-xs text-[#F87171] bg-[#F87171]/10 border border-[#F87171]/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#4ADE80] hover:bg-[#22C55E] text-[#0B1510] font-bold rounded-lg py-2.5 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <p className="text-center text-sm text-[#8BA895] mt-4">
          계정이 없으신가요?{' '}
          <Link to="/signup" className="text-[#4ADE80] hover:underline">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  )
}
