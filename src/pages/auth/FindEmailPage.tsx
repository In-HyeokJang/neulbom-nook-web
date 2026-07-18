import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import a from './Auth.module.css'
import s from './Recovery.module.css'

const digitsOnly = (v: string) => v.replace(/\D/g, '')
const formatPhone = (d: string) => {
  if (d.length <= 3) return d
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7, 11)}`
}

/**
 * 아이디(이메일) 찾기 — 가입 시 입력한 이름 + 휴대폰 번호로 본인 확인.
 *
 * 서버는 이메일을 마스킹해서 준다(`de**@nook.com`). 전체 주소를 보여주면
 * 이름·전화번호만 아는 제3자가 타인의 이메일을 알아낼 수 있기 때문이다.
 */
export default function FindEmailPage() {
  const [name, setName] = useState('')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  /** null = 아직 조회 전, [] = 조회했으나 일치 없음 */
  const [results, setResults] = useState<string[] | null>(null)

  const phoneValid = /^0\d{9,10}$/.test(phoneDigits)
  const canSubmit = name.trim().length > 0 && phoneValid && !loading

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const res = await authApi.findEmail(name.trim(), phoneDigits)
      setResults(res.data.data!.emails)
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={a.page}>
      <section className={a.brand}>
        <span className={a.logo}>
          <Icon name="leaf" size={26} strokeWidth={1.9} />
        </span>
        <h1 className={a.brandTitle}>Nook</h1>
        <p className={a.brandTagline}>이메일 찾기</p>
        <p className={a.brandLede}>가입할 때 입력하신 이름과 휴대폰 번호로 찾아드려요.</p>
      </section>

      <section className={a.formPanel}>
        <div className={a.formInner}>
          {/* 잘못 눌러 들어온 사용자의 이탈 경로. 이게 없으면 이메일찾기 ↔ 비밀번호재설정
              하단 링크만 오가게 되어 로그인으로 돌아갈 방법이 없다. */}
          <Link to="/login" className={a.backLink}>
            <Icon name="chevronLeft" size={16} />
            로그인으로 돌아가기
          </Link>

          <h2 className={a.formTitle}>이메일 찾기</h2>
          <p className={a.formSubtitle}>본인 확인 후 가입된 이메일을 알려드려요</p>

          {results === null ? (
            <form onSubmit={handleSubmit} className={a.form}>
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

              {error && <Alert variant="error">{error}</Alert>}

              <Button
                type="submit"
                loading={loading}
                disabled={!canSubmit}
                size="lg"
                className={a.submit}
              >
                이메일 찾기
              </Button>
            </form>
          ) : results.length > 0 ? (
            <div className={s.result}>
              <p className={s.resultLead}>가입된 이메일이에요</p>
              <ul className={s.emailList}>
                {results.map((e) => (
                  <li key={e} className={s.emailItem}>
                    {e}
                  </li>
                ))}
              </ul>
              <p className={s.resultNote}>
                개인정보 보호를 위해 일부만 표시했어요. 전체 주소가 기억나지 않으시면 비밀번호
                재설정에서 이메일을 입력해 확인해 보세요.
              </p>
              <Link to="/login" className={s.primaryLink}>
                로그인하러 가기
              </Link>
              <button type="button" className={s.retryBtn} onClick={() => setResults(null)}>
                다시 찾기
              </button>
            </div>
          ) : (
            <div className={s.result}>
              <p className={s.emptyLead}>일치하는 계정을 찾지 못했어요</p>
              <p className={s.resultNote}>
                입력하신 이름과 휴대폰 번호로 가입된 계정이 없어요. 오타가 없는지 확인해 주세요.
                예전에 가입하셨다면 이름·휴대폰 번호를 등록하지 않은 계정일 수 있어요.
              </p>
              <button type="button" className={s.retryBtn} onClick={() => setResults(null)}>
                다시 입력하기
              </button>
            </div>
          )}

          <p className={a.footer}>
            비밀번호를 잊으셨나요?{' '}
            <Link to="/reset-password" className={a.footerLink}>
              비밀번호 재설정
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
