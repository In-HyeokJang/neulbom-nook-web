import client from './client'
import type { Device, SensorDataPoint, SensorHistoryResponse, DeviceSettings } from '@/types'

export const devicesApi = {
  list: () => client.get<{ success: boolean; data: Device[] }>('/devices'),

  get: (id: string) => client.get<{ success: boolean; data: Device }>(`/devices/${id}`),

  register: (name: string, zone?: string) =>
    client.post<{ success: boolean; data: Device }>('/devices', { name, zone }),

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
}
