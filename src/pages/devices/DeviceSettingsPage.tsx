import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import type { CropCycle } from '@/types'
import { useToast } from '@/components/ui/Toast'
import { SensorCardSkeleton } from '@/components/ui/Skeleton'
import Icon from '@/components/ui/Icon'
import { DEFAULT_THRESHOLDS } from '@/utils/alerts'
import s from './DeviceSettingsPage.module.css'

export default function DeviceSettingsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [cropType, setCropType] = useState('')
  const [intervalMin, setIntervalMin] = useState(60)
  const [durationSec, setDurationSec] = useState(5)
  const [isActive, setIsActive] = useState(true)
  const [tempMax, setTempMax] = useState('')
  const [tempMin, setTempMin] = useState('')
  const [soilMin, setSoilMin] = useState('')
  const [humidMin, setHumidMin] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [cropHistory, setCropHistory] = useState<CropCycle[]>([])
  const [showCropForm, setShowCropForm] = useState(false)
  const [newCropType, setNewCropType] = useState('')
  const [newIntervalMin, setNewIntervalMin] = useState(60)
  const [newDurationSec, setNewDurationSec] = useState(5)
  const [cropSaving, setCropSaving] = useState(false)
  const [harvesting, setHarvesting] = useState(false)

  useEffect(() => {
    if (!id) return
    Promise.allSettled([
      devicesApi.getSettings(id).then((res) => {
        const cfg = res.data.data
        if (cfg) {
          setCropType(cfg.cropType)
          setIntervalMin(cfg.waterIntervalMin)
          setDurationSec(cfg.waterDurationSec)
          setIsActive(cfg.isActive)
          setTempMax(cfg.temperatureMax != null ? String(cfg.temperatureMax) : '')
          setTempMin(cfg.temperatureMin != null ? String(cfg.temperatureMin) : '')
          setSoilMin(cfg.soilMoistureMin != null ? String(cfg.soilMoistureMin) : '')
          setHumidMin(cfg.humidityMin != null ? String(cfg.humidityMin) : '')
        }
      }),
      devicesApi.getCropHistory(id).then((res) => {
        setCropHistory(res.data.data ?? [])
      }),
    ]).finally(() => setLoading(false))
  }, [id])

  const currentCrop = cropHistory.find((c) => c.isCurrentlyCultivating) ?? null

  const handleStartCrop = async (e: FormEvent) => {
    e.preventDefault()
    if (!id || !newCropType.trim()) return
    setCropSaving(true)
    try {
      const res = await devicesApi.startCrop(id, {
        cropType: newCropType.trim(),
        waterIntervalMin: newIntervalMin,
        waterDurationSec: newDurationSec,
        isActive: true,
      })
      const updated = res.data.data
      if (updated) {
        setCropHistory((prev) => [
          updated,
          ...prev.map((c) =>
            c.isCurrentlyCultivating
              ? { ...c, isCurrentlyCultivating: false, harvestedAt: updated.startedAt }
              : c,
          ),
        ])
      }
      setShowCropForm(false)
      setNewCropType('')
      showToast('새 식물이 등록됐습니다.', 'success')
    } catch {
      showToast('식물 등록에 실패했습니다.', 'error')
    } finally {
      setCropSaving(false)
    }
  }

  const handleHarvest = async () => {
    if (!id || harvesting) return
    setHarvesting(true)
    try {
      const res = await devicesApi.harvestCrop(id)
      const harvested = res.data.data
      if (harvested) {
        setCropHistory((prev) => prev.map((c) => (c.id === harvested.id ? harvested : c)))
      }
      showToast('재배를 종료했습니다.', 'success')
    } catch {
      showToast('처리에 실패했습니다.', 'error')
    } finally {
      setHarvesting(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    try {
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
      showToast('설정이 저장됐습니다.', 'success')
    } catch {
      showToast('저장에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className={s.loadingWrap}>
        <SensorCardSkeleton />
      </div>
    )
  }

  return (
    <div className={s.page}>
      {/* 헤더 */}
      <div className={s.header}>
        <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div className={s.headTitle}>기기 설정</div>
          <div className={s.headSub}>식물 이름과 급수 스케줄을 설정하세요</div>
        </div>
      </div>

      <div className={s.main}>
        {/* ── 식물 기록 섹션 ── */}
        <div className={s.recordCol}>
          {/* 현재 식물 카드 */}
          <div className={s.card}>
            <div className={s.cardHead}>
              <div className={s.cardTitle}>
                <span className={s.cardTitleIcon}>
                  <Icon name="leaf" size={16} />
                </span>
                현재 키우는 식물
              </div>
              <button
                type="button"
                onClick={() => setShowCropForm((v) => !v)}
                className={s.addCropBtn}
              >
                + 식물 등록
              </button>
            </div>

            {currentCrop ? (
              <div className={s.currentCrop}>
                <div>
                  <div className={s.currentCropName}>{currentCrop.cropType}</div>
                  <div className={s.currentCropMeta}>
                    {new Date(currentCrop.startedAt).toLocaleDateString('ko-KR')} 시작 ·{' '}
                    {currentCrop.waterIntervalMin}분 간격
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleHarvest}
                  disabled={harvesting}
                  className={s.harvestBtn}
                >
                  {harvesting ? '처리 중...' : '재배 종료'}
                </button>
              </div>
            ) : (
              <div className={s.emptyCrop}>등록된 식물이 없습니다</div>
            )}

            {/* 새 식물 등록 인라인 폼 */}
            {showCropForm && (
              <form onSubmit={handleStartCrop} className={s.cropForm}>
                <div className={s.field}>
                  <label className={s.fieldLabel}>식물 이름</label>
                  <input
                    value={newCropType}
                    onChange={(e) => setNewCropType(e.target.value)}
                    required
                    maxLength={50}
                    placeholder="몬스테라, 스투키, 바질 등"
                    className={s.input}
                  />
                </div>
                <div className={s.row2}>
                  <div className={s.field}>
                    <label className={s.fieldLabel}>급수 간격</label>
                    <div className={s.inputWrap}>
                      <input
                        type="number"
                        min={1}
                        value={newIntervalMin}
                        onChange={(e) => setNewIntervalMin(Number(e.target.value))}
                        className={s.input}
                      />
                      <span className={s.inputUnit}>분</span>
                    </div>
                  </div>
                  <div className={s.field}>
                    <label className={s.fieldLabel}>급수 시간</label>
                    <div className={s.inputWrap}>
                      <input
                        type="number"
                        min={1}
                        value={newDurationSec}
                        onChange={(e) => setNewDurationSec(Number(e.target.value))}
                        className={s.input}
                      />
                      <span className={s.inputUnit}>초</span>
                    </div>
                  </div>
                </div>
                <div className={s.formBtns}>
                  <button
                    type="button"
                    onClick={() => setShowCropForm(false)}
                    className={s.cancelBtn}
                  >
                    취소
                  </button>
                  <button type="submit" disabled={cropSaving} className={s.confirmBtn}>
                    {cropSaving ? '등록 중...' : '등록하기'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 식물 기록 */}
          {cropHistory.length > 0 && (
            <div className={s.card}>
              <div className={`${s.cardTitle} ${s.mb12}`}>
                <span className={s.cardTitleIcon}>
                  <Icon name="clipboard" size={16} />
                </span>
                식물 기록
              </div>
              <div className={s.recordList}>
                {cropHistory.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className={`${s.recordItem} ${c.isCurrentlyCultivating ? s.current : ''}`}
                  >
                    <div>
                      <div className={s.recordName}>{c.cropType}</div>
                      <div className={s.recordDate}>
                        {new Date(c.startedAt).toLocaleDateString('ko-KR')}
                        {c.harvestedAt
                          ? ` → ${new Date(c.harvestedAt).toLocaleDateString('ko-KR')}`
                          : ' ~ 키우는 중'}
                      </div>
                    </div>
                    <span
                      className={`${s.recordBadge} ${c.isCurrentlyCultivating ? s.current : ''}`}
                    >
                      {c.isCurrentlyCultivating ? '키우는 중' : '돌봄 종료'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className={s.settingsForm}>
          {/* 식물 정보 */}
          <div className={s.card}>
            <div className={`${s.cardTitle} ${s.mb14}`}>
              <span className={s.cardTitleIcon}>
                <Icon name="leaf" size={16} />
              </span>
              식물 정보
            </div>
            <div className={s.field}>
              <label className={s.fieldLabel}>식물 이름</label>
              <input
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                required
                maxLength={50}
                placeholder="몬스테라, 스투키, 바질 등"
                className={s.input}
              />
            </div>
          </div>

          {/* 급수 설정 */}
          <div className={s.card}>
            <div className={`${s.cardTitle} ${s.mb16}`}>
              <span className={s.cardTitleIcon}>
                <Icon name="droplet" size={16} />
              </span>
              자동 급수 설정
            </div>

            {/* 급수 간격 슬라이더 */}
            <div className={s.sliderBlock}>
              <div className={s.sliderHead}>
                <span className={s.sliderLabel}>급수 간격</span>
                <span className={s.sliderValue}>{intervalMin}분</span>
              </div>
              <input
                type="range"
                min={10}
                max={480}
                step={10}
                value={intervalMin}
                onChange={(e) => setIntervalMin(Number(e.target.value))}
                className={s.slider}
              />
              <div className={s.sliderScale}>
                <span>10분</span>
                <span>8시간</span>
              </div>
            </div>

            {/* 급수 지속 시간 */}
            <div className={s.sliderBlock}>
              <div className={s.sliderHead}>
                <span className={s.sliderLabel}>급수 지속 시간</span>
                <span className={s.sliderValue}>{durationSec}초</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className={s.slider}
              />
              <div className={s.sliderScale}>
                <span>1초</span>
                <span>60초</span>
              </div>
            </div>

            {/* 자동 급수 토글 */}
            <div className={s.toggleRow}>
              <div>
                <div className={s.toggleTitle}>자동 급수</div>
                <div className={s.toggleDesc}>스케줄에 따라 자동으로 물을 줍니다</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={`${s.toggle} ${isActive ? s.on : ''}`}
              >
                <span className={s.knob} />
              </button>
            </div>
          </div>

          {/* 알림 임계값 */}
          <div className={s.card}>
            <div className={`${s.cardTitle} ${s.mb4}`}>
              <span className={s.cardTitleIcon}>
                <Icon name="bell" size={16} />
              </span>
              알림 임계값
            </div>
            <div className={s.threshNote}>
              센서가 범위를 벗어나면 알림 탭에 경고가 표시됩니다. 비워두면 실내 식물 권장 기본값이
              자동 적용돼요.
            </div>
            <div className={s.threshGrid}>
              {[
                {
                  label: '온도 상한 (°C)',
                  value: tempMax,
                  setter: setTempMax,
                  placeholder: `기본값 ${DEFAULT_THRESHOLDS.temperatureMax}`,
                  note: '초과 시 경고',
                },
                {
                  label: '온도 하한 (°C)',
                  value: tempMin,
                  setter: setTempMin,
                  placeholder: `기본값 ${DEFAULT_THRESHOLDS.temperatureMin}`,
                  note: '미만 시 경고',
                },
                {
                  label: '토양수분 하한 (%)',
                  value: soilMin,
                  setter: setSoilMin,
                  placeholder: `기본값 ${DEFAULT_THRESHOLDS.soilMoistureMin}`,
                  note: '미만 시 경고',
                },
                {
                  label: '습도 하한 (%)',
                  value: humidMin,
                  setter: setHumidMin,
                  placeholder: `기본값 ${DEFAULT_THRESHOLDS.humidityMin}`,
                  note: '미만 시 경고',
                },
              ].map(({ label, value, setter, placeholder, note }) => (
                <div key={label} className={s.field}>
                  <label className={s.fieldLabel}>{label}</label>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={placeholder}
                    className={s.input}
                  />
                  <span className={s.threshFieldNote}>{note}</span>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} className={s.saveBtn}>
            {saving ? '저장 중...' : '설정 저장'}
          </button>
        </form>
      </div>
    </div>
  )
}
