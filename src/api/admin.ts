import client from './client'
import type { AdminProvisioning } from '@/types'

export const adminApi = {
  /**
   * 기기 정체성(device_key + claim_code)을 배치로 사전 발급한다. ADMIN 전용.
   * 응답에서만 전체 값이 노출되므로 즉시 펌웨어 플래시/포장 인쇄에 사용해야 한다.
   */
  createDevices: (count: number, batchLabel?: string) =>
    client.post<{ success: boolean; data: AdminProvisioning[] }>('/admin/devices', {
      count,
      batchLabel,
    }),
}
