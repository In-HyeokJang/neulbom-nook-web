import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import PageHeader from '@/components/ui/PageHeader'

/**
 * 기기 등록 페이지.
 * 기기 이름·구역 입력 → 서버에서 고유 Device Key 발급.
 * 등록 성공 시 결과 화면으로 전환 — Device Key는 이 화면에서만 전체 노출됨.
 */
export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')

  /** null이면 입력 폼 / 값 있으면 등록 완료 결과 화면 */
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
   * 복사 성공 시 2초간 "복사됨" 표시 후 원래로 복원.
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
      <div className="flex flex-col gap-5 max-w-3xl">
        <PageHeader
          title="🎉 기기 등록 완료!"
          subtitle="아래 Device Key를 ESP32 펌웨어에 저장하세요"
        />

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-xl">
                📟
              </div>
              <div>
                <CardTitle>{result.name}</CardTitle>
                <p className="text-sm text-green-600 font-medium mt-0.5">등록 완료</p>
              </div>
            </div>
          </CardHeader>
          <CardBody className="flex flex-col gap-4">
            {/* Device Key 표시 박스 */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-green-800 uppercase tracking-wide">
                  Device Key
                </p>
                <button
                  onClick={handleCopy}
                  className={`text-sm font-semibold px-3 py-1.5 rounded-lg transition-colors min-h-[36px] border ${
                    copied
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-green-700 border-green-300 hover:bg-green-100'
                  }`}
                >
                  {copied ? '✓ 복사됨' : '복사하기'}
                </button>
              </div>
              {/* select-all: 더블클릭으로 전체 선택 */}
              <p className="font-mono text-sm text-gray-900 break-all select-all leading-relaxed bg-white rounded-lg px-3 py-2 border border-green-100">
                {result.deviceKey}
              </p>
            </div>

            <Alert variant="warning">
              이 화면에서만 전체 키가 표시됩니다. 반드시 복사 후 저장해두세요.
            </Alert>

            <Button onClick={() => navigate('/devices')} className="w-full" size="lg">
              기기 목록으로
            </Button>
          </CardBody>
        </Card>
      </div>
    )
  }

  // ── 기기 등록 입력 폼 ────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      {/* 뒤로가기 + 헤더 */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 hover:bg-green-50 transition-colors text-lg"
          aria-label="뒤로가기"
        >
          ←
        </button>
        <PageHeader title="기기 등록" subtitle="ESP32 기기에 연결할 이름을 설정하세요" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>📟 기기 정보 입력</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Input
              id="name"
              label="기기 이름"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder="베란다 기기, 거실 화분"
              hint="쉽게 식별할 수 있는 이름을 입력하세요"
            />
            <Input
              id="zone"
              label="설치 구역 (선택)"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              maxLength={50}
              placeholder="베란다, 거실, 온실 1구역"
              hint="나중에도 변경 가능합니다"
            />

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              기기 등록
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* 등록 순서 안내 */}
      <div className="bg-green-50 border border-green-200 rounded-2xl p-5">
        <p className="text-base font-semibold text-green-800 mb-3">📋 등록 후 순서</p>
        <ol className="text-base text-green-700 space-y-2 list-decimal list-inside leading-relaxed">
          <li>등록 완료 화면에서 Device Key를 복사합니다</li>
          <li>ESP32 펌웨어 코드에 Device Key를 붙여넣습니다</li>
          <li>기기를 켜면 자동으로 서버에 연결됩니다</li>
        </ol>
      </div>
    </div>
  )
}
