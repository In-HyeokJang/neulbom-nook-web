import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import { useBreakpoint } from '@/hooks/useBreakpoint'

export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const { isTabletUp } = useBreakpoint()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')
  const [result, setResult] = useState<{ deviceKey: string; name: string } | null>(null)
  const [copied, setCopied] = useState(false)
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
      <div
        style={{
          background: '#F8F9FA',
          minHeight: '100%',
          padding: isTabletUp ? '28px 24px 24px' : '56px 24px 24px',
          maxWidth: isTabletUp ? '560px' : undefined,
          margin: isTabletUp ? '0 auto' : undefined,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '20px',
              background: '#F0FDF4',
              color: '#22C55E',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px',
            }}
          >
            <Icon name="checkCircle" size={32} strokeWidth={1.8} />
          </div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#111', marginBottom: '4px' }}>
            등록 완료
          </div>
          <div style={{ fontSize: '13px', color: '#999' }}>
            아래 Device Key를 기기 펌웨어에 저장하세요
          </div>
        </div>

        <div
          style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#111' }}>Device Key</div>
            <button
              onClick={handleCopy}
              style={{
                padding: '6px 12px',
                background: copied ? '#22C55E' : '#F3F4F6',
                color: copied ? '#fff' : '#444',
                border: 'none',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              {copied && <Icon name="check" size={13} strokeWidth={2.4} />}
              {copied ? '복사됨' : '복사하기'}
            </button>
          </div>
          <div
            style={{
              background: '#F8F9FA',
              border: '1px solid #E5E7EB',
              borderRadius: '10px',
              padding: '12px',
              fontFamily: 'monospace',
              fontSize: '13px',
              color: '#111',
              wordBreak: 'break-all',
              lineHeight: 1.6,
            }}
          >
            {result.deviceKey}
          </div>
        </div>

        <Alert variant="warning">
          이 화면에서만 전체 키가 표시됩니다. 반드시 복사 후 저장해두세요.
        </Alert>

        <div style={{ height: '12px' }} />

        <div
          style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#15803D',
              marginBottom: '8px',
            }}
          >
            <Icon name="clipboard" size={15} />
            다음 순서
          </div>
          <div style={{ fontSize: '11px', color: '#4B9B6E', marginBottom: '8px' }}>
            보통 기기를 설치하시는 분이 진행하는 단계예요
          </div>
          <ol
            style={{
              listStyle: 'decimal',
              paddingLeft: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            {[
              'Device Key를 복사합니다',
              '기기 펌웨어 코드에 붙여넣습니다',
              '기기를 켜면 자동으로 연결됩니다',
            ].map((step) => (
              <li key={step} style={{ fontSize: '12px', color: '#16A34A' }}>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <button
          onClick={() => navigate('/devices')}
          style={{
            width: '100%',
            background: '#22C55E',
            color: '#fff',
            border: 'none',
            borderRadius: '14px',
            padding: '16px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          기기 목록으로
        </button>
      </div>
    )
  }

  /* ── 입력 폼 ── */
  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
      <div
        style={{
          padding: isTabletUp ? '28px 24px 12px' : '56px 24px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <button
          onClick={() => navigate(-1)}
          aria-label="뒤로 가기"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            color: '#666',
            display: 'flex',
          }}
        >
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#111' }}>기기 등록</div>
          <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
            식물에게 어울리는 이름을 지어주세요
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '8px 16px 24px',
          maxWidth: isTabletUp ? '560px' : undefined,
          margin: isTabletUp ? '0 auto' : undefined,
        }}
      >
        <div
          style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '16px',
          }}
        >
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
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
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                background: loading ? '#E5E7EB' : '#22C55E',
                color: loading ? '#999' : '#fff',
                border: 'none',
                borderRadius: '14px',
                padding: '16px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {loading ? '등록 중...' : '기기 등록'}
            </button>
          </form>
        </div>

        <div
          style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '14px',
            padding: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#15803D',
              marginBottom: '8px',
            }}
          >
            <Icon name="clipboard" size={15} />
            등록 후 순서
          </div>
          <div style={{ fontSize: '11px', color: '#4B9B6E', marginBottom: '8px' }}>
            보통 기기를 설치하시는 분이 진행하는 단계예요
          </div>
          <ol
            style={{
              listStyle: 'decimal',
              paddingLeft: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            {[
              '등록 완료 화면에서 Device Key를 복사합니다',
              '기기 펌웨어 코드에 Device Key를 붙여넣습니다',
              '기기를 켜면 자동으로 서버에 연결됩니다',
            ].map((step) => (
              <li key={step} style={{ fontSize: '12px', color: '#16A34A' }}>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
