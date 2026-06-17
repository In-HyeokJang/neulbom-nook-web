import client from './client'
import type { Device, SensorDataPoint, DeviceSettings } from '../types'

export const devicesApi = {
  list: () =>
    client.get<{ success: boolean; data: Device[] }>('/devices'),

  get: (id: string) =>
    client.get<{ success: boolean; data: Device }>(`/devices/${id}`),

  register: (name: string, zone?: string) =>
    client.post<{ success: boolean; data: Device }>('/devices', { name, zone }),

  delete: (id: string) => client.delete(`/devices/${id}`),

  sendCommand: (id: string, action: string, duration?: number) =>
    client.post(`/devices/${id}/command`, { action, duration }),

  getSensorData: (id: string, from: string, to: string) =>
    client.get<{ success: boolean; data: SensorDataPoint[] }>(
      `/devices/${id}/sensor`,
      { params: { from, to } },
    ),

  getSettings: (id: string) =>
    client.get<{ success: boolean; data: DeviceSettings }>(`/devices/${id}/settings`),

  saveSettings: (id: string, settings: Omit<DeviceSettings, 'id' | 'deviceId' | 'updatedAt'>) =>
    client.put<{ success: boolean; data: DeviceSettings }>(`/devices/${id}/settings`, settings),
}
