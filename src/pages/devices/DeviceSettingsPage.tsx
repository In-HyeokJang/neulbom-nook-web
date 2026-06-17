import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody } from '@/components/ui/Card'
import { CardSkeleton } from '@/components/ui/Skeleton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function DeviceSettingsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [cropType, setCropType] = useState('')
  const [intervalMin, setIntervalMin] = useState(60)
  const [durationSec, setDurationSec] = useState(5)
  const [isActive, setIsActive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    devicesApi
      .getSettings(id)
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
      showToast('설정이 저장됐습니다.', 'success')
    } catch {
      showToast('저장에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <CardSkeleton />

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-slate-400 hover:text-slate-700 text-lg leading-none"
        >
          ←
        </button>
        <h1 className="text-lg font-semibold text-slate-900">기기 설정</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Card>
          <CardBody className="flex flex-col gap-5">
            <Input
              id="cropType"
              label="작물 종류"
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              required
              maxLength={50}
              placeholder="상추, 바질, 토마토 등"
            />

            {/* 급수 간격 슬라이더 */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-medium text-slate-600">급수 간격</label>
                <span className="text-sm font-semibold text-slate-900">{intervalMin}분</span>
              </div>
              <input
                type="range"
                min={10}
                max={480}
                step={10}
                value={intervalMin}
                onChange={(e) => setIntervalMin(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>10분</span>
                <span>8시간</span>
              </div>
            </div>

            {/* 급수 시간 슬라이더 */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-medium text-slate-600">급수 지속 시간</label>
                <span className="text-sm font-semibold text-slate-900">{durationSec}초</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>1초</span>
                <span>60초</span>
              </div>
            </div>

            {/* 자동 급수 토글 */}
            <div className="flex items-center justify-between py-2 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">자동 급수</p>
                <p className="text-xs text-slate-400">스케줄에 따라 자동으로 물을 줍니다</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
                  isActive ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    isActive ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </CardBody>
        </Card>

        <Button type="submit" loading={saving} className="w-full" size="lg">
          설정 저장
        </Button>
      </form>
    </div>
  )
}
