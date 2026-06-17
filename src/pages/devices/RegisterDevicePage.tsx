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
 * 기기 이름과 구역을 입력하면 서버에서 고유 Device Key를 발급받는다.
 * 등록 성공 후에는 결과 화면으로 전환되고, 전체 Device Key가 딱 한 번 표시된다.
 */
export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')

  // 등록 성공 시 서버에서 받아온 결과 — null이면 입력 폼, 값 있으면 결과 화면
  const [result, setResult] = useState<{ deviceKey: string; name: string } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  /** 기기 등록 폼 제출 핸들러 */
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

  // 등록 완료 화면 — Device Key를 표시
  if (result) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="기기 등록 완료" />
        <Card accent="success">
          <CardBody>
            <p className="text-sm text-slate-600 mb-3">
              <span className="font-semibold text-slate-900">{result.name}</span>이(가)
              등록됐습니다. 아래 Device Key를 ESP32 펌웨어에 저장하세요.
            </p>

            {/* Device Key 표시 박스 — select-all로 쉽게 복사 가능 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-3">
              <p className="text-xs font-medium text-slate-500 mb-2">Device Key</p>
              <p className="font-mono text-sm text-slate-900 break-all select-all">
                {result.deviceKey}
              </p>
            </div>

            {/* 경고: 이 화면 이후 전체 키 확인 불가 */}
            <Alert variant="warning" className="mb-4">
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

  // 기기 등록 입력 폼
  return (
    <div className="flex flex-col gap-5">
      {/* 뒤로가기 포함 헤더 */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-slate-400 hover:text-slate-700 text-lg leading-none"
          aria-label="뒤로가기"
        >
          ←
        </button>
        <PageHeader title="기기 등록" />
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
            />
            <Input
              id="zone"
              label="설치 구역"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              maxLength={50}
              placeholder="베란다1, 거실 등 (선택)"
            />

            {/* 에러 메시지 — Alert 컴포넌트로 공통화 */}
            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              기기 등록
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  )
}
