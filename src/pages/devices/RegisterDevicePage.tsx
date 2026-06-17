import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { devicesApi } from '../../api/devices'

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
    } catch {
      setError('기기 등록에 실패했습니다. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    return (
      <div className="flex flex-col gap-5">
        <h2 className="text-xl font-black text-white">기기 등록 완료 🎉</h2>
        <div className="bg-[#121E17] border border-[#4ADE80]/30 rounded-xl p-5">
          <p className="text-sm text-[#8BA895] mb-2">
            <strong className="text-white">{result.name}</strong> 이(가) 등록됐습니다.
            아래 Device Key를 ESP32 펌웨어에 저장하세요.
          </p>
          <div className="bg-[#0B1510] border border-[#243B2E] rounded-lg p-3 mb-3">
            <p className="text-xs text-[#8BA895] mb-1">Device Key</p>
            <p className="font-mono text-[#4ADE80] text-sm break-all">{result.deviceKey}</p>
          </div>
          <p className="text-xs text-[#F87171]">
            ⚠️ 이 화면에서만 전체 키가 표시됩니다. 반드시 복사해두세요.
          </p>
        </div>
        <button
          onClick={() => navigate('/devices')}
          className="w-full bg-[#4ADE80] text-[#0B1510] font-bold rounded-lg py-2.5 text-sm"
        >
          기기 목록으로
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-xl font-black text-white">기기 등록</h2>

      <form onSubmit={handleSubmit} className="bg-[#121E17] border border-[#243B2E] rounded-2xl p-5 flex flex-col gap-4">
        <div>
          <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">기기 이름</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
            placeholder="베란다 기기"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">설치 구역 (선택)</label>
          <input
            type="text"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            maxLength={50}
            className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
            placeholder="베란다1, 거실 등"
          />
        </div>

        {error && (
          <p className="text-xs text-[#F87171] bg-[#F87171]/10 border border-[#F87171]/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#4ADE80] hover:bg-[#22C55E] text-[#0B1510] font-bold rounded-lg py-2.5 text-sm transition-colors disabled:opacity-50"
        >
          {loading ? '등록 중...' : '기기 등록'}
        </button>
      </form>
    </div>
  )
}
