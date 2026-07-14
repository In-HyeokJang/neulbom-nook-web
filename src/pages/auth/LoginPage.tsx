import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './Auth.module.css'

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
      navigate('/home', { replace: true })
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.page}>
      {/* 브랜드 패널 — 모바일 상단 / 데스크톱 좌측 */}
      <section className={s.brand}>
        <span className={s.logo}>
          <Icon name="leaf" size={26} strokeWidth={1.9} />
        </span>
        <h1 className={s.brandTitle}>Nook</h1>
        <p className={s.brandTagline}>우리 집 식물, 한눈에 편하게</p>
        <p className={s.brandLede}>
          온도·습도·토양 상태를 한 화면에서 확인하고, 이상이 생기면 바로 알려드려요.
        </p>
      </section>

      {/* 폼 패널 — 모바일 하단 / 데스크톱 우측 */}
      <section className={s.formPanel}>
        <div className={s.formInner}>
          <h2 className={s.formTitle}>다시 오셨군요</h2>
          <p className={s.formSubtitle}>계정에 로그인하세요</p>

          <form onSubmit={handleSubmit} className={s.form}>
            <Input
              id="email"
              label="이메일"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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

            <Button type="submit" loading={loading} size="lg" className={s.submit}>
              로그인
            </Button>
          </form>

          <p className={s.footer}>
            계정이 없으신가요?{' '}
            <Link to="/signup" className={s.footerLink}>
              회원가입
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
