import client from './client'
import type { AuthTokens, UserProfile } from '@/types'

/**
 * 회원가입 요청 값.
 * 이름·전화번호는 아이디 찾기 본인 확인에 쓰이고, 필수 약관 2종은 서버에서도 검증한다.
 */
export interface SignupPayload {
  email: string
  password: string
  nickname?: string
  name: string
  /** 숫자만 (하이픈 제거해서 보낼 것) */
  phone: string
  agreeTerms: boolean
  agreePrivacy: boolean
  agreeMarketing: boolean
}

export const authApi = {
  signup: (payload: SignupPayload) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/signup', payload),

  login: (email: string, password: string) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/login', { email, password }),

  logout: () => client.delete('/auth/logout'),

  refresh: (refreshToken: string) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/refresh', { refreshToken }),

  getMe: () => client.get<{ success: boolean; data: UserProfile }>('/users/me'),

  updateMe: (nickname: string) =>
    client.put<{ success: boolean; data: UserProfile }>('/users/me', { nickname }),

  /** 이메일 사용 가능 여부 (가입 화면 실시간 확인). */
  checkEmail: (email: string) =>
    client.get<{ success: boolean; data: { available: boolean } }>('/auth/check-email', {
      params: { email },
    }),

  /** 닉네임 사용 가능 여부 (가입 화면 실시간 확인). */
  checkNickname: (nickname: string) =>
    client.get<{ success: boolean; data: { available: boolean } }>('/auth/check-nickname', {
      params: { nickname },
    }),

  /**
   * 아이디(이메일) 찾기. 일치하는 계정이 없어도 성공하며 빈 배열을 반환한다.
   * 반환되는 이메일은 마스킹되어 있다 (예: `de**@nook.com`).
   */
  findEmail: (name: string, phone: string) =>
    client.post<{ success: boolean; data: { emails: string[] } }>('/auth/find-email', {
      name,
      phone,
    }),

  /**
   * 비밀번호 재설정 링크 요청.
   * 서버가 계정 존재 여부를 노출하지 않으므로, 미가입 이메일이어도 성공 응답이 온다.
   * 따라서 화면에서 "가입되지 않은 이메일입니다" 같은 안내를 하면 안 된다.
   */
  requestPasswordReset: (email: string) => client.post('/auth/password/reset-request', { email }),

  /** 비밀번호 재설정 수행 (메일로 받은 토큰 + 새 비밀번호). */
  resetPassword: (token: string, newPassword: string) =>
    client.post('/auth/password/reset', { token, newPassword }),

  /** 민감작업 전 현재 비밀번호 재확인. 일치 200 / 불일치 401(PASSWORD_MISMATCH). */
  verifyPassword: (password: string) => client.post('/auth/verify-password', { password }),
}
