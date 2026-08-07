import client from './client'
import type {
  AdminAuditLog,
  AdminProvisioning,
  AdminProvisioningListItem,
  AdminStats,
  AdminUser,
  Page,
  PasswordResetTrigger,
  ReissueResult,
} from '@/types'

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

  /** 사용자 목록/검색 (소프트삭제 제외, 최신순). */
  listUsers: (query: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminUser> }>('/admin/users', {
      params: { query: query || undefined, page, size },
    }),

  /** 사용자 상세. */
  getUser: (id: string) => client.get<{ success: boolean; data: AdminUser }>(`/admin/users/${id}`),

  /** role 변경 (USER|ADMIN). 민감작업 — 호출 전 verify-password 권장. */
  changeRole: (id: string, role: 'USER' | 'ADMIN') =>
    client.patch<{ success: boolean; data: AdminUser }>(`/admin/users/${id}/role`, { role }),

  /** 정지/활성. */
  setStatus: (id: string, active: boolean) =>
    client.patch<{ success: boolean; data: AdminUser }>(`/admin/users/${id}/status`, { active }),

  /** 소프트 삭제. 민감작업. */
  deleteUser: (id: string) => client.delete(`/admin/users/${id}`),

  /** 비밀번호 강제 초기화 → 대상에게 재설정 메일 발송. 민감작업(호출 전 verify-password). */
  resetPassword: (id: string) =>
    client.post<{ success: boolean; data: PasswordResetTrigger }>(
      `/admin/users/${id}/password-reset`,
    ),

  /** 기기 관리 목록(상태·소유자 포함, device_key 마스킹). */
  listProvisionings: (query: string, status: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminProvisioningListItem> }>(
      '/admin/provisionings',
      {
        params: { query: query || undefined, status: status || undefined, page, size },
      },
    ),

  /** device_key 재발급 → 새 key 1회 반환. 민감작업(호출 전 verify-password). */
  reissueDeviceKey: (provisioningId: string) =>
    client.post<{ success: boolean; data: ReissueResult }>(
      `/admin/provisionings/${provisioningId}/reissue`,
    ),

  /** 대시보드 통계. */
  getStats: () => client.get<{ success: boolean; data: AdminStats }>('/admin/stats'),

  /** 감사로그 조회(액션 필터 선택). */
  listAuditLogs: (action: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminAuditLog> }>('/admin/audit-logs', {
      params: { action: action || undefined, page, size },
    }),
}
