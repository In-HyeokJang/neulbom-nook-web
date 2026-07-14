import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import { useBreakpoint } from '@/hooks/useBreakpoint'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { isTabletUp } = useBreakpoint()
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
    <div
      style={{
        minHeight: '100dvh',
        background: '#1C1C1E',
        display: 'flex',
        flexDirection: 'column',
        alignItems: isTabletUp ? 'center' : 'stretch',
        justifyContent: isTabletUp ? 'center' : 'flex-start',
        padding: isTabletUp ? '24px' : 0,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isTabletUp ? '420px' : undefined,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: isTabletUp ? '28px' : 0,
          overflow: 'hidden',
          boxShadow: isTabletUp ? '0 24px 64px rgba(0,0,0,0.35)' : 'none',
        }}
      >
        {/* 상단 다크 헤더 */}
        <div style={{ padding: isTabletUp ? '40px 32px 32px' : '60px 32px 32px' }}>
          <span
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '13px',
              background: '#22C55E',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              marginBottom: '14px',
            }}
          >
            <Icon name="leaf" size={26} strokeWidth={1.9} />
          </span>
          <h1
            style={{
              fontSize: '28px',
              fontWeight: 800,
              color: '#fff',
              letterSpacing: '-0.5px',
              marginBottom: '6px',
            }}
          >
            Nook
          </h1>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>
            우리 집 식물, 한눈에 편하게
          </p>
        </div>

        {/* 흰 폼 영역 */}
        <div
          style={{
            flex: 1,
            background: '#F8F9FA',
            borderRadius: '28px 28px 0 0',
            padding: '32px 24px',
          }}
        >
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#111', marginBottom: '6px' }}>
            다시 오셨군요
          </h2>
          <p style={{ fontSize: '14px', color: '#999', marginBottom: '28px' }}>
            계정에 로그인하세요
          </p>

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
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

          <Button
            type="submit"
            loading={loading}
            size="lg"
            style={{ width: '100%', marginTop: '4px' }}
          >
            로그인
          </Button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '14px', color: '#999', marginTop: '24px' }}>
          계정이 없으신가요?{' '}
          <Link to="/signup" style={{ color: '#22C55E', fontWeight: 700, textDecoration: 'none' }}>
            회원가입
          </Link>
        </p>
        </div>
      </div>
    </div>
  )
}
