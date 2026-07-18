import { useState, type FormEvent } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import EmailField from '@/components/ui/EmailField'
import { EMAIL_DOMAINS } from '@/components/ui/emailDomains'
import a from './Auth.module.css'
import s from './Recovery.module.css'

/**
 * 비밀번호 재설정.
 *
 * 한 화면에서 두 단계를 처리한다:
 * 1. `?token` 없음 → 재설정 링크 요청 (이메일 입력)
 * 2. `?token=...` 있음 → 새 비밀번호 설정
 *
 * ⚠️ 1단계에서 **"가입되지 않은 이메일입니다" 같은 안내를 절대 하면 안 된다.**
 * 서버가 계정 존재 여부를 노출하지 않기 위해 미가입 이메일에도 성공을 반환하므로,
 * 화면도 동일하게 "보냈다"고만 말해야 한다. 여기서 구분하면 서버의 방어가 무의미해진다.
 */
export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')

  return token ? <ConfirmStep token={token} /> : <RequestStep />
}

/** 1단계 — 재설정 링크 요청. */
function RequestStep() {
  const [emailLocal, setEmailLocal] = useState('')
  const [emailDomain, setEmailDomain] = useState<string>(EMAIL_DOMAINS[0])
  const [isDirect, setIsDirect] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const email = emailLocal && emailDomain ? `${emailLocal}@${emailDomain}` : ''
  const emailValid = /^[\x21-\x7E]+@[^\s@]+\.[^\s@]+$/.test(email)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      await authApi.requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Shell tagline="비밀번호 재설정" lede="가입하신 이메일로 재설정 링크를 보내드려요.">
      <h2 className={a.formTitle}>비밀번호 재설정</h2>
      <p className={a.formSubtitle}>이메일로 재설정 링크를 보내드려요</p>

      {sent ? (
        <div className={s.result}>
          <p className={s.resultLead}>메일을 보냈어요</p>
          <p className={s.resultNote}>
            <strong>{email}</strong> 로 재설정 링크를 보냈어요. 메일함을 확인해 주세요. 링크는{' '}
            <strong>30분</strong> 동안만 사용할 수 있어요.
            <br />
            메일이 오지 않으면 스팸함을 확인하시거나, 입력하신 주소가 맞는지 다시 확인해 주세요.
          </p>
          <Link to="/login" className={s.primaryLink}>
            로그인하러 가기
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={a.form}>
          <EmailField
            local={emailLocal}
            onLocalChange={setEmailLocal}
            domain={emailDomain}
            onDomainChange={setEmailDomain}
            isDirect={isDirect}
            onDirectChange={setIsDirect}
            label="가입한 이메일"
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button
            type="submit"
            loading={loading}
            disabled={!emailValid || loading}
            size="lg"
            className={a.submit}
          >
            재설정 링크 받기
          </Button>
        </form>
      )}

      <p className={a.footer}>
        이메일이 기억나지 않으시나요?{' '}
        <Link to="/find-email" className={a.footerLink}>
          이메일 찾기
        </Link>
      </p>
    </Shell>
  )
}

/** 2단계 — 새 비밀번호 설정. */
function ConfirmStep({ token }: { token: string }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const matches = password === confirm
  const canSubmit = password.length >= 8 && matches && !loading

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      await authApi.resetPassword(token, password)
      setDone(true)
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Shell tagline="비밀번호 재설정" lede="새로 사용할 비밀번호를 입력해 주세요.">
      <h2 className={a.formTitle}>새 비밀번호 설정</h2>
      <p className={a.formSubtitle}>8자 이상으로 입력해 주세요</p>

      {done ? (
        <div className={s.result}>
          <p className={s.resultLead}>비밀번호를 변경했어요</p>
          <p className={s.resultNote}>
            보안을 위해 기존에 로그인해 둔 기기에서는 모두 로그아웃됐어요. 새 비밀번호로 다시
            로그인해 주세요.
          </p>
          <button
            type="button"
            className={s.primaryLink}
            onClick={() => navigate('/login', { replace: true })}
          >
            로그인하러 가기
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={a.form}>
          <Input
            id="password"
            label="새 비밀번호"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8자 이상"
            required
            autoComplete="new-password"
          />
          <Input
            id="confirm"
            label="새 비밀번호 확인"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="비밀번호 재입력"
            required
            error={confirm && !matches ? '비밀번호가 일치하지 않습니다' : undefined}
            autoComplete="new-password"
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button
            type="submit"
            loading={loading}
            disabled={!canSubmit}
            size="lg"
            className={a.submit}
          >
            비밀번호 변경하기
          </Button>
        </form>
      )}
    </Shell>
  )
}

/** 두 단계가 공유하는 화면 셸. */
function Shell({
  tagline,
  lede,
  children,
}: {
  tagline: string
  lede: string
  children: React.ReactNode
}) {
  return (
    <div className={a.page}>
      <section className={a.brand}>
        <span className={a.logo}>
          <Icon name="leaf" size={26} strokeWidth={1.9} />
        </span>
        <h1 className={a.brandTitle}>Nook</h1>
        <p className={a.brandTagline}>{tagline}</p>
        <p className={a.brandLede}>{lede}</p>
      </section>

      <section className={a.formPanel}>
        <div className={a.formInner}>
          {/* 잘못 눌러 들어온 사용자의 이탈 경로. 이게 없으면 이메일찾기 ↔ 비밀번호재설정
              하단 링크만 오가게 되어 로그인으로 돌아갈 방법이 없다. */}
          <Link to="/login" className={a.backLink}>
            <Icon name="chevronLeft" size={16} />
            로그인으로 돌아가기
          </Link>
          {children}
        </div>
      </section>
    </div>
  )
}
