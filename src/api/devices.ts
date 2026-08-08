import client from './client'
import type {
  Device,
  DeviceRegistered,
  SensorDataPoint,
  SensorHistoryResponse,
  DeviceSettings,
  CropCycle,
} from '@/types'

export const devicesApi = {
  list: () => client.get<{ success: boolean; data: Device[] }>('/devices'),

  get: (id: string) => client.get<{ success: boolean; data: Device }>(`/devices/${id}`),

  /** 등록 응답에만 deviceKey 원본이 실린다 — 그래서 반환 타입이 Device 가 아니다. */
  register: (name: string, zone?: string) =>
    client.post<{ success: boolean; data: DeviceRegistered }>('/devices', { name, zone }),

  /** 등록 코드(claim code)로 사전 발급된 기기를 내 계정에 연결한다. */
  claim: (code: string, name?: string) =>
    client.post<{ success: boolean; data: Device }>('/devices/claim', { code, name }),

  delete: (id: string) => client.delete(`/devices/${id}`),

  sendCommand: (id: string, action: string, duration?: number) =>
    client.post(`/devices/${id}/command`, { action, duration }),

  getSensorData: (id: string, from: string, to: string) =>
    client.get<{ success: boolean; data: SensorDataPoint[] }>(`/devices/${id}/sensor`, {
      params: { from, to },
    }),

  /** 최신 센서 데이터 1건 조회 — 30초 폴링으로 현재값 카드 갱신 */
  getLatestSensor: (id: string) =>
    client.get<{ success: boolean; data: SensorDataPoint | null }>(`/devices/${id}/sensor/latest`),

  /** 차트 이력 조회 — 24h 이내: raw 원본, 초과: 1시간 집계 평균 */
  getSensorHistory: (id: string, from: string, to: string) =>
    client.get<{ success: boolean; data: SensorHistoryResponse }>(`/devices/${id}/sensor/history`, {
      params: { from, to },
    }),

  getSettings: (id: string) =>
    client.get<{ success: boolean; data: DeviceSettings }>(`/devices/${id}/settings`),

  saveSettings: (id: string, settings: Omit<DeviceSettings, 'id' | 'deviceId' | 'updatedAt'>) =>
    client.put<{ success: boolean; data: DeviceSettings }>(`/devices/${id}/settings`, settings),

  /** 새 작물 재배 시작 — 기존 재배 중 작물은 자동 수확 처리 */
  startCrop: (
    id: string,
    body: {
      cropType: string
      waterIntervalMin: number
      waterDurationSec: number
      isActive?: boolean
      notes?: string
    },
  ) => client.post<{ success: boolean; data: CropCycle }>(`/devices/${id}/crops`, body),

  /** 현재 재배 중인 작물 수확 처리 */
  harvestCrop: (id: string) =>
    client.patch<{ success: boolean; data: CropCycle }>(`/devices/${id}/crops/current/harvest`),

  /** 작물 재배 이력 조회 (최신순) */
  getCropHistory: (id: string) =>
    client.get<{ success: boolean; data: CropCycle[] }>(`/devices/${id}/crops`),
}
