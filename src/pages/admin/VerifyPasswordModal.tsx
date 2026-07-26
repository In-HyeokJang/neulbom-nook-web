import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { authApi } from '@/api/auth'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import s from './VerifyPasswordModal.module.css'

interface Props {
  title: string
  onConfirm: () => void
  onClose: () => void
}

/**
 * 민감작업(강등·삭제) 전 비밀번호 재확인 모달.
 * 검증 성공 시 onConfirm()만 호출하고, 실제 작업(역할 변경/삭제 등)은 호출부가 수행한다.
 */
export default function VerifyPasswordModal({ title, onConfirm, onClose }: Props) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authApi.verifyPassword(password)
      onConfirm()
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setError('비밀번호가 일치하지 않습니다.')
      } else {
        setError('확인 중 오류가 발생했습니다. 다시 시도해주세요.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.overlay} onClick={onClose}>
      <div className={s.card} onClick={(e) => e.stopPropagation()}>
        <h2 className={s.title}>{title}</h2>
        <p className={s.desc}>본인 확인을 위해 현재 비밀번호를 입력해주세요.</p>

        <form onSubmit={handleSubmit} className={s.form}>
          <Input
            id="verify-password"
            label="비밀번호"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoFocus
            autoComplete="current-password"
          />

          {error && <Alert variant="error">{error}</Alert>}

          <div className={s.actions}>
            <Button type="button" variant="secondary" onClick={onClose} className={s.actionBtn}>
              취소
            </Button>
            <Button type="submit" variant="primary" loading={loading} className={s.actionBtn}>
              확인
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
