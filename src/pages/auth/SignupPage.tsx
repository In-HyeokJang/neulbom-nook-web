import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './Auth.module.css'

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await signup(email, password, nickname)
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
        <p className={s.brandTagline}>식물 돌봄 시작하기</p>
        <p className={s.brandLede}>
          기기를 연결하면 우리 집 식물의 상태를 앱이 대신 지켜봐 드려요.
        </p>
      </section>

      {/* 폼 패널 — 모바일 하단 / 데스크톱 우측 */}
      <section className={s.formPanel}>
        <div className={s.formInner}>
          <h2 className={s.formTitle}>계정 만들기</h2>
          <p className={s.formSubtitle}>무료로 시작하세요</p>

          <form onSubmit={handleSubmit} className={s.form}>
            <Input
              id="nickname"
              label="닉네임"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="초록엄지"
              required
              autoComplete="nickname"
            />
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
              placeholder="8자 이상"
              required
              autoComplete="new-password"
            />
            <Input
              id="confirm"
              label="비밀번호 확인"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="비밀번호 재입력"
              required
              error={confirm && password !== confirm ? '비밀번호가 일치하지 않습니다' : undefined}
              autoComplete="new-password"
            />

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} size="lg" className={s.submit}>
              가입하기
            </Button>
          </form>

          <p className={s.footer}>
            이미 계정이 있으신가요?{' '}
            <Link to="/login" className={s.footerLink}>
              로그인
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
