import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import { ADMIN_BASE } from '@/config/adminRoutes'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './AdminLoginPage.module.css'

/** 관리자 전용 로그인. ADMIN 계정만 통과하며, 아니면 즉시 로그아웃시킨다. */
export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authApi.login(email, password)
      const { accessToken, refreshToken } = res.data.data!
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
      const me = await authApi.getMe()
      if (me.data.data!.role !== 'ADMIN') {
        // 관리자 아님 → 방금 저장한 세션을 즉시 폐기
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        setError('관리자 계정이 아닙니다.')
        return
      }
      await refreshUser()
      navigate(ADMIN_BASE, { replace: true })
    } catch (err) {
      setError(parseApiError(err, '로그인에 실패했습니다.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.card}>
        <span className={s.badge}>
          <Icon name="shield" size={24} strokeWidth={1.9} />
        </span>
        <h1 className={s.title}>관리자 로그인</h1>
        <p className={s.subtitle}>ADMIN 권한 계정만 접근할 수 있어요</p>

        <form onSubmit={handleSubmit} className={s.form}>
          <Input
            id="admin-email"
            label="이메일"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@nook.com"
            required
            autoComplete="email"
          />
          <Input
            id="admin-password"
            label="비밀번호"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button type="submit" loading={loading} size="lg" className={s.submit}>
            로그인
          </Button>
        </form>
      </div>
    </div>
  )
}
