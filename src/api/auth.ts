import client from './client'
import type { AuthTokens, UserProfile } from '@/types'

export const authApi = {
  signup: (email: string, password: string, nickname?: string) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/signup', {
      email,
      password,
      nickname,
    }),

  login: (email: string, password: string) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/login', { email, password }),

  logout: () => client.delete('/auth/logout'),

  refresh: (refreshToken: string) =>
    client.post<{ success: boolean; data: AuthTokens }>('/auth/refresh', { refreshToken }),

  getMe: () => client.get<{ success: boolean; data: UserProfile }>('/users/me'),

  updateMe: (nickname: string) =>
    client.put<{ success: boolean; data: UserProfile }>('/users/me', { nickname }),
}
