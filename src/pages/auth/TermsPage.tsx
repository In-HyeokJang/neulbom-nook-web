import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { TERMS_CONTENT, PRIVACY_CONTENT, MARKETING_CONTENT } from './termsContent'
// 반응형 셸(브랜드 패널 + 폼 패널)은 로그인/가입과 동일하므로 재사용한다.
import a from './Auth.module.css'
import s from './Terms.module.css'

/**
 * 회원가입 1단계 — 약관 동의.
 *
 * 필수 2종(이용약관, 개인정보 수집·이용)에 동의해야 가입 화면으로 넘어갈 수 있다.
 * 동의 결과는 라우터 state로 가입 화면에 전달하고, 최종 저장은 가입 API가 한다.
 * (서버도 필수 동의를 검증하므로 이 화면을 건너뛰어도 가입되지 않는다.)
 */
export default function TermsPage() {
  const navigate = useNavigate()
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [marketing, setMarketing] = useState(false)
  /** 펼쳐진 약관 본문 키 */
  const [opened, setOpened] = useState<string | null>(null)

  const allChecked = terms && privacy && marketing
  const requiredMet = terms && privacy

  const toggleAll = () => {
    const next = !allChecked
    setTerms(next)
    setPrivacy(next)
    setMarketing(next)
  }

  const handleNext = () => {
    if (!requiredMet) return
    navigate('/signup', {
      state: { agreeTerms: terms, agreePrivacy: privacy, agreeMarketing: marketing },
    })
  }

  const items = [
    {
      key: 'terms',
      label: '이용약관 동의',
      required: true,
      checked: terms,
      onChange: () => setTerms((v) => !v),
      content: TERMS_CONTENT,
    },
    {
      key: 'privacy',
      label: '개인정보 수집·이용 동의',
      required: true,
      checked: privacy,
      onChange: () => setPrivacy((v) => !v),
      content: PRIVACY_CONTENT,
    },
    {
      key: 'marketing',
      label: '마케팅 정보 수신 동의',
      required: false,
      checked: marketing,
      onChange: () => setMarketing((v) => !v),
      content: MARKETING_CONTENT,
    },
  ]

  return (
    <div className={a.page}>
      <section className={a.brand}>
        <span className={a.logo}>
          <Icon name="leaf" size={26} strokeWidth={1.9} />
        </span>
        <h1 className={a.brandTitle}>Nook</h1>
        <p className={a.brandTagline}>시작하기 전에</p>
        <p className={a.brandLede}>
          서비스 이용을 위해 아래 내용에 동의가 필요해요. 잠깐이면 됩니다.
        </p>
      </section>

      <section className={a.formPanel}>
        <div className={a.formInner}>
          {/* 약관 목록이 길어 하단 로그인 링크는 스크롤해야 보인다 — 상단에도 이탈 경로를 둔다. */}
          <Link to="/login" className={a.backLink}>
            <Icon name="chevronLeft" size={16} />
            로그인으로 돌아가기
          </Link>

          <h2 className={a.formTitle}>약관 동의</h2>
          <p className={a.formSubtitle}>필수 항목에 동의하시면 가입을 시작할 수 있어요</p>

          {/* 전체 동의 */}
          <button type="button" className={s.allRow} onClick={toggleAll}>
            <span className={`${s.check} ${allChecked ? s.checked : ''}`}>
              {allChecked && <Icon name="check" size={14} strokeWidth={3} />}
            </span>
            <span className={s.allLabel}>전체 동의</span>
          </button>
          <p className={s.allNote}>선택 항목 동의를 포함합니다.</p>

          <ul className={s.list}>
            {items.map((it) => (
              <li key={it.key} className={s.item}>
                <div className={s.itemRow}>
                  <button
                    type="button"
                    className={s.itemCheckBtn}
                    onClick={it.onChange}
                    aria-pressed={it.checked}
                  >
                    <span className={`${s.check} ${it.checked ? s.checked : ''}`}>
                      {it.checked && <Icon name="check" size={14} strokeWidth={3} />}
                    </span>
                    <span className={s.itemLabel}>
                      <span className={it.required ? s.required : s.optional}>
                        {it.required ? '[필수]' : '[선택]'}
                      </span>{' '}
                      {it.label}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={s.viewBtn}
                    onClick={() => setOpened(opened === it.key ? null : it.key)}
                    aria-expanded={opened === it.key}
                  >
                    {opened === it.key ? '접기' : '보기'}
                  </button>
                </div>

                {opened === it.key && <div className={s.content}>{it.content}</div>}
              </li>
            ))}
          </ul>

          <Button
            type="button"
            size="lg"
            className={a.submit}
            disabled={!requiredMet}
            onClick={handleNext}
          >
            동의하고 계속하기
          </Button>

          {!requiredMet && <p className={s.blockNote}>필수 항목에 동의해야 가입할 수 있어요.</p>}

          <p className={a.footer}>
            이미 계정이 있으신가요?{' '}
            <Link to="/login" className={a.footerLink}>
              로그인
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
