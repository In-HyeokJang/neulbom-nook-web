import { useState, useCallback, type FormEvent } from 'react'
import { useNavigate, Link, useLocation, Navigate } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { authApi } from '@/api/auth'
import { parseApiError } from '@/utils/apiError'
import { useAvailabilityCheck } from '@/hooks/useAvailabilityCheck'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import EmailField from '@/components/ui/EmailField'
import { EMAIL_DOMAINS } from '@/components/ui/emailDomains'
import s from './Auth.module.css'

/** 약관 화면에서 넘겨받는 동의 결과. */
interface ConsentState {
  agreeTerms: boolean
  agreePrivacy: boolean
  agreeMarketing: boolean
}

/** 하이픈·공백을 제거하고 숫자만 남긴다. 서버는 숫자만 받는다. */
const digitsOnly = (v: string) => v.replace(/\D/g, '')

/** 010-1234-5678 형태로 보기 좋게. 저장/전송은 숫자만 한다. */
const formatPhone = (digits: string) => {
  if (digits.length <= 3) return digits
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`
}

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const consent = location.state as ConsentState | null

  const [name, setName] = useState('')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [nickname, setNickname] = useState('')
  const [emailLocal, setEmailLocal] = useState('')
  const [emailDomain, setEmailDomain] = useState<string>(EMAIL_DOMAINS[0])
  const [isDirectDomain, setIsDirectDomain] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const email = emailLocal && emailDomain ? `${emailLocal}@${emailDomain}` : ''
  const emailLooksValid = /^[\x21-\x7E]+@[^\s@]+\.[^\s@]+$/.test(email)

  // 실시간 중복 확인 — 형식이 유효할 때만 서버에 묻는다.
  const checkEmail = useCallback(
    (v: string) => authApi.checkEmail(v).then((r) => r.data.data!.available),
    [],
  )
  const checkNickname = useCallback(
    (v: string) => authApi.checkNickname(v).then((r) => r.data.data!.available),
    [],
  )
  const emailState = useAvailabilityCheck(email, emailLooksValid, checkEmail)
  const nicknameState = useAvailabilityCheck(nickname, nickname.trim().length >= 2, checkNickname)

  // 약관 동의 없이 직접 /signup 으로 들어온 경우 약관 화면으로 돌려보낸다.
  // (서버도 필수 동의를 검증하므로 우회해도 가입은 되지 않는다.)
  if (!consent?.agreeTerms || !consent?.agreePrivacy) {
    return <Navigate to="/terms" replace />
  }

  const phoneValid = /^0\d{9,10}$/.test(phoneDigits)
  const passwordsMatch = password === confirm
  const canSubmit =
    name.trim().length > 0 &&
    phoneValid &&
    emailLooksValid &&
    emailState !== 'taken' &&
    nicknameState !== 'taken' &&
    password.length >= 8 &&
    passwordsMatch &&
    !loading

  const emailHint = (): { text?: string; tone: 'ok' | 'muted' } => {
    if (!emailLooksValid) return { tone: 'muted' }
    if (emailState === 'checking') return { text: '확인 중...', tone: 'muted' }
    if (emailState === 'available') return { text: '사용할 수 있는 이메일이에요', tone: 'ok' }
    return { tone: 'muted' }
  }

  const nicknameHint = () => {
    if (nicknameState === 'checking') return '확인 중...'
    if (nicknameState === 'available') return '사용할 수 있는 닉네임이에요'
    return undefined
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    // Button이 loading 중 disabled 되지만, 폼 submit(Enter 키) 경로도 함께 막는다.
    if (loading) return
    if (!passwordsMatch) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await signup({
        email,
        password,
        nickname: nickname.trim() || undefined,
        name: name.trim(),
        phone: phoneDigits,
        agreeTerms: consent.agreeTerms,
        agreePrivacy: consent.agreePrivacy,
        agreeMarketing: consent.agreeMarketing,
      })
      navigate('/home', { replace: true })
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.page}>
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

      <section className={s.formPanel}>
        <div className={s.formInner}>
          <h2 className={s.formTitle}>계정 만들기</h2>
          <p className={s.formSubtitle}>무료로 시작하세요</p>

          <form onSubmit={handleSubmit} className={s.form}>
            <Input
              id="name"
              label="이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
              required
              autoComplete="name"
            />
            <Input
              id="phone"
              label="휴대폰 번호"
              type="tel"
              value={formatPhone(phoneDigits)}
              onChange={(e) => setPhoneDigits(digitsOnly(e.target.value).slice(0, 11))}
              placeholder="010-1234-5678"
              required
              autoComplete="tel"
              inputMode="numeric"
              error={
                phoneDigits.length > 0 && !phoneValid
                  ? '올바른 휴대폰 번호를 입력해 주세요'
                  : undefined
              }
            />

            <EmailField
              local={emailLocal}
              onLocalChange={setEmailLocal}
              domain={emailDomain}
              onDomainChange={setEmailDomain}
              isDirect={isDirectDomain}
              onDirectChange={setIsDirectDomain}
              error={emailState === 'taken' ? '이미 사용 중인 이메일이에요' : undefined}
              hint={emailHint().text}
              hintTone={emailHint().tone}
            />

            <Input
              id="nickname"
              label="닉네임"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="초록엄지"
              autoComplete="nickname"
              error={nicknameState === 'taken' ? '이미 사용 중인 닉네임이에요' : undefined}
              hint={nicknameHint()}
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
              error={confirm && !passwordsMatch ? '비밀번호가 일치하지 않습니다' : undefined}
              autoComplete="new-password"
            />

            {error && <Alert variant="error">{error}</Alert>}

            <Button
              type="submit"
              loading={loading}
              disabled={!canSubmit}
              size="lg"
              className={s.submit}
            >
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
