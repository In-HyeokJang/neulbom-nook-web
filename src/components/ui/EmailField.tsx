import { useId } from 'react'
import { EMAIL_DOMAINS, DIRECT_INPUT } from './emailDomains'
import s from './EmailField.module.css'

interface Props {
  /** @ 앞부분 */
  local: string
  onLocalChange: (v: string) => void
  /** 도메인 값. 직접 입력 모드일 때는 사용자가 타이핑한 도메인이 그대로 들어온다. */
  domain: string
  onDomainChange: (v: string) => void
  /** 직접 입력 모드 여부 */
  isDirect: boolean
  onDirectChange: (v: boolean) => void
  label?: string
  error?: string
  /** 중복 확인 등 상태 안내 (에러가 없을 때만 표시) */
  hint?: string
  hintTone?: 'ok' | 'muted'
}

/**
 * 이메일 입력 필드. `아이디 + 도메인 선택` 구조로 입력 부담을 줄인다.
 *
 * - 도메인은 select로 고르고, "직접 입력"을 선택할 때만 도메인을 타이핑한다.
 * - **한글 등 비ASCII 입력을 차단한다.** 이메일에 한글을 쓸 수 없기도 하고,
 *   한글 IME가 켜진 채로 입력하다 나중에 에러를 보는 것보다 아예 안 들어가는 편이 덜 답답하다.
 *   (서버에서도 동일하게 검증한다 — 프론트만 막으면 API 직접 호출로 우회된다.)
 */
export default function EmailField({
  local,
  onLocalChange,
  domain,
  onDomainChange,
  isDirect,
  onDirectChange,
  label = '이메일',
  error,
  hint,
  hintTone = 'muted',
}: Props) {
  const localId = useId()

  /** ASCII 출력 가능 문자만 남긴다(공백·한글·이모지 제거). */
  const stripNonAscii = (v: string) => v.replace(/[^\x21-\x7E]/g, '')

  const handleDomainSelect = (v: string) => {
    if (v === DIRECT_INPUT) {
      onDirectChange(true)
      onDomainChange('')
    } else {
      onDirectChange(false)
      onDomainChange(v)
    }
  }

  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={localId}>
        {label}
      </label>

      <div className={s.row}>
        <input
          id={localId}
          className={`${s.input} ${s.local} ${error ? s.invalid : ''}`}
          value={local}
          onChange={(e) => onLocalChange(stripNonAscii(e.target.value))}
          placeholder="아이디"
          autoComplete="username"
          inputMode="email"
          // IME(한글 입력기)가 켜져 있어도 한글이 조합되지 않도록
          lang="en"
        />

        <span className={s.at}>@</span>

        {isDirect ? (
          <input
            className={`${s.input} ${s.domain} ${error ? s.invalid : ''}`}
            value={domain}
            onChange={(e) => onDomainChange(stripNonAscii(e.target.value))}
            placeholder="example.com"
            autoComplete="off"
            inputMode="url"
            lang="en"
            aria-label="이메일 도메인 직접 입력"
          />
        ) : (
          <span className={`${s.input} ${s.domainFixed}`}>{domain || ' '}</span>
        )}
      </div>

      <select
        className={s.select}
        value={isDirect ? DIRECT_INPUT : domain}
        onChange={(e) => handleDomainSelect(e.target.value)}
        aria-label="이메일 도메인 선택"
      >
        <option value="" disabled>
          도메인 선택
        </option>
        {EMAIL_DOMAINS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
        <option value={DIRECT_INPUT}>직접 입력</option>
      </select>

      {error ? (
        <p className={s.error}>{error}</p>
      ) : hint ? (
        <p className={hintTone === 'ok' ? s.hintOk : s.hint}>{hint}</p>
      ) : null}
    </div>
  )
}
