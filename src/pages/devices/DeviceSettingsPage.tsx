import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card'
import { CardSkeleton } from '@/components/ui/Skeleton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import PageHeader from '@/components/ui/PageHeader'

/**
 * 기기 설정 페이지.
 * 기기의 작물 종류·급수 간격·급수 지속 시간·자동 급수 ON/OFF를 설정한다.
 * 자동 급수를 ON으로 설정하면 서버 스케줄러가 주기적으로 물주기 명령을 전송한다.
 */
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

  /** 마운트 시 현재 기기 설정 조회 */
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

  /** 설정 저장 후 토스트로 결과 안내 */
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
      showToast('✅ 설정이 저장됐습니다.', 'success')
    } catch {
      showToast('저장에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading)
    return (
      <div className="max-w-3xl">
        <CardSkeleton />
      </div>
    )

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
        <PageHeader title="기기 설정" subtitle="작물 종류와 자동 급수 스케줄을 설정하세요" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>🌿 작물 정보</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-6">
            <Input
              id="cropType"
              label="작물 종류"
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              required
              maxLength={50}
              placeholder="상추, 바질, 토마토 등"
              hint="재배 중인 작물을 입력하면 적합한 환경 기준을 제공합니다"
            />
          </CardBody>

          <CardHeader>
            <CardTitle>💧 자동 급수 설정</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-6">
            {/* 급수 간격 슬라이더 */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-gray-700">급수 간격</label>
                <span className="text-lg font-bold text-green-700">{intervalMin}분</span>
              </div>
              <input
                type="range"
                min={10}
                max={480}
                step={10}
                value={intervalMin}
                onChange={(e) => setIntervalMin(Number(e.target.value))}
                className="w-full h-2 bg-green-100 rounded-full appearance-none cursor-pointer accent-green-600"
                aria-label="급수 간격 슬라이더"
              />
              <div className="flex justify-between text-sm text-gray-400">
                <span>10분</span>
                <span>8시간</span>
              </div>
            </div>

            {/* 급수 지속 시간 슬라이더 */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-gray-700">급수 지속 시간</label>
                <span className="text-lg font-bold text-green-700">{durationSec}초</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full h-2 bg-green-100 rounded-full appearance-none cursor-pointer accent-green-600"
                aria-label="급수 지속 시간 슬라이더"
              />
              <div className="flex justify-between text-sm text-gray-400">
                <span>1초</span>
                <span>60초</span>
              </div>
            </div>

            {/* 자동 급수 ON/OFF 토글 */}
            <div className="flex items-center justify-between py-4 border-t border-green-100">
              <div>
                <p className="text-base font-semibold text-gray-900">자동 급수</p>
                <p className="text-sm text-gray-500 mt-0.5">스케줄에 따라 자동으로 물을 줍니다</p>
              </div>
              {/*
                토글: w-12(48px) 컨테이너, thumb w-5(20px)
                활성 시 translate-x-6(24px) 이동
              */}
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={`relative w-12 h-6 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 ${
                  isActive ? 'bg-green-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                    isActive ? 'translate-x-6' : 'translate-x-0'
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
