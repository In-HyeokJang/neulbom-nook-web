import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import { maskDeviceKey } from '@/utils/deviceKey'
import Input from '@/components/ui/Input'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './RegisterDevicePage.module.css'

export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')
  const [result, setResult] = useState<{ deviceKey: string; name: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await devicesApi.register(name, zone || undefined)
      const device = res.data.data!
      setResult({ deviceKey: device.deviceKey, name: device.name })
    } catch (err) {
      setError(parseApiError(err, '기기 등록에 실패했습니다.'))
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!result) return
    await navigator.clipboard.writeText(result.deviceKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  /* ── 등록 완료 화면 ── */
  if (result) {
    return (
      <div className={s.resultPage}>
        <div className={s.successHead}>
          <div className={s.successIcon}>
            <Icon name="checkCircle" size={32} strokeWidth={1.8} />
          </div>
          <div className={s.successTitle}>등록 완료</div>
          <div className={s.successDesc}>아래 Device Key를 기기 펌웨어에 저장하세요</div>
        </div>

        <div className={s.keyCard}>
          <div className={s.keyCardHead}>
            <div className={s.keyLabel}>Device Key</div>
            <div className={s.keyActions}>
              <button
                onClick={() => setRevealed((v) => !v)}
                className={s.revealBtn}
                aria-pressed={revealed}
              >
                {revealed ? '숨기기' : '표시'}
              </button>
              <button onClick={handleCopy} className={`${s.copyBtn} ${copied ? s.copied : ''}`}>
                {copied && <Icon name="check" size={13} strokeWidth={2.4} />}
                {copied ? '복사됨' : '복사하기'}
              </button>
            </div>
          </div>
          <div className={s.keyValue}>
            {revealed ? result.deviceKey : maskDeviceKey(result.deviceKey)}
          </div>
        </div>

        <Alert variant="warning">
          전체 키는 이 화면에서만 확인할 수 있어요. '표시'를 눌러 확인하고, 반드시 복사해
          저장해두세요.
        </Alert>

        <div className={s.gap12} />

        <div className={s.nextCardSpaced}>
          <div className={s.nextHead}>
            <Icon name="clipboard" size={15} />
            다음 순서
          </div>
          <div className={s.nextNote}>보통 기기를 설치하시는 분이 진행하는 단계예요</div>
          <ol className={s.nextList}>
            {[
              'Device Key를 복사합니다',
              '기기 펌웨어 코드에 붙여넣습니다',
              '기기를 켜면 자동으로 연결됩니다',
            ].map((step) => (
              <li key={step} className={s.nextItem}>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <button onClick={() => navigate('/devices')} className={s.primaryBtn}>
          기기 목록으로
        </button>
      </div>
    )
  }

  /* ── 입력 폼 ── */
  return (
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div className={s.headTitle}>기기 등록</div>
          <div className={s.headSub}>식물에게 어울리는 이름을 지어주세요</div>
        </div>
      </div>

      <div className={s.formWrap}>
        <div className={s.card}>
          <form onSubmit={handleSubmit} className={s.form}>
            <Input
              id="name"
              label="식물 이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder="몬스테라, 거실 화분 등"
            />
            <Input
              id="zone"
              label="설치 구역 (선택)"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              maxLength={50}
              placeholder="베란다, 거실, 안방 등"
            />
            {error && <Alert variant="error">{error}</Alert>}
            <button type="submit" disabled={loading} className={s.submitBtn}>
              {loading ? '등록 중...' : '기기 등록'}
            </button>
          </form>
        </div>

        <div className={s.nextCard}>
          <div className={s.nextHead}>
            <Icon name="clipboard" size={15} />
            등록 후 순서
          </div>
          <div className={s.nextNote}>보통 기기를 설치하시는 분이 진행하는 단계예요</div>
          <ol className={s.nextList}>
            {[
              '등록 완료 화면에서 Device Key를 복사합니다',
              '기기 펌웨어 코드에 Device Key를 붙여넣습니다',
              '기기를 켜면 자동으로 서버에 연결됩니다',
            ].map((step) => (
              <li key={step} className={s.nextItem}>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
