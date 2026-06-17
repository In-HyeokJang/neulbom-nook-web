import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '../../api/devices'

export default function DeviceSettingsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [cropType, setCropType] = useState('')
  const [intervalMin, setIntervalMin] = useState(60)
  const [durationSec, setDurationSec] = useState(5)
  const [isActive, setIsActive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!id) return
    devicesApi.getSettings(id)
      .then((res) => {
        const s = res.data.data
        if (s) {
          setCropType(s.cropType)
          setIntervalMin(s.waterIntervalMin)
          setDurationSec(s.waterDurationSec)
          setIsActive(s.isActive)
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    try {
      await devicesApi.saveSettings(id, {
        cropType,
        waterIntervalMin: intervalMin,
        waterDurationSec: durationSec,
        isActive,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-center text-[#8BA895] py-12">불러오는 중...</div>
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-[#8BA895] hover:text-white">←</button>
        <h2 className="text-xl font-black text-white">기기 설정</h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#121E17] border border-[#243B2E] rounded-2xl p-5 flex flex-col gap-5">
        <div>
          <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">작물 종류</label>
          <input
            type="text"
            value={cropType}
            onChange={(e) => setCropType(e.target.value)}
            required
            maxLength={50}
            className="w-full bg-[#1A2B21] border border-[#243B2E] rounded-lg px-3 py-2.5 text-sm text-[#E2EBE4] focus:outline-none focus:border-[#4ADE80] transition-colors"
            placeholder="상추, 바질, 토마토 등"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">
            급수 간격: <span className="text-[#E2EBE4]">{intervalMin}분</span>
          </label>
          <input
            type="range"
            min={10} max={480} step={10}
            value={intervalMin}
            onChange={(e) => setIntervalMin(Number(e.target.value))}
            className="w-full accent-[#4ADE80]"
          />
          <div className="flex justify-between text-xs text-[#8BA895] mt-1">
            <span>10분</span><span>8시간</span>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-[#8BA895] mb-1.5 block">
            급수 시간: <span className="text-[#E2EBE4]">{durationSec}초</span>
          </label>
          <input
            type="range"
            min={1} max={60} step={1}
            value={durationSec}
            onChange={(e) => setDurationSec(Number(e.target.value))}
            className="w-full accent-[#4ADE80]"
          />
          <div className="flex justify-between text-xs text-[#8BA895] mt-1">
            <span>1초</span><span>60초</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-[#1A2B21] rounded-lg px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-white">자동 급수 활성화</p>
            <p className="text-xs text-[#8BA895]">스케줄에 따라 자동으로 물을 줍니다</p>
          </div>
          <button
            type="button"
            onClick={() => setIsActive((v) => !v)}
            className={`w-11 h-6 rounded-full transition-colors ${isActive ? 'bg-[#4ADE80]' : 'bg-[#243B2E]'}`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isActive ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-[#4ADE80] hover:bg-[#22C55E] text-[#0B1510] font-bold rounded-lg py-2.5 text-sm transition-colors disabled:opacity-50"
        >
          {saved ? '✅ 저장됨' : saving ? '저장 중...' : '설정 저장'}
        </button>
      </form>
    </div>
  )
}
