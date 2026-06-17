import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../stores/authStore'
import axios from 'axios'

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
      if (axios.isAxiosError(err)) {
        const code = err.response?.data?.error?.code
        if (code === 'EMAIL_DUPLICATE') {
          setError('이미 사용 중인 이메일입니다.')
        } else {
          setError('회원가입 중 오류가 발생했습니다.')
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
          <div className="text-5xl mb-3">🌱</div>
          <h1 className="text-2xl font-black text-[#4ADE80]">Nook 시작하기</h1>
          <p className="text-sm text-[#8BA895] mt-1">무료로 시작하세요</p>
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
            <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">닉네임 (선택)</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
              placeholder="표시 이름"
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
              placeholder="8자 이상"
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
            {loading ? '가입 중...' : '회원가입'}
          </button>
        </form>

        <p className="text-center text-sm text-[#8BA895] mt-4">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="text-[#4ADE80] hover:underline">
            로그인
          </Link>
        </p>
      </div>
    </div>
  )
}
