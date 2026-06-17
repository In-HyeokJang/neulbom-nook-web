import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { useToast } from '@/components/ui/Toast'
import { Card, CardBody } from '@/components/ui/Card'
import { CardSkeleton } from '@/components/ui/Skeleton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import PageHeader from '@/components/ui/PageHeader'

/**
 * 기기 설정 페이지.
 *
 * URL 파라미터 `id`에 해당하는 기기의 작물 설정·급수 스케줄을 조회하고 수정한다.
 * 자동 급수 토글을 OFF 하면 서버 측 스케줄러가 비활성화된다.
 *
 * 레이아웃: max-w-2xl 로 데스크톱에서 폼이 지나치게 넓어지지 않게 제한.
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

  // 마운트 시 현재 기기 설정 조회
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

  /** 설정 저장 — API 호출 후 토스트로 결과 안내 */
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

  if (loading)
    return (
      <div className="max-w-2xl">
        <CardSkeleton />
      </div>
    )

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
        <PageHeader title="기기 설정" subtitle="작물 종류와 자동 급수 스케줄을 설정하세요" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Card>
          <CardBody className="flex flex-col gap-6">
            {/* 작물 종류 */}
            <Input
              id="cropType"
              label="작물 종류"
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              required
              maxLength={50}
              placeholder="상추, 바질, 토마토 등"
              hint="재배 중인 작물을 입력하면 적합한 환경 데이터를 제공합니다"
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
                aria-label="급수 간격 슬라이더"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>10분</span>
                <span>8시간</span>
              </div>
            </div>

            {/* 급수 지속 시간 슬라이더 */}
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
                aria-label="급수 지속 시간 슬라이더"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>1초</span>
                <span>60초</span>
              </div>
            </div>

            {/* 자동 급수 토글 — 스케줄러 ON/OFF */}
            <div className="flex items-center justify-between py-3 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">자동 급수</p>
                <p className="text-xs text-slate-400 mt-0.5">스케줄에 따라 자동으로 물을 줍니다</p>
              </div>
              {/*
                토글 thumb 위치: left-0.5(2px) 기준, 활성 시 translate-x-5(20px)
                컨테이너 w-11(44px), thumb w-5(20px) → 44-20-2-2 = 20px 이동
              */}
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                  isActive ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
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
