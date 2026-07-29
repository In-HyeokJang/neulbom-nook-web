import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '@/api/admin'
import { parseApiError } from '@/utils/apiError'
import { useToast } from '@/components/ui/Toast'
import type { AdminProvisioning } from '@/types'
import Input from '@/components/ui/Input'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './AdminDevicesPage.module.css'

/**
 * 관리자 기기 사전 발급 페이지. ROLE=ADMIN 전용(App의 AdminRoute 가드).
 * 배치로 (device_key, claim_code)를 생성하고, 이 화면에서만 전체 값을 노출한다.
 */
export default function AdminDevicesPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [count, setCount] = useState(1)
  const [batchLabel, setBatchLabel] = useState('')
  const [result, setResult] = useState<AdminProvisioning[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await adminApi.createDevices(count, batchLabel || undefined)
      setResult(res.data.data!)
    } catch (err) {
      setError(parseApiError(err, '기기 생성에 실패했습니다.'))
    } finally {
      setLoading(false)
    }
  }

  const copyAll = async () => {
    if (!result) return
    // claim_code[TAB]device_id[TAB]device_key 한 줄씩 — 스프레드시트/플래시용
    const text = result.map((r) => `${r.claimCode}\t${r.deviceId}\t${r.deviceKey}`).join('\n')
    await navigator.clipboard.writeText(text)
    showToast('전체 목록을 복사했어요.', 'success')
  }

  return (
    <div className={s.page}>
      <div className={s.header}>
        <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div className={s.headTitle}>기기 사전 발급 (관리자)</div>
          <div className={s.headSub}>device key + 등록 코드를 배치로 생성합니다</div>
        </div>
      </div>

      <div className={s.wrap}>
        <div className={s.card}>
          <form onSubmit={handleSubmit} className={s.form}>
            <Input
              id="count"
              label="생성 개수 (1~100)"
              type="number"
              min={1}
              max={100}
              value={String(count)}
              onChange={(e) => setCount(Number(e.target.value))}
              required
            />
            <Input
              id="batchLabel"
              label="배치 라벨 (선택)"
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              maxLength={100}
              placeholder="예: 2026-07-베타100"
            />
            {error && <Alert variant="error">{error}</Alert>}
            <button type="submit" disabled={loading} className={s.submitBtn}>
              {loading ? '생성 중...' : `${count}개 생성`}
            </button>
          </form>
        </div>

        {result && (
          <div className={s.resultCard}>
            <div className={s.resultHead}>
              <div className={s.resultTitle}>{result.length}개 생성됨</div>
              <button onClick={copyAll} className={s.copyBtn}>
                <Icon name="clipboard" size={14} />
                전체 복사
              </button>
            </div>
            <Alert variant="warning">
              전체 값은 이 화면에서만 볼 수 있어요. device id와 device key를 펌웨어(secrets.h)에
              넣고, 등록 코드는 포장에 인쇄하세요.
            </Alert>
            <div className={s.list}>
              {result.map((r) => (
                <div key={r.provisioningId} className={s.item}>
                  <div className={s.itemRow}>
                    <span className={s.itemLabel}>등록 코드</span>
                    <span className={s.claimCode}>{r.claimCode}</span>
                  </div>
                  <div className={s.itemRow}>
                    <span className={s.itemLabel}>device id</span>
                    <span className={s.deviceKey}>{r.deviceId}</span>
                  </div>
                  <div className={s.itemRow}>
                    <span className={s.itemLabel}>device key</span>
                    <span className={s.deviceKey}>{r.deviceKey}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
