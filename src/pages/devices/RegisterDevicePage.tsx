import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import { Card, CardBody } from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import PageHeader from '@/components/ui/PageHeader'

/**
 * 기기 등록 페이지.
 *
 * 기기 이름·구역을 입력하면 서버에서 고유 Device Key를 발급한다.
 * 등록 성공 시 결과 화면으로 전환되며, 전체 Device Key가 딱 한 번 표시된다.
 * (이후에는 앞 12자만 노출 — 보안 정책)
 *
 * 레이아웃: max-w-2xl 로 데스크톱에서 폼이 지나치게 넓어지지 않도록 제한.
 */
export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')

  // 등록 성공 시 서버 응답 — null이면 입력 폼, 값 있으면 결과 화면
  const [result, setResult] = useState<{ deviceKey: string; name: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  /** 기기 등록 폼 제출 */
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

  /**
   * Device Key 클립보드 복사.
   * 복사 성공 시 2초간 "복사됨" 상태 표시 후 원래로 복원.
   */
  const handleCopy = async () => {
    if (!result) return
    await navigator.clipboard.writeText(result.deviceKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ── 등록 완료 화면 ──────────────────────────────────────────────────
  if (result) {
    return (
      <div className="flex flex-col gap-5 max-w-2xl">
        <PageHeader title="기기 등록 완료" subtitle="아래 Device Key를 ESP32 펌웨어에 저장하세요" />

        <Card accent="success">
          <CardBody className="flex flex-col gap-4">
            {/* 기기명 요약 */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">📟</span>
              <div>
                <p className="font-semibold text-slate-900">{result.name}</p>
                <p className="text-xs text-slate-400">등록 완료</p>
              </div>
            </div>

            {/* Device Key 표시 박스 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Device Key
                </p>
                {/* 클립보드 복사 버튼 */}
                <button
                  onClick={handleCopy}
                  className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${
                    copied
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  {copied ? '✓ 복사됨' : '복사'}
                </button>
              </div>
              {/* select-all: 더블클릭으로 전체 선택 가능 */}
              <p className="font-mono text-sm text-slate-900 break-all select-all leading-relaxed">
                {result.deviceKey}
              </p>
            </div>

            {/* 경고: 이 화면 이후 전체 키 확인 불가 */}
            <Alert variant="warning">
              이 화면에서만 전체 키가 표시됩니다. 반드시 복사 후 저장해두세요.
            </Alert>

            <Button onClick={() => navigate('/devices')} className="w-full">
              기기 목록으로
            </Button>
          </CardBody>
        </Card>
      </div>
    )
  }

  // ── 기기 등록 입력 폼 ────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      {/* 뒤로가기 + 헤더 */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="뒤로가기"
        >
          ←
        </button>
        <PageHeader title="기기 등록" subtitle="ESP32 기기에 연결할 이름을 설정하세요" />
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="name"
              label="기기 이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder="베란다 기기"
              hint="사용자가 식별하기 쉬운 이름을 입력하세요"
            />
            <Input
              id="zone"
              label="설치 구역"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              maxLength={50}
              placeholder="베란다1, 거실 등"
              hint="선택 사항 — 나중에도 변경 가능합니다"
            />

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              기기 등록
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* 등록 안내 박스 */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-xs font-medium text-blue-700 mb-1.5">📋 등록 후 순서</p>
        <ol className="text-xs text-blue-600 space-y-1 list-decimal list-inside">
          <li>등록 완료 화면에서 Device Key를 복사합니다</li>
          <li>ESP32 펌웨어 코드에 Device Key를 붙여넣습니다</li>
          <li>기기를 켜면 자동으로 서버에 연결됩니다</li>
        </ol>
      </div>
    </div>
  )
}
