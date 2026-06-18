import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { devicesApi } from '@/api/devices'
import { useToast } from '@/components/ui/Toast'
import { SensorCardSkeleton } from '@/components/ui/Skeleton'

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
          setTempMax(s.temperatureMax != null ? String(s.temperatureMax) : '')
          setTempMin(s.temperatureMin != null ? String(s.temperatureMin) : '')
          setSoilMin(s.soilMoistureMin != null ? String(s.soilMoistureMin) : '')
          setHumidMin(s.humidityMin != null ? String(s.humidityMin) : '')
        }
      })
      .finally(() => setLoading(false))
  }, [id])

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
      showToast('✅ 설정이 저장됐습니다.', 'success')
    } catch {
      showToast('저장에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: '100%',
    background: '#F8F9FA',
    border: '1.5px solid #E5E7EB',
    borderRadius: '10px',
    padding: '12px 14px',
    fontSize: '14px',
    color: '#111',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box' as const,
  }

  if (loading) {
    return (
      <div style={{ padding: '56px 16px 24px' }}>
        <SensorCardSkeleton />
      </div>
    )
  }

  return (
    <div style={{ background: '#F8F9FA', minHeight: '100%' }}>
      {/* 헤더 */}
      <div style={{ padding: '56px 24px 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            color: '#666',
          }}
        >
          <svg
            width="20"
            height="20"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#111' }}>기기 설정</div>
          <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
            작물 종류와 급수 스케줄을 설정하세요
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ padding: '8px 16px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        {/* 작물 정보 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#111', marginBottom: '14px' }}>
            🌿 작물 정보
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#555' }}>작물 종류</label>
            <input
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              required
              maxLength={50}
              placeholder="상추, 바질, 토마토 등"
              style={inputStyle}
            />
          </div>
        </div>

        {/* 급수 설정 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#111', marginBottom: '16px' }}>
            💧 자동 급수 설정
          </div>

          {/* 급수 간격 슬라이더 */}
          <div style={{ marginBottom: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#555' }}>급수 간격</span>
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#22C55E',
                  fontFeatureSettings: "'tnum'",
                }}
              >
                {intervalMin}분
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={480}
              step={10}
              value={intervalMin}
              onChange={(e) => setIntervalMin(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#22C55E', cursor: 'pointer' }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: '#bbb',
                marginTop: '4px',
              }}
            >
              <span>10분</span>
              <span>8시간</span>
            </div>
          </div>

          {/* 급수 지속 시간 */}
          <div style={{ marginBottom: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#555' }}>
                급수 지속 시간
              </span>
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#22C55E',
                  fontFeatureSettings: "'tnum'",
                }}
              >
                {durationSec}초
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={60}
              step={1}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#22C55E', cursor: 'pointer' }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: '#bbb',
                marginTop: '4px',
              }}
            >
              <span>1초</span>
              <span>60초</span>
            </div>
          </div>

          {/* 자동 급수 토글 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '16px',
              borderTop: '1px solid #F3F4F6',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#111' }}>자동 급수</div>
              <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                스케줄에 따라 자동으로 물을 줍니다
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((v) => !v)}
              style={{
                position: 'relative',
                width: '48px',
                height: '26px',
                background: isActive ? '#22C55E' : '#D1D5DB',
                borderRadius: '13px',
                border: 'none',
                cursor: 'pointer',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: '3px',
                  left: isActive ? '25px' : '3px',
                  width: '20px',
                  height: '20px',
                  background: '#fff',
                  borderRadius: '50%',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  transition: 'left 0.2s',
                  display: 'block',
                }}
              />
            </button>
          </div>
        </div>

        {/* 알림 임계값 */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#111', marginBottom: '4px' }}>
            🔔 알림 임계값
          </div>
          <div style={{ fontSize: '11px', color: '#999', marginBottom: '14px' }}>
            값을 입력하면 센서가 해당 범위를 벗어날 때 알림 탭에 경고를 표시합니다
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              {
                label: '온도 상한 (°C)',
                value: tempMax,
                setter: setTempMax,
                placeholder: '예: 35',
                note: '초과 시 경고',
              },
              {
                label: '온도 하한 (°C)',
                value: tempMin,
                setter: setTempMin,
                placeholder: '예: 10',
                note: '미만 시 경고',
              },
              {
                label: '토양수분 하한 (%)',
                value: soilMin,
                setter: setSoilMin,
                placeholder: '예: 30',
                note: '미만 시 경고',
              },
              {
                label: '습도 하한 (%)',
                value: humidMin,
                setter: setHumidMin,
                placeholder: '예: 40',
                note: '미만 시 경고',
              },
            ].map(({ label, value, setter, placeholder, note }) => (
              <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#555' }}>{label}</label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => setter(e.target.value)}
                  placeholder={placeholder}
                  style={inputStyle}
                />
                <span style={{ fontSize: '9px', color: '#bbb' }}>{note} · 비워두면 비활성</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            width: '100%',
            background: saving ? '#E5E7EB' : '#22C55E',
            color: saving ? '#999' : '#fff',
            border: 'none',
            borderRadius: '14px',
            padding: '16px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: saving ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
          }}
        >
          {saving ? '저장 중...' : '설정 저장'}
        </button>
      </form>
    </div>
  )
}
