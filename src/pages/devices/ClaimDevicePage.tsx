import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import { useToast } from '@/components/ui/Toast'
import Input from '@/components/ui/Input'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './ClaimDevicePage.module.css'

/**
 * 기기 등록(claim) — 포장/QR의 등록 코드를 입력해 내 계정에 기기를 연결한다.
 * 사용자는 raw device_key를 다루지 않는다(프로비저닝 모델). 수동 코드 입력 MVP(QR은 후속).
 */
export default function ClaimDevicePage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await devicesApi.claim(code, name || undefined)
      const device = res.data.data!
      showToast(`'${device.name}' 기기가 연결됐어요.`, 'success')
      navigate('/devices')
    } catch (err) {
      // 서버가 404(코드 없음)·409(이미 사용됨) 메시지를 내려주므로 그대로 보여준다.
      setError(parseApiError(err, '기기 연결에 실패했습니다. 코드를 다시 확인해주세요.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.header}>
        <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div className={s.headTitle}>기기 등록</div>
          <div className={s.headSub}>포장에 있는 등록 코드를 입력해주세요</div>
        </div>
      </div>

      <div className={s.formWrap}>
        <div className={s.card}>
          <form onSubmit={handleSubmit} className={s.form}>
            <div className={s.codeField}>
              <label htmlFor="claim-code" className={s.codeLabel}>
                등록 코드
              </label>
              <input
                id="claim-code"
                className={s.codeInput}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCD-2345"
                autoComplete="off"
                autoCapitalize="characters"
                required
                maxLength={20}
              />
              <div className={s.codeHint}>기기 상자 또는 QR 스티커에 적혀 있어요</div>
            </div>
            <Input
              id="name"
              label="식물 이름 (선택)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="몬스테라, 거실 화분 등"
            />
            {error && <Alert variant="error">{error}</Alert>}
            <button type="submit" disabled={loading || !code.trim()} className={s.submitBtn}>
              {loading ? '연결 중...' : '기기 연결하기'}
            </button>
          </form>
        </div>

        <div className={s.helpCard}>
          <div className={s.helpHead}>
            <Icon name="info" size={15} />
            등록 코드가 안 보이시나요?
          </div>
          <div className={s.helpBody}>
            기기 상자, 설명서, 또는 기기에 붙은 QR 스티커 근처에서 찾을 수 있어요. 코드는 영문·숫자
            조합(예: ABCD-2345)입니다.
          </div>
        </div>
      </div>
    </div>
  )
}
