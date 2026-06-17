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
  // 알림 임계값 — 빈 문자열 = 비활성(null), 숫자 입력 = 활성
  const [tempMax, setTempMax] = useState('')
  const [tempMin, setTempMin] = useState('')
  const [soilMin, setSoilMin] = useState('')
  const [humidMin, setHumidMin] = useState('')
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
          // null이면 빈 문자열(비활성 표시), 값 있으면 문자열 변환
          setTempMax(s.temperatureMax != null ? String(s.temperatureMax) : '')
          setTempMin(s.temperatureMin != null ? String(s.temperatureMin) : '')
          setSoilMin(s.soilMoistureMin != null ? String(s.soilMoistureMin) : '')
          setHumidMin(s.humidityMin != null ? String(s.humidityMin) : '')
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
      // 빈 문자열 → null, 숫자 문자열 → number 변환
      const toNum = (v: string) => (v.trim() === '' ? null : Number(v))
      await devicesApi.saveSettings(id, {
        cropType,
        waterIntervalMin: intervalMin,
        waterDurationSec: durationSec,
        isActive,
        temperatureMax: toNum(tempMax),
        temperatureMin: toNum(tempMin),
        soilMoistureMin: toNum(soilMin),
        humidityMin: toNum(humidMin),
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

        {/* ── 알림 임계값 설정 ──
            값을 입력하면 대시보드에서 해당 센서가 임계값 초과 시 ⚠️ 경고 표시.
            비워두면 해당 항목 알림 비활성.
        ── */}
        <Card>
          <CardHeader>
            <CardTitle>🔔 알림 임계값</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-5">
            <p className="text-sm text-gray-500">
              값을 입력하면 센서가 해당 범위를 벗어날 때 대시보드에 경고를 표시합니다.
              <br />
              비워두면 해당 항목은 알림을 보내지 않습니다.
            </p>

            {/* 2열 그리드 (모바일 1열 / 태블릿 이상 2열) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 온도 상한 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  온도 상한 <span className="text-gray-400 font-normal">(°C)</span>
                </label>
                <input
                  type="number"
                  value={tempMax}
                  onChange={(e) => setTempMax(e.target.value)}
                  placeholder="예: 35 (비우면 알림 없음)"
                  min={0}
                  max={60}
                  step={0.5}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-colors"
                />
                <p className="text-xs text-gray-400">이 온도를 넘으면 ⚠️ 경고</p>
              </div>

              {/* 온도 하한 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  온도 하한 <span className="text-gray-400 font-normal">(°C)</span>
                </label>
                <input
                  type="number"
                  value={tempMin}
                  onChange={(e) => setTempMin(e.target.value)}
                  placeholder="예: 10 (비우면 알림 없음)"
                  min={-10}
                  max={40}
                  step={0.5}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-colors"
                />
                <p className="text-xs text-gray-400">이 온도 아래면 ⚠️ 경고</p>
              </div>

              {/* 토양 수분 하한 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  토양 수분 하한 <span className="text-gray-400 font-normal">(%)</span>
                </label>
                <input
                  type="number"
                  value={soilMin}
                  onChange={(e) => setSoilMin(e.target.value)}
                  placeholder="예: 30 (비우면 알림 없음)"
                  min={0}
                  max={100}
                  step={1}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-colors"
                />
                <p className="text-xs text-gray-400">수분이 이 값 아래면 ⚠️ 경고 (물주기 권장)</p>
              </div>

              {/* 습도 하한 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  습도 하한 <span className="text-gray-400 font-normal">(%)</span>
                </label>
                <input
                  type="number"
                  value={humidMin}
                  onChange={(e) => setHumidMin(e.target.value)}
                  placeholder="예: 40 (비우면 알림 없음)"
                  min={0}
                  max={100}
                  step={1}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-colors"
                />
                <p className="text-xs text-gray-400">습도가 이 값 아래면 ⚠️ 경고</p>
              </div>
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
