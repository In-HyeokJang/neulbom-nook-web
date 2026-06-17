import { useState, useEffect, createContext, useContext } from 'react'
import type { UserProfile } from '@/types'
import { authApi } from '@/api/auth'

interface AuthState {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, nickname?: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuthState(): AuthState {
  const [user, setUser] = useState<UserProfile | null>(null)
  // 토큰 존재 여부로 초기 로딩 상태 결정 — effect 내 동기 setState 회피
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem('accessToken'))

  useEffect(() => {
    if (!isLoading) return
    authApi
      .getMe()
      .then((res) => setUser(res.data.data!))
      .catch(() => {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
      })
      .finally(() => setIsLoading(false))
    // isLoading은 의존성에서 제외 — 초기 마운트 1회만 실행
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password)
    const { accessToken, refreshToken } = res.data.data!
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    const meRes = await authApi.getMe()
    setUser(meRes.data.data!)
  }

  const signup = async (email: string, password: string, nickname?: string) => {
    const res = await authApi.signup(email, password, nickname)
    const { accessToken, refreshToken } = res.data.data!
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    const meRes = await authApi.getMe()
    setUser(meRes.data.data!)
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      setUser(null)
    }
  }

  const refreshUser = async () => {
    const res = await authApi.getMe()
    setUser(res.data.data!)
  }

  return { user, isLoading, isAuthenticated: !!user, login, signup, logout, refreshUser }
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
