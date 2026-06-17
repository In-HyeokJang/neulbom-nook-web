import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { parseApiError } from '@/utils/apiError'
import { Card, CardBody } from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function RegisterDevicePage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')
  const [result, setResult] = useState<{ deviceKey: string; name: string } | null>(null)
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

  if (result) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-lg font-semibold text-slate-900">기기 등록 완료</h1>
        <Card accent="success">
          <CardBody>
            <p className="text-sm text-slate-600 mb-3">
              <span className="font-semibold text-slate-900">{result.name}</span>이(가)
              등록됐습니다. 아래 Device Key를 ESP32 펌웨어에 저장하세요.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-3">
              <p className="text-xs font-medium text-slate-500 mb-2">Device Key</p>
              <p className="font-mono text-sm text-slate-900 break-all select-all">
                {result.deviceKey}
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 mb-4">
              ⚠️ 이 화면에서만 전체 키가 표시됩니다. 반드시 복사 후 저장해두세요.
            </div>
            <Button onClick={() => navigate('/devices')} className="w-full">
              기기 목록으로
            </Button>
          </CardBody>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-slate-400 hover:text-slate-700 text-lg leading-none"
        >
          ←
        </button>
        <h1 className="text-lg font-semibold text-slate-900">기기 등록</h1>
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

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-600">
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              기기 등록
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  )
}
